import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { loginAs, startApi } from './helpers';

/** Ordem das listas (decisão do dono de 11/12/2026): loja pelas mais baixadas; membros do grupo em A–Z. */
describe('Ordem das listas', () => {
  let api: Awaited<ReturnType<typeof startApi>>;

  before(async () => {
    api = await startApi({ NODE_ENV: 'development' });
  });
  after(async () => {
    await api.prisma.$disconnect();
    await api.app.close();
  });

  test('loja: pendentes no topo para o admin; depois as mais baixadas e, no empate, A–Z', async () => {
    const admin = await loginAs(api, 'ordem_adm', { role: 'admin' });
    const autor = await loginAs(api, 'ordem_autor');
    let categoria = '';
    const publicar = async (title: string) => {
      const ini = (await autor.c.request('POST', '/initiatives', { title: 'Ini' })).body;
      const ep = (await autor.c.request('POST', '/epics', { initiativeId: ini.id, title, area: 'lazer' })).body;
      await autor.c.request('POST', '/tasks', { epicId: ep.id, title: 'Uma tarefa' });
      const r = await autor.c.request('POST', `/epics/${ep.id}/publish`, { description: 'Uma trilha de teste.', category: 'ordem-teste', priceGems: 0 });
      assert.equal(r.status, 201);
      categoria = r.body.category;
      return r.body.id as string;
    };
    const ids = {
      zebra: await publicar('Zebra'),
      abelha: await publicar('abelha'),
      baleia: await publicar('Baleia'),
      pendente: await publicar('Pendente'),
    };
    const aprovar = (id: string, baseDownloads: number) => api.prisma.trilha.update({ where: { id }, data: { status: 'aprovada', baseDownloads } });
    await aprovar(ids.zebra, 50);
    await aprovar(ids.abelha, 5);
    await aprovar(ids.baleia, 5);

    const titulos = async (c: typeof admin.c) =>
      ((await c.request('GET', `/trilhas?category=${encodeURIComponent(categoria)}`)).body as { title: string }[]).map(t => t.title);
    assert.deepEqual(await titulos(admin.c), ['Pendente', 'Zebra', 'abelha', 'Baleia']);
    const outro = await loginAs(api, 'ordem_leitor');
    assert.deepEqual(await titulos(outro.c), ['Zebra', 'abelha', 'Baleia']);
  });

  test('membros do grupo: gestores primeiro e, em cada parte, A–Z pelo nome', async () => {
    const pessoas = await Promise.all(['ordem_m1', 'ordem_m2', 'ordem_m3', 'ordem_m4'].map(h => loginAs(api, h)));
    const nomes = ['Teresa', 'carla', 'Álvaro', 'Bruno'];
    await Promise.all(pessoas.map((p, i) => api.prisma.user.update({ where: { id: p.user.id }, data: { name: nomes[i] } })));
    const [teresa, ...resto] = pessoas;
    const g = (await teresa!.c.request('POST', '/groups', { name: 'Ordem', description: '', area: 'lazer' })).body;
    for (const p of resto) await p.c.request('POST', `/groups/${g.id}/join`);
    const membros = (await teresa!.c.request('GET', `/groups/${g.id}`)).body.memberList as { name: string }[];
    assert.deepEqual(membros.map(m => m.name), ['Teresa', 'Álvaro', 'Bruno', 'carla']);
  });
});
