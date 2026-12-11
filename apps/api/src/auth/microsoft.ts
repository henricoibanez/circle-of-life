import { Controller, Get, Injectable, Query, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { Public } from '../common/decorators';
import type { Env } from '../config/env';
import { AuthService } from './auth.service';
import { LoginLogService } from './login-log.service';
import { SessionService } from './session.service';

/**
 * Login com Microsoft (contas pessoais Outlook/Hotmail/Live e contas de empresa ou escola;
 * decisão do dono de 09/12/2026). Usa o protocolo padrão OpenID Connect direto, sem biblioteca:
 * 1. /auth/microsoft manda a pessoa para a tela da Microsoft, com um número aleatório guardado
 *    num cookie (protege contra falsificação, como no Google);
 * 2. a Microsoft devolve um código em /auth/microsoft/callback;
 * 3. o servidor troca o código pelos dados da pessoa direto com a Microsoft (com a chave secreta).
 */

/** Empresa (tenant) que a Microsoft usa para todas as contas pessoais (Outlook, Hotmail, Live). */
export const MS_PERSONAL_TENANT = '9188040d-6c67-4c5b-b112-36a304b66dad';
const AUTHORITY = 'https://login.microsoftonline.com/common/oauth2/v2.0';
const STATE_COOKIE = 'col_oauth_ms';

/** Dados que aproveitamos da conta Microsoft. microsoftId = "tid:oid" (empresa e pessoa). */
export type MicrosoftIdentity = { microsoftId: string; email: string; emailVerified: boolean; name: string; personal: boolean };

export const isMicrosoftConfigured = (config: ConfigService<Env, true>) =>
  Boolean(config.get('MICROSOFT_CLIENT_ID') && config.get('MICROSOFT_CLIENT_SECRET'));

/** A conta Microsoft é pessoal (Outlook/Hotmail)? Usa o tid guardado no microsoftId. */
export const isPersonalMicrosoft = (microsoftId: string | null | undefined) => Boolean(microsoftId?.startsWith(`${MS_PERSONAL_TENANT}:`));

type Claims = Record<string, unknown>;

/**
 * Confere o "token de identidade" que a Microsoft devolveu e tira dele os dados da pessoa.
 * Ele chega direto da Microsoft, numa conexão segura e com a nossa chave secreta (por isso a
 * assinatura não precisa ser conferida de novo; OpenID Connect, 3.1.3.7). Conferimos a quem
 * ele foi dado, quem o emitiu, a validade e o número aleatório da ida.
 *
 * Segurança do e-mail: em conta de empresa, o próprio dono da conta pode escrever qualquer
 * e-mail no perfil, sem confirmar. Por isso o e-mail de conta de empresa só vale quando a
 * Microsoft garante que o domínio é daquela empresa (declaração opcional xms_edov). Sem essa
 * garantia, alguém poderia entrar na conta de outra pessoa. Conta pessoal: a Microsoft
 * confirma o e-mail na criação.
 */
export function microsoftIdentity(claims: Claims, expected: { clientId: string; nonce: string; now?: number }): MicrosoftIdentity | null {
  const tid = typeof claims.tid === 'string' ? claims.tid : '';
  const oid = typeof claims.oid === 'string' ? claims.oid : '';
  const now = (expected.now ?? Date.now()) / 1000;
  if (!tid || !oid) return null;
  if (claims.aud !== expected.clientId) return null;
  if (claims.iss !== `https://login.microsoftonline.com/${tid}/v2.0`) return null;
  if (typeof claims.exp !== 'number' || claims.exp < now - 60) return null;
  if (claims.nonce !== expected.nonce) return null;

  const email = (typeof claims.email === 'string' ? claims.email : '').trim().toLowerCase();
  const personal = tid === MS_PERSONAL_TENANT;
  const edov = claims.xms_edov;
  const domainVerified = edov === true || edov === 1 || edov === '1' || edov === 'true';
  return {
    microsoftId: `${tid}:${oid}`,
    email,
    emailVerified: Boolean(email) && (personal || domainVerified),
    name: (typeof claims.name === 'string' && claims.name.trim()) || email.split('@')[0] || 'Sem nome',
    personal,
  };
}

/** Lê o meio do token (os dados), sem conferir assinatura: veja microsoftIdentity. */
export function decodeIdToken(idToken: string): Claims | null {
  try {
    return JSON.parse(Buffer.from(idToken.split('.')[1] ?? '', 'base64url').toString('utf8')) as Claims;
  } catch {
    return null;
  }
}

/** Conversa com a Microsoft (separado para os testes poderem trocar por um falso). */
@Injectable()
export class MicrosoftClient {
  constructor(private readonly config: ConfigService<Env, true>) {}

  redirectUri() {
    return `${this.config.get('WEB_URL')}/api/auth/microsoft/callback`;
  }

  authorizeUrl(state: string, nonce: string) {
    const q = new URLSearchParams({
      client_id: this.config.get('MICROSOFT_CLIENT_ID'),
      response_type: 'code',
      redirect_uri: this.redirectUri(),
      response_mode: 'query',
      scope: 'openid email profile',
      state,
      nonce,
      prompt: 'select_account',
    });
    return `${AUTHORITY}/authorize?${q}`;
  }

  /** Troca o código pelos dados (token de identidade). Se a Microsoft recusar, devolve o motivo. */
  async exchange(code: string): Promise<{ claims: Claims } | { error: string }> {
    const res = await fetch(`${AUTHORITY}/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: this.config.get('MICROSOFT_CLIENT_ID'),
        client_secret: this.config.get('MICROSOFT_CLIENT_SECRET'),
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.redirectUri(),
        scope: 'openid email profile',
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      // Só o código do erro (ex.: AADSTS7000215 = chave secreta errada); nada de segredo no registro.
      const err = (await res.json().catch(() => ({}))) as { error?: string; error_codes?: number[] };
      return { error: `HTTP ${res.status} ${err.error ?? ''} AADSTS${err.error_codes?.join(',') ?? '?'}` };
    }
    const body = (await res.json()) as { id_token?: string };
    const claims = body.id_token ? decodeIdToken(body.id_token) : null;
    return claims ? { claims } : { error: 'resposta sem token de identidade' };
  }
}

type MsState = { n: string; nonce: string; invite?: string };

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

@Controller('auth')
export class MicrosoftAuthController {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly auth: AuthService,
    private readonly session: SessionService,
    private readonly ms: MicrosoftClient,
    private readonly loginLog: LoginLogService,
  ) {}

  /** Volta ao login com o aviso e guarda o motivo no registro de erros de login. */
  private async fail(res: Response, erro: string, detail = '', email?: string) {
    await this.loginLog.record('microsoft', erro, detail, email);
    return res.redirect(`${this.config.get('WEB_URL')}/login?erro=${erro}`);
  }

  /** Vai para a tela de escolha de conta da Microsoft. Aceita ?invite=código. */
  @Public()
  @Get('microsoft')
  start(@Query('invite') invite: unknown, @Res() res: Response) {
    if (!isMicrosoftConfigured(this.config)) return this.fail(res, 'microsoft-indisponivel');
    const state: MsState = { n: randomBytes(16).toString('base64url'), nonce: randomBytes(16).toString('base64url') };
    if (typeof invite === 'string' && invite.length <= 200) state.invite = invite;
    res.cookie(STATE_COOKIE, Buffer.from(JSON.stringify(state)).toString('base64url'), this.session.cookieOptions(10 * 60 * 1000));
    return res.redirect(this.ms.authorizeUrl(state.n, state.nonce));
  }

  /** A Microsoft devolve a pessoa para cá depois que ela escolhe a conta. */
  @Public()
  @Get('microsoft/callback')
  async callback(@Req() req: Request, @Res() res: Response) {
    if (!isMicrosoftConfigured(this.config)) return this.fail(res, 'microsoft-indisponivel');
    const raw = req.cookies?.[STATE_COOKIE] as string | undefined;
    res.clearCookie(STATE_COOKIE, this.session.cookieOptions());
    let saved: MsState | null = null;
    try {
      saved = raw ? (JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as MsState) : null;
    } catch {
      saved = null;
    }
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    if (!saved?.n || !saved.nonce || !state || !safeEqual(state, saved.n)) {
      return this.fail(res, 'estado-invalido', raw ? 'número da volta diferente do da ida' : 'sem o cookie da ida (expirou ou outro navegador)');
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    if (!code) {
      // ex.: a pessoa cancelou na Microsoft, ou a Microsoft recusou o app
      const why = `voltou sem código: ${String(req.query.error ?? '?')} ${String(req.query.error_description ?? '').slice(0, 300)}`;
      return this.fail(res, 'microsoft-falhou', why);
    }

    let answer: { claims: Claims } | { error: string };
    try {
      answer = await this.ms.exchange(code);
    } catch (e) {
      answer = { error: `sem resposta: ${e instanceof Error ? e.message : String(e)}` };
    }
    if ('error' in answer) return this.fail(res, 'microsoft-falhou', `troca do código recusada: ${answer.error}`);
    const c = answer.claims;
    const email = typeof c.email === 'string' ? c.email : undefined;
    const identity = microsoftIdentity(c, { clientId: this.config.get('MICROSOFT_CLIENT_ID'), nonce: saved.nonce });
    if (!identity) {
      const why =
        `token recusado: tid=${Boolean(c.tid)} oid=${Boolean(c.oid)} aud=${c.aud === this.config.get('MICROSOFT_CLIENT_ID')} ` +
        `iss=${String(c.iss)} nonce=${c.nonce === saved.nonce} exp=${String(c.exp)}`;
      return this.fail(res, 'microsoft-falhou', why, email);
    }

    const result = await this.auth.loginWithMicrosoft(identity, saved.invite);
    if ('error' in result) {
      const erro = result.error === 'email-nao-verificado' ? 'microsoft-email-nao-verificado' : result.error;
      const why = result.error === 'email-nao-verificado' ? `conta ${identity.personal ? 'pessoal' : 'de empresa'}, xms_edov=${String(c.xms_edov)}` : '';
      return this.fail(res, erro, why, identity.email || email);
    }

    await this.session.start(res, result.user.id, 'microsoft');
    return res.redirect(`${this.config.get('WEB_URL')}/`);
  }
}
