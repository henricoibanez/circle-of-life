import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { client, startApi } from './helpers';

/** O login com e-mail e senha acabou (decisão do dono de 10/12/2026): só Google e Microsoft. */
describe('Sem login com senha', () => {
  let api: Awaited<ReturnType<typeof startApi>>;

  before(async () => {
    api = await startApi({ NODE_ENV: 'development', GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '' });
  });

  after(async () => {
    await api.prisma.$disconnect();
    await api.app.close();
  });

  test('a tela de login não oferece senha', async () => {
    const r = await client(api.url).request('GET', '/auth/providers');
    assert.equal('senha' in r.body, false);
  });

  test('as rotas de senha não existem mais, nem para quem tinha senha', async () => {
    await api.prisma.user.create({ data: { email: 'antiga@x.com', name: 'Antiga', handle: 'antigasenha', passwordHash: 'resumo-antigo' } });
    const c = client(api.url);
    for (const [path, body] of [
      ['/auth/login', { email: 'antiga@x.com', password: 'qualquer1' }],
      ['/auth/signup', { name: 'Nova', email: 'nova@x.com', password: 'segredo123', acceptTerms: true }],
      ['/auth/signup/verify', { email: 'nova@x.com', code: '123456' }],
      ['/auth/password/forgot', { email: 'antiga@x.com' }],
      ['/auth/password/reset', { email: 'antiga@x.com', code: '123456', password: 'segredo123' }],
    ] as const) {
      const r = await c.request('POST', path, body);
      assert.equal(r.status, 404, path);
    }
    assert.equal((await c.request('GET', '/me')).status, 401, 'ninguém entrou');
  });
});
