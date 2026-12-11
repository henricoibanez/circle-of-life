import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { AuthService } from '../src/auth/auth.service';
import { MicrosoftClient, MS_PERSONAL_TENANT, microsoftIdentity } from '../src/auth/microsoft';
import { hashInviteToken } from '../src/invites/invite-token';
import { client, startApi } from './helpers';

const CLIENT_ID = 'app-teste-ms';
const WORK_TENANT = '11111111-2222-3333-4444-555555555555';

/** Dados que a Microsoft devolveria (token de identidade já aberto). */
function claims(over: Record<string, unknown> = {}) {
  const tid = (over.tid as string) ?? MS_PERSONAL_TENANT;
  return {
    aud: CLIENT_ID,
    iss: `https://login.microsoftonline.com/${tid}/v2.0`,
    exp: Math.floor(Date.now() / 1000) + 600,
    tid,
    oid: 'oid-1',
    email: 'ana@outlook.com',
    name: 'Ana Outlook',
    ...over,
  };
}

describe('Login com Microsoft (decisão do dono de 09/12/2026)', () => {
  let api: Awaited<ReturnType<typeof startApi>>;
  let adminId: string;
  /** Próxima resposta da "Microsoft" falsa (o nonce é posto pelo teste, a partir da ida). */
  let next: Record<string, unknown> | null = null;

  before(async () => {
    api = await startApi({ MICROSOFT_CLIENT_ID: CLIENT_ID, MICROSOFT_CLIENT_SECRET: 'segredo', ADMIN_EMAILS: 'chefe@outlook.com' });
    api.app.get(MicrosoftClient).exchange = async () => (next ? { claims: next } : { error: 'HTTP 401 invalid_client AADSTS7000215' });
    adminId = (await api.prisma.user.create({ data: { email: 'adm-ms@teste.local', name: 'Adm', handle: 'admms', role: 'admin' } })).id;
  });

  after(async () => {
    await api.prisma.$disconnect();
    await api.app.close();
  });

  /** Faz a ida e a volta pela Microsoft com o cliente c, devolvendo o endereço final. */
  async function roundTrip(c: ReturnType<typeof client>, data: Record<string, unknown> | null, invite?: string) {
    const go = await c.request('GET', `/auth/microsoft${invite ? `?invite=${invite}` : ''}`);
    assert.equal(go.status, 302);
    const to = new URL(go.headers.get('location')!);
    assert.equal(to.host, 'login.microsoftonline.com');
    assert.equal(to.searchParams.get('client_id'), CLIENT_ID);
    assert.match(to.searchParams.get('redirect_uri')!, /\/api\/auth\/microsoft\/callback$/);
    next = data && { ...data, nonce: data.nonce ?? to.searchParams.get('nonce') };
    const back = await c.request('GET', `/auth/microsoft/callback?code=abc&state=${to.searchParams.get('state')}`);
    assert.equal(back.status, 302);
    return back.headers.get('location')!;
  }

  test('providers mostra o botão da Microsoft', async () => {
    const res = await client(api.url).request('GET', '/auth/providers');
    assert.equal(res.body.microsoft, true);
  });

  test('conta pessoal com convite: cria a conta, entra e a agenda vira o Outlook', async () => {
    await api.prisma.invite.create({
      data: { email: 'ana@outlook.com', tokenHash: hashInviteToken('t-ana'), invitedById: adminId, expiresAt: new Date(Date.now() + 86400000) },
    });
    const c = client(api.url);
    const where = await roundTrip(c, claims(), 't-ana');
    assert.doesNotMatch(where, /erro=/);
    const me = await c.request('GET', '/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.email, 'ana@outlook.com');
    assert.equal(me.body.journey, true, 'conta nova começa pela Jornada');
    assert.equal(me.body.microsoftConnected, true);
    assert.equal(me.body.calendar, 'outlook');
    const user = await api.prisma.user.findUniqueOrThrow({ where: { email: 'ana@outlook.com' } });
    assert.equal(user.microsoftId, `${MS_PERSONAL_TENANT}:oid-1`);
    assert.equal(user.lastLoginMethod, 'microsoft');
  });

  test('sem convite: recusado', async () => {
    const where = await roundTrip(client(api.url), claims({ oid: 'oid-2', email: 'estranho@outlook.com' }));
    assert.match(where, /\/login\?erro=sem-convite$/);
    const log = await api.prisma.loginFailure.findFirst({ where: { email: 'estranho@outlook.com' } });
    assert.equal(log?.method, 'microsoft');
    assert.equal(log?.reason, 'sem-convite', 'o erro de login fica registrado');
  });

  test('conta de empresa sem o domínio confirmado (xms_edov): recusada, sem criar nem ligar conta', async () => {
    // Alguém de outra empresa escreve no perfil o e-mail de quem já tem conta: não pode entrar nela.
    const where = await roundTrip(client(api.url), claims({ tid: WORK_TENANT, oid: 'oid-x', email: 'ana@outlook.com' }));
    assert.match(where, /\/login\?erro=microsoft-email-nao-verificado$/);
    const user = await api.prisma.user.findUniqueOrThrow({ where: { email: 'ana@outlook.com' } });
    assert.equal(user.microsoftId, `${MS_PERSONAL_TENANT}:oid-1`, 'a conta da Ana continua ligada só à conta dela');
  });

  test('conta de empresa com domínio confirmado: entra e a agenda é o Outlook da empresa', async () => {
    const c = client(api.url);
    const where = await roundTrip(c, claims({ tid: WORK_TENANT, oid: 'oid-w', email: 'Chefe@Outlook.com', xms_edov: true }));
    assert.doesNotMatch(where, /erro=/);
    const me = await c.request('GET', '/me');
    assert.equal(me.body.role, 'admin', 'ADMIN_EMAILS vale também pela Microsoft');
    assert.equal(me.body.calendar, 'outlook-empresa');
  });

  test('quem já tem conta pelo e-mail é ligado à Microsoft; entrar pelo Google volta a agenda para o Google', async () => {
    const old = await api.prisma.user.create({ data: { email: 'antigo@hotmail.com', name: 'Antigo', handle: 'antigo', lastLoginMethod: 'google' } });
    const c = client(api.url);
    await roundTrip(c, claims({ oid: 'oid-3', email: 'antigo@hotmail.com' }));
    const me = await c.request('GET', '/me');
    assert.equal(me.body.id, old.id);
    assert.equal(me.body.journey, false, 'quem já tinha conta não entra na Jornada');
    assert.equal(me.body.calendar, 'outlook');
    // Entrou depois pelo Google: a agenda acompanha o último login.
    await api.prisma.user.update({ where: { id: old.id }, data: { lastLoginMethod: 'google' } });
    assert.equal((await c.request('GET', '/me')).body.calendar, 'google');
  });

  test('volta sem o cookie da ida, com número trocado ou cancelada: recusada', async () => {
    const res = await client(api.url).request('GET', '/auth/microsoft/callback?code=abc&state=falso');
    assert.match(res.headers.get('location')!, /erro=estado-invalido$/);

    const c = client(api.url);
    await c.request('GET', '/auth/microsoft');
    const wrong = await c.request('GET', '/auth/microsoft/callback?code=abc&state=outro');
    assert.match(wrong.headers.get('location')!, /erro=estado-invalido$/);

    const c2 = client(api.url);
    const go = await c2.request('GET', '/auth/microsoft');
    const state = new URL(go.headers.get('location')!).searchParams.get('state');
    const cancel = await c2.request('GET', `/auth/microsoft/callback?error=access_denied&state=${state}`);
    assert.match(cancel.headers.get('location')!, /erro=microsoft-falhou$/);
  });

  test('token com nonce trocado ou de outro app: recusado', async () => {
    assert.match(await roundTrip(client(api.url), claims({ nonce: 'outro' })), /erro=microsoft-falhou$/);
    assert.match(await roundTrip(client(api.url), claims({ aud: 'outro-app' })), /erro=microsoft-falhou$/);
    assert.match(await roundTrip(client(api.url), null), /erro=microsoft-falhou$/);
    const log = await api.prisma.loginFailure.findFirst({ where: { detail: { contains: 'AADSTS7000215' } } });
    assert.ok(log, 'o motivo da Microsoft (código AADSTS) fica registrado, sem a chave');
    assert.ok(!log.detail.includes('segredo'));
  });

  test('microsoftIdentity confere emissor e validade', () => {
    const base = { clientId: CLIENT_ID, nonce: 'n' };
    assert.ok(microsoftIdentity(claims({ nonce: 'n' }), base));
    assert.equal(microsoftIdentity(claims({ nonce: 'n', iss: 'https://falso.com/v2.0' }), base), null);
    assert.equal(microsoftIdentity(claims({ nonce: 'n', exp: Math.floor(Date.now() / 1000) - 3600 }), base), null);
    assert.equal(microsoftIdentity(claims({ nonce: 'n', email: '' }), base)!.emailVerified, false);
  });

  test('loginWithMicrosoft: link de convite aberto com outra conta mostra o aviso', async () => {
    await api.prisma.invite.create({
      data: { email: 'certo@outlook.com', tokenHash: hashInviteToken('t-certo-ms'), invitedById: adminId, expiresAt: new Date(Date.now() + 86400000) },
    });
    const result = await api.app
      .get(AuthService)
      .loginWithMicrosoft({ microsoftId: 'x:y', email: 'errado@outlook.com', emailVerified: true, name: 'E', personal: true }, 't-certo-ms');
    assert.deepEqual(result, { error: 'convite-outro-email' });
  });
});
