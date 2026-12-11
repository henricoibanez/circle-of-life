import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { loginAs, startApi } from './helpers';

type Api = Awaited<ReturnType<typeof startApi>>;
type Login = Awaited<ReturnType<typeof loginAs>>;

/** Amizade aceita direto no banco (o fluxo de pedido já é testado em social.spec). */
async function friends(api: Api, a: Login, b: Login) {
  await api.prisma.friendship.create({ data: { requesterId: a.user.id, addresseeId: b.user.id, status: 'accepted', acceptedAt: new Date() } });
}

describe('Sugestões do Feed', () => {
  let api: Api;
  const u: Record<string, Login> = {};

  before(async () => {
    api = await startApi({ NODE_ENV: 'development' });
    for (const h of ['ana', 'bia', 'caio', 'duda', 'edu', 'fabi', 'gabi', 'hugo']) u[h] = await loginAs(api, h, { gems: 10_000 });
  });
  after(async () => {
    await api.prisma.$disconnect();
    await api.app.close();
  });

  test('pessoas: amigos em comum primeiro, depois grupo em comum; sem amigos, pedidos e bloqueios', async () => {
    const { ana, bia, caio, duda, edu, fabi, gabi, hugo } = u as Record<string, Login>;
    await friends(api, ana!, bia!);
    await friends(api, ana!, caio!);
    await friends(api, bia!, duda!);
    await friends(api, caio!, duda!); // duda: 2 amigos em comum com ana
    await friends(api, bia!, edu!); // edu: 1
    await friends(api, bia!, gabi!); // gabi: bloqueada pela ana
    await friends(api, bia!, hugo!); // hugo: ana já mandou pedido
    await ana!.c.request('POST', `/people/${gabi!.user.id}/block`);
    await ana!.c.request('POST', '/friends/requests', { who: '@hugo' });
    const g = (await ana!.c.request('POST', '/groups', { name: 'Clube do livro', description: '', area: 'intelectual' })).body;
    await fabi!.c.request('POST', `/groups/${g.id}/join`); // fabi: 1 grupo em comum

    const r = await ana!.c.request('GET', '/suggestions');
    assert.equal(r.status, 200);
    assert.deepEqual(
      r.body.people.map((p: { handle: string }) => p.handle),
      ['duda', 'edu', 'fabi'],
    );
    assert.equal(r.body.people[0].mutualFriends, 2);
    assert.equal(r.body.people[2].sharedGroups, 1);
    assert.equal(r.body.people[2].groupName, 'Clube do livro');
  });

  test('grupos: só públicos, fora os meus e banidos; amigos lá dentro, depois área, depois movimento', async () => {
    const { ana, bia, caio, duda, edu } = u as Record<string, Login>;
    // Ana trabalha na área financeira (épico aberto).
    const ini = (await ana!.c.request('POST', '/initiatives', { title: 'Dinheiro' })).body;
    await ana!.c.request('POST', '/epics', { initiativeId: ini.id, title: 'Reserva', area: 'financas' });

    const corrida = (await bia!.c.request('POST', '/groups', { name: 'Corrida', description: '', area: 'saude' })).body; // amiga dentro
    const grana = (await duda!.c.request('POST', '/groups', { name: 'Grana', description: '', area: 'financas' })).body; // área
    const leitura = (await edu!.c.request('POST', '/groups', { name: 'Leitura', description: '', area: 'lazer' })).body; // movimento
    await edu!.c.request('POST', '/posts', { text: 'Bora ler', groupIds: [leitura.id] });
    const quieto = (await edu!.c.request('POST', '/groups', { name: 'Quieto', description: '', area: 'lazer' })).body;
    const privado = (await caio!.c.request('POST', '/groups', { name: 'Secreto', description: '', area: 'saude', private: true })).body;
    const banido = (await caio!.c.request('POST', '/groups', { name: 'Banido', description: '', area: 'saude' })).body;
    await api.prisma.groupBan.create({ data: { groupId: banido.id, userId: ana!.user.id } });

    const r = (await ana!.c.request('GET', '/suggestions')).body;
    const names = r.groups.map((g: { name: string }) => g.name);
    assert.deepEqual(names, ['Corrida', 'Grana', 'Leitura', 'Quieto']);
    assert.ok(!names.includes(privado.name) && !names.includes('Clube do livro'));
    const byName = Object.fromEntries(r.groups.map((g: { name: string }) => [g.name, g]));
    assert.equal(byName.Corrida.friendsIn, 1);
    assert.equal(byName.Grana.areaMatch, true);
    assert.equal(byName.Leitura.recentPosts, 1);
    assert.ok([corrida, grana, quieto].every(Boolean));
  });

  test('entrar num grupo sugerido o tira da lista', async () => {
    const { ana } = u as Record<string, Login>;
    const before = (await ana!.c.request('GET', '/suggestions')).body.groups;
    await ana!.c.request('POST', `/groups/${before[0].id}/join`);
    const now = (await ana!.c.request('GET', '/suggestions')).body.groups;
    assert.ok(!now.some((g: { id: string }) => g.id === before[0].id));
  });
});
