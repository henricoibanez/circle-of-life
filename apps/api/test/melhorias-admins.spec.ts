import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { loginAs, startApi } from './helpers';

/** Fase de teste (decisão do dono de 02/12/2026): sem MELHORIAS_PARA, só admins usam. */
describe('Melhorias e problemas só para admins', () => {
  let api: Awaited<ReturnType<typeof startApi>>;

  before(async () => {
    delete process.env.MELHORIAS_PARA;
    api = await startApi({ NODE_ENV: 'development', AI_MODE: 'mock' });
  });
  after(async () => {
    await api.prisma.$disconnect();
    await api.app.close();
  });

  test('quem não é admin não vê o atalho e recebe 403; o admin usa normalmente', async () => {
    const ana = await loginAs(api, 'ana');
    const adm = await loginAs(api, 'adm', { role: 'admin' });
    assert.equal((await ana.c.request('GET', '/me')).body.features.melhorias, false);
    assert.equal((await adm.c.request('GET', '/me')).body.features.melhorias, true);
    assert.equal((await ana.c.request('GET', '/feedback')).status, 403);
    assert.equal((await ana.c.request('POST', '/feedback', { title: 'Ideia', text: 'Uma ideia qualquer.' })).status, 403);
    const r = await adm.c.request('POST', '/feedback', { title: 'Ideia do admin', text: 'Testando a fase de admins.' });
    assert.equal(r.status, 201);
    assert.equal((await ana.c.request('GET', `/feedback/${r.body.id}`)).status, 403);
  });
});
