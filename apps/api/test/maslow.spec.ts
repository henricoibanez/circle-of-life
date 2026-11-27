import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { loginAs, startApi } from './helpers';

describe('Pirâmide de Maslow', () => {
  let api: Awaited<ReturnType<typeof startApi>>;

  before(async () => {
    api = await startApi({ NODE_ENV: 'development' });
  });
  after(async () => {
    await api.prisma.$disconnect();
    await api.app.close();
  });

  test('marcar e desmarcar itens; item inexistente é recusado', async () => {
    const { c } = await loginAs(api, 'mas1');
    let r = await c.request('PUT', '/maslow/checks/fis-0', { checked: true });
    assert.deepEqual(r.body.checks, ['fis-0']);
    await c.request('PUT', '/maslow/checks/fis-0', { checked: true });
    r = await c.request('PUT', '/maslow/checks/seg-1', { checked: true });
    assert.equal(r.body.checks.length, 2, 'marcar de novo não duplica');
    r = await c.request('PUT', '/maslow/checks/fis-0', { checked: false });
    assert.deepEqual(r.body.checks, ['seg-1']);
    assert.equal((await c.request('PUT', '/maslow/checks/fis-99', { checked: true })).status, 400);
  });

  test('itens da folha do método: o último de cada nível existe e o seguinte não', async () => {
    const { c } = await loginAs(api, 'mas4');
    // aut tem 8 itens; os outros níveis, 7 (decisão do dono de 11/11/2026)
    for (const [level, n] of [['aut', 8], ['est', 7], ['soc', 7], ['seg', 7], ['fis', 7]] as const) {
      assert.equal((await c.request('PUT', `/maslow/checks/${level}-${n - 1}`, { checked: true })).status, 200, `${level}-${n - 1}`);
      assert.equal((await c.request('PUT', `/maslow/checks/${level}-${n}`, { checked: true })).status, 400, `${level}-${n}`);
    }
  });

  test('reflexões por nível: criar, listar e apagar (só as próprias)', async () => {
    const me = await loginAs(api, 'mas2');
    const other = await loginAs(api, 'mas3');
    const r = await me.c.request('POST', '/maslow/notes', { level: 'seg', text: 'Montar a reserva' });
    assert.equal(r.body.notes[0].text, 'Montar a reserva');
    assert.equal((await me.c.request('POST', '/maslow/notes', { level: 'xyz', text: 'a' })).status, 400);
    const id = r.body.notes[0].id;
    assert.equal((await other.c.request('DELETE', `/maslow/notes/${id}`)).status, 404);
    assert.equal((await me.c.request('DELETE', `/maslow/notes/${id}`)).status, 204);
  });
});
