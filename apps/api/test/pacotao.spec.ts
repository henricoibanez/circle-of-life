import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { FREE_POST_PRICE, STREAK_RISK_HOUR } from '@circle/shared';
import { EngagementService } from '../src/notifications/engagement.module';
import { loginAs, startApi } from './helpers';

const DAY = 86_400_000;
const SP = 'America/Sao_Paulo';
const day = (offset = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: SP }).format(new Date(Date.now() + offset * DAY));
/** Hoje às `h`h30 de Brasília. */
const at = (h: number) => new Date(`${day()}T${String(h).padStart(2, '0')}:30:00-03:00`);

/** Pacotão de 10/12/2026: post pago, ofensiva em risco e pessoa sugerida. */
describe('Pacotão de 10/12/2026', () => {
  let api: Awaited<ReturnType<typeof startApi>>;
  let eng: EngagementService;

  before(async () => {
    api = await startApi({ NODE_ENV: 'development', OVERDUE_HOUR: '8' });
    eng = api.app.get(EngagementService);
  });
  after(async () => {
    await api.prisma.$disconnect();
    await api.app.close();
  });

  const person = (id: string) =>
    api.prisma.user.findUniqueOrThrow({
      where: { id },
      select: { id: true, timezone: true, journey: true, journeyFinishedAt: true, socialUnlockedAt: true, createdAt: true },
    });
  const gems = async (id: string) => (await api.prisma.user.findUniqueOrThrow({ where: { id } })).gems;

  test('post sem conquista custa círculos; conquista de verdade é grátis', async () => {
    const me = await loginAs(api, 'pago1', { gems: FREE_POST_PRICE + 10 });
    const outro = await loginAs(api, 'pago2', { gems: 0 });

    // Conquista: tarefa pronta da própria pessoa.
    const ini = (await me.c.request('POST', '/initiatives', { title: 'I' })).body;
    const ep = (await me.c.request('POST', '/epics', { initiativeId: ini.id, title: 'E', area: 'lazer' })).body;
    const t = (await me.c.request('POST', '/tasks', { epicId: ep.id, title: 'T' })).body;
    // Tarefa ainda não pronta: não vale como conquista (cobra).
    const cedo = await me.c.request('POST', '/posts', { text: 'Ainda não', refType: 'task', refId: t.id });
    assert.equal(cedo.status, 201);
    assert.equal((await api.prisma.post.findUniqueOrThrow({ where: { id: cedo.body.post.id } })).refId, null);
    assert.equal(await gems(me.user.id), 10);

    await me.c.request('POST', `/tasks/${t.id}/move`, { status: 'done' });
    const gratis = await me.c.request('POST', '/posts', { text: 'Feito!', refType: 'task', refId: t.id });
    assert.equal(gratis.status, 201);
    assert.equal((await api.prisma.post.findUniqueOrThrow({ where: { id: gratis.body.post.id } })).refId, t.id);
    assert.equal(await gems(me.user.id), 10, 'compartilhar a conquista não cobra');

    // Sem saldo: recusa com explicação e não publica nada.
    const semSaldo = await me.c.request('POST', '/posts', { text: 'Uma dica' });
    assert.equal(semSaldo.status, 400);
    assert.match(semSaldo.body.message, /conquista/);
    // Conquista de outra pessoa não vale.
    const alheia = await outro.c.request('POST', '/posts', { text: 'Espertinho', refType: 'task', refId: t.id });
    assert.equal(alheia.status, 400);
    assert.equal(await api.prisma.post.count({ where: { authorId: outro.user.id } }), 0);

    // O gasto fica no extrato.
    const ev = await api.prisma.gemEvent.findFirstOrThrow({ where: { userId: me.user.id, reason: 'post_avulso' } });
    assert.equal(ev.amount, -FREE_POST_PRICE);
  });

  test('ofensiva em risco: no fim do dia, só para quem vem de dias seguidos e não abriu hoje', async () => {
    const me = await loginAs(api, 'ofens1');
    const u = await person(me.user.id);
    await api.prisma.userLoginDay.createMany({ data: [{ userId: u.id, day: day(-1) }] });
    assert.equal(await eng.streakRisk(u, at(STREAK_RISK_HOUR)), false, '1 dia só não é ofensiva');

    await api.prisma.userLoginDay.createMany({ data: [{ userId: u.id, day: day(-2) }, { userId: u.id, day: day(-3) }] });
    assert.equal(await eng.streakRisk(u, at(STREAK_RISK_HOUR - 2)), false, 'antes da hora, nada');
    assert.equal(await eng.streakRisk(u, at(STREAK_RISK_HOUR)), true);
    const n = await api.prisma.notification.findFirstOrThrow({ where: { userId: u.id, type: 'ofensiva_risco' } });
    assert.match(n.title, /3 dias/);
    assert.equal(await eng.streakRisk(u, at(STREAK_RISK_HOUR + 1)), false, 'uma vez por dia');

    // Já abriu hoje: sem aviso.
    const outro = await loginAs(api, 'ofens2');
    const o = await person(outro.user.id);
    await api.prisma.userLoginDay.createMany({ data: [-2, -1, 0].map(d => ({ userId: o.id, day: day(d) })) });
    assert.equal(await eng.streakRisk(o, at(STREAK_RISK_HOUR)), false);

    // Na Jornada: sem aviso.
    const novo = await loginAs(api, 'ofens3');
    await api.prisma.user.update({ where: { id: novo.user.id }, data: { journey: true } });
    await api.prisma.userLoginDay.createMany({ data: [-2, -1].map(d => ({ userId: novo.user.id, day: day(d) })) });
    assert.equal(await eng.streakRisk(await person(novo.user.id), at(STREAK_RISK_HOUR)), false);
  });

  test('pessoa sugerida: amigo em comum, uma pessoa por vez e nunca a mesma duas vezes', async () => {
    const [a, b, c] = [await loginAs(api, 'sug_a'), await loginAs(api, 'sug_b'), await loginAs(api, 'sug_c')];
    const friends = (x: typeof a, y: typeof a) =>
      api.prisma.friendship.create({ data: { requesterId: x.user.id, addresseeId: y.user.id, status: 'accepted', acceptedAt: new Date() } });
    await friends(a, b);
    await friends(b, c);
    const u = await person(a.user.id);
    assert.equal(await eng.personTip(u, at(10)), true);
    const n = await api.prisma.notification.findFirstOrThrow({ where: { userId: a.user.id, type: 'pessoa_sugerida' } });
    assert.equal(n.refId, c.user.id);
    assert.match(n.body, /1 amigo em comum/);
    // Dentro de 7 dias não manda outra; depois, não repete a mesma pessoa.
    assert.equal(await eng.personTip(u, at(11)), false);
    assert.equal(await eng.personTip(u, new Date(Date.now() + 8 * DAY)), false);
  });
});
