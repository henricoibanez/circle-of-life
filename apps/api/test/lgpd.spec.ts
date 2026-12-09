/**
 * Correções da varredura de LGPD e segurança (docs/lgpd-varredura.md, 03/12/2026):
 * - T1: o log nunca mostra o código de 6 números nem o e-mail inteiro;
 * - T2: notificação no celular só vai para serviços de push de verdade;
 * - T3: vários pedidos ao mesmo tempo não pagam o mesmo prêmio duas vezes;
 * - T4: pedido de amizade só pelo @ID, com no máximo um e-mail por semana para a mesma pessoa;
 * - D1: "Baixar meus dados" traz tudo da pessoa (e nada dos outros), com limite de 5 por hora;
 * - D2: arquivo que o storage não deixa apagar entra numa lista, é tentado de novo e os admins são avisados.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { TERMS_VERSION } from '@circle/shared';
import { describeMail, maskEmail } from '../src/mail/mail.service';
import { isPushEndpoint } from '../src/notifications/notifications.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { XpService } from '../src/xp/xp.service';
import { StorageService } from '../src/storage/storage.service';
import { StorageOrphansService } from '../src/storage/storage-orphans.service';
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

  test('baixar meus dados: tudo da pessoa, nada dos outros, até 5 vezes por hora', async () => {
    const run = Date.now().toString(36);
    const me = await loginAs(api, `lgpd_dados${run}`);
    const other = await loginAs(api, `lgpd_outro${run}`);
    for (const [who, title] of [[me, 'Minha tarefa secreta'], [other, 'Tarefa de outra pessoa']] as const) {
      const ini = await api.prisma.initiative.create({ data: { userId: who.user.id, title: `Iniciativa ${title}`, areas: ['saude'] } });
      const epic = await api.prisma.epic.create({ data: { userId: who.user.id, initiativeId: ini.id, title: `Épico ${title}`, area: 'saude', areas: ['saude'] } });
      await api.prisma.task.create({ data: { userId: who.user.id, epicId: epic.id, title, areas: ['saude'], checklist: { create: [{ text: 'Passo 1', done: true }] } } });
    }
    await api.prisma.necrologio.create({ data: { userId: me.user.id, html: '<p>Foi uma pessoa generosa.</p><p>Plantou árvores.</p>' } });

    const r = await me.c.request('GET', '/me/export');
    assert.equal(r.status, 200);
    const sheet = (name: string) => r.body.sheets.find((s: { name: string }) => s.name === name);
    const all = JSON.stringify(r.body);
    assert.ok(all.includes('Minha tarefa secreta'));
    assert.ok(!all.includes('Tarefa de outra pessoa'), 'nada de outra pessoa');
    assert.deepEqual(sheet('Necrológio').rows, [['Foi uma pessoa generosa.'], ['Plantou árvores.']]);
    const task = sheet('Tarefas').rows[0];
    assert.equal(task[0], 'Minha tarefa secreta');
    assert.equal(task[8], 'Física');
    assert.equal(task[10], '[x] Passo 1');
    assert.equal(sheet('Conta').rows.find((x: string[]) => x[0] === 'E-mail')[1], me.user.email);
    for (const s of r.body.sheets) {
      assert.ok(s.name.length <= 31, `nome de aba longo demais: ${s.name}`);
      for (const row of s.rows) assert.equal(row.length, s.columns.length, `linha com colunas a mais ou a menos em ${s.name}`);
    }
    for (let i = 0; i < 4; i++) assert.equal((await me.c.request('GET', '/me/export')).status, 200);
    assert.equal((await me.c.request('GET', '/me/export')).status, 429);
  });

  test('arquivo preso no storage: lista, nova tentativa, aviso aos admins e limpeza', async () => {
    const storage = api.app.get(StorageService);
    const orphans = api.app.get(StorageOrphansService);
    const admin = await loginAs(api, `lgpd_admin${Date.now().toString(36)}`, { role: 'admin' });
    await api.prisma.storageOrphan.deleteMany();
    const send = storage.client.send.bind(storage.client);
    const fail = () => Promise.reject(new Error('storage fora do ar'));
    try {
      (storage.client as { send: unknown }).send = fail;
      await storage.remove('users/x/post/preso.jpg'); // não trava quem pediu
      let row = await api.prisma.storageOrphan.findUniqueOrThrow({ where: { key: 'users/x/post/preso.jpg' } });
      assert.equal(row.attempts, 1);
      assert.match(row.lastError, /fora do ar/);
      assert.deepEqual(await orphans.run(), { removed: 0, stuck: 0 }, 'com 2 tentativas ainda não avisa');
      assert.deepEqual(await orphans.run(), { removed: 0, stuck: 1 }, 'na 3ª tentativa avisa');
      const notes = await api.prisma.notification.findMany({ where: { userId: admin.user.id, type: 'arquivos_presos' } });
      assert.equal(notes.length, 1);
      assert.deepEqual(await orphans.run(), { removed: 0, stuck: 0 }, 'não avisa o mesmo arquivo duas vezes');
      row = await api.prisma.storageOrphan.findUniqueOrThrow({ where: { key: 'users/x/post/preso.jpg' } });
      assert.equal(row.attempts, 4);
    } finally {
      (storage.client as { send: unknown }).send = send;
    }
    assert.deepEqual(await orphans.run(), { removed: 1, stuck: 0 }, 'storage de volta: apaga e tira da lista');
    assert.equal(await api.prisma.storageOrphan.count(), 0);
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
