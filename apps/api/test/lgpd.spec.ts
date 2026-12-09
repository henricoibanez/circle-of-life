/**
 * Correções da varredura de LGPD e segurança (docs/lgpd-varredura.md, 03/12/2026):
 * - T1: o log nunca mostra o código de 6 números nem o e-mail inteiro;
 * - T2: notificação no celular só vai para serviços de push de verdade;
 * - T3: vários pedidos ao mesmo tempo não pagam o mesmo prêmio duas vezes;
 * - T4: pedido de amizade só pelo @ID, com no máximo um e-mail por semana para a mesma pessoa.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { TERMS_VERSION } from '@circle/shared';
import { describeMail, maskEmail } from '../src/mail/mail.service';
import { isPushEndpoint } from '../src/notifications/notifications.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { XpService } from '../src/xp/xp.service';
import { loginAs, mailpitMessages, startApi } from './helpers';

describe('LGPD e segurança', () => {
  let api: Awaited<ReturnType<typeof startApi>>;

  before(async () => {
    api = await startApi({ NODE_ENV: 'development', LGPD_PARA: 'admins' });
  });
  after(async () => {
    await api.prisma.$disconnect();
    await api.app.close();
  });

  test('o log de e-mail não mostra o código nem o endereço inteiro', () => {
    const line = describeMail({ to: 'maria.silva@gmail.com', subject: '482913 · Seu código para criar uma senha nova', code: '482913' });
    assert.ok(!line.includes('482913'), 'sem o código');
    assert.ok(!line.includes('maria.silva'), 'sem o e-mail inteiro');
    assert.equal(maskEmail('maria.silva@gmail.com'), 'm***@gmail.com');
    // E-mail sem código (convite, amizade) continua com o assunto, para achar no log.
    assert.ok(describeMail({ to: 'a@b.com', subject: 'Você foi convidado' }).includes('Você foi convidado'));
  });

  test('só aceita endereços dos serviços de push dos navegadores', async () => {
    for (const ok of [
      'https://fcm.googleapis.com/fcm/send/abc',
      'https://updates.push.services.mozilla.com/wpush/v2/abc',
      'https://web.push.apple.com/abc',
      'https://wns2-par02p.notify.windows.com/w/?token=abc',
    ])
      assert.ok(isPushEndpoint(ok), ok);
    for (const bad of [
      'http://fcm.googleapis.com/fcm/send/abc',
      'https://localhost/x',
      'http://169.254.169.254/latest/meta-data',
      'https://10.0.0.5/admin',
      'https://fcm.googleapis.com.ataque.com/x',
      'https://fcm.googleapis.com:8443/x',
      'nada',
    ])
      assert.ok(!isPushEndpoint(bad), bad);

    const me = await loginAs(api, 'lgpd_push');
    const keys = { p256dh: 'x', auth: 'y' };
    const r = await me.c.request('POST', '/push/subscriptions', { endpoint: 'http://169.254.169.254/latest', keys });
    assert.equal(r.status, 400);
    assert.equal(await api.prisma.pushSubscription.count({ where: { userId: me.user.id } }), 0);
  });

  test('fase de teste (LGPD_PARA=admins): quem não é admin não vê termos nem consentimento', async () => {
    const me = await loginAs(api, 'lgpd_membro');
    const body = (await me.c.request('GET', '/me')).body;
    assert.equal(body.termsPending, false);
    assert.equal(body.features.lgpd, false);
  });

  test('amizade: pedir, cancelar e pedir de novo manda um e-mail só', async () => {
    const run = Date.now().toString(36); // a caixa de teste guarda e-mails de rodadas anteriores
    const a = await loginAs(api, `lgpd_amiga${run}`);
    const b = await loginAs(api, `lgpd_alvo${run}`);
    for (let i = 0; i < 3; i++) {
      assert.equal((await a.c.request('POST', '/friends/requests', { who: `@${b.user.handle}` })).status, 201);
      const id = (await a.c.request('GET', '/friends')).body.sent[0].id;
      assert.equal((await a.c.request('DELETE', `/friends/requests/${id}`)).status, 204);
    }
    const mails = (await mailpitMessages(b.user.email)).filter(m => m.Subject.includes('quer ser seu amigo'));
    assert.equal(mails.length, 1);
  });

  test('termos: quem ainda não aceitou a versão atual precisa aceitar (com a idade mínima)', async () => {
    const me = await loginAs(api, 'lgpd_termos');
    await api.prisma.user.update({ where: { id: me.user.id }, data: { role: 'admin' } });
    assert.equal((await me.c.request('GET', '/me')).body.features.lgpd, true);
    assert.equal((await me.c.request('GET', '/me')).body.termsPending, true, 'conta sem aceite (ex.: Google) vê a tela');
    assert.equal((await me.c.request('POST', '/me/terms', { version: '2020-01-01' })).status, 400, 'versão antiga não vale');
    const r = await me.c.request('POST', '/me/terms', { version: TERMS_VERSION });
    assert.equal(r.status, 200);
    assert.equal(r.body.termsPending, false);
    const u = await api.prisma.user.findUniqueOrThrow({ where: { id: me.user.id } });
    assert.equal(u.termsVersion, TERMS_VERSION);
    assert.ok(u.termsAcceptedAt);
  });

  test('prêmio pedido várias vezes ao mesmo tempo é pago uma vez só', async () => {
    const me = await loginAs(api, 'lgpd_premio');
    const xp = api.app.get(XpService);
    const prisma = api.app.get(PrismaService);
    const results = await Promise.all(
      Array.from({ length: 8 }, () => prisma.$transaction(tx => xp.grantGems(tx, me.user.id, 'pesquisa', 'pesquisa-1', 50))),
    );
    assert.equal(results.reduce((a, b) => a + b, 0), 50, 'só um dos pedidos ganha');
    const u = await api.prisma.user.findUniqueOrThrow({ where: { id: me.user.id }, select: { gems: true } });
    assert.equal(u.gems, 50);
    assert.equal(await api.prisma.gemEvent.count({ where: { userId: me.user.id, reason: 'pesquisa' } }), 1);

    const xpResults = await Promise.all(
      Array.from({ length: 8 }, () => prisma.$transaction(tx => xp.grant(tx, me.user.id, 'epic', 'epico-1'))),
    );
    assert.equal(xpResults.filter(n => n > 0).length, 1, 'XP também uma vez só');
  });
});
