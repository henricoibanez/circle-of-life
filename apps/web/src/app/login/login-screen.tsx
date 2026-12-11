'use client';

import { useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { Leaves, Logo, Wordmark } from '@/components/art';
import { MicrosoftLogo } from '@/components/microsoft-logo';
import { api, ApiError } from '@/lib/api';

type Providers = { google: boolean; microsoft: boolean; dev: boolean; convite: boolean };
type DevUser = { id: string; name: string; email: string; role: 'member' | 'admin' };

/** Mensagens para cada motivo de recusa que a API devolve em ?erro=. */
const ERRORS: Record<string, string> = {
  'sem-convite': 'O Circle of Life está em fase de testes e o acesso é só por convite. Peça um convite a um administrador.',
  'convite-outro-email': 'Esse convite é para outro e-mail. Entre com a conta (Google ou Microsoft) do e-mail que recebeu o convite.',
  'email-nao-verificado': 'O e-mail dessa conta Google não está verificado. Use outra conta.',
  'google-indisponivel': 'O login com Google ainda não está configurado neste ambiente.',
  'google-falhou': 'Não foi possível entrar com o Google. Tente de novo.',
  'microsoft-indisponivel': 'O login com Microsoft ainda não está configurado neste ambiente.',
  'microsoft-falhou': 'Não foi possível entrar com a Microsoft. Tente de novo.',
  // Conta de empresa sem o domínio confirmado: o app não confia no e-mail (ninguém entra na conta de outra pessoa).
  'microsoft-email-nao-verificado':
    'A Microsoft não confirmou que esse e-mail é mesmo seu (acontece com algumas contas de empresa). Entre com o Google ou com outra conta.',
  'estado-invalido': 'O login expirou ou foi interrompido. Tente de novo.',
};

/**
 * Tela de login: só Google e Microsoft. O login com e-mail e senha acabou (decisão do dono de
 * 10/12/2026); quem entrava com senha usa o Google ou a Microsoft do mesmo e-mail e cai na mesma conta.
 */
export function LoginScreen() {
  const params = useSearchParams();
  const erro = params.get('erro');
  const [providers, setProviders] = useState<Providers | null>(null);
  const [devUsers, setDevUsers] = useState<DevUser[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [devError, setDevError] = useState('');

  useEffect(() => {
    api<Providers>('/auth/providers').then(p => {
      setProviders(p);
      if (p.dev) api<DevUser[]>('/auth/dev/users').then(setDevUsers);
    });
  }, []);

  const devLogin = async (id: string) => {
    setBusy(id);
    setDevError('');
    try {
      await api('/auth/dev/login', { method: 'POST', body: { userId: id } });
      window.location.href = '/';
    } catch (e) {
      setDevError(e instanceof ApiError ? e.message : 'Algo deu errado. Tente de novo em instantes.');
      setBusy(null);
    }
  };

  const button = (on: boolean | undefined, href: string, icon: ReactNode, label: string) => (
    <a
      href={on ? href : undefined}
      aria-disabled={!on}
      className={`flex w-full items-center justify-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 font-semibold shadow-soft ${
        on ? 'hover:bg-sunk' : 'pointer-events-none opacity-50'
      }`}
    >
      {icon}
      {label}
    </a>
  );

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-sm flex-col px-4 pb-10">
      {/* Topo: logo sobre um degradê suave com folhas, no lugar da ilustração. */}
      <header className="relative -mx-4 overflow-hidden px-4 pb-6 pt-12 text-center">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-primary/15 via-primary/5 to-transparent" />
        <Leaves className="absolute -right-10 -top-6 -z-10 h-44 w-44 opacity-70" />
        <Leaves className="absolute -left-14 top-16 -z-10 h-36 w-36 -scale-x-100 opacity-40" />
        <Logo className="mx-auto h-16 w-16" />
        <Wordmark className="mt-2 text-[2rem]" />
        <p className="mt-1 text-sm text-muted">Planeje e execute a sua vida em sprints.</p>
      </header>

      {erro && <Alert>{ERRORS[erro] ?? ERRORS['google-falhou']}</Alert>}

      <div className="mb-4">
        <h1 className="text-xl font-bold">Que bom te ver</h1>
        <p className="text-sm text-muted">Entre com a sua conta Google ou Microsoft.</p>
      </div>

      <div className="space-y-3">
        {button(providers?.google, '/api/auth/google', <GoogleIcon />, 'Entrar com Google')}
        {providers && !providers.google && <p className="text-center text-xs text-muted">Login com Google ainda não configurado neste ambiente.</p>}
        {button(providers?.microsoft, '/api/auth/microsoft', <MicrosoftLogo />, 'Entrar com Microsoft')}
        {providers && !providers.microsoft && <p className="text-center text-xs text-muted">Login com Microsoft ainda não configurado neste ambiente.</p>}
        <p className="rounded-xl bg-sunk px-3.5 py-2.5 text-xs text-muted">
          Entrava com e-mail e senha? Essa forma de entrar acabou. Use o Google ou a Microsoft com o <b>mesmo e-mail</b>: você cai na sua conta, com tudo o que já fez.
        </p>
        {providers?.convite && <p className="text-center text-xs text-muted">Acesso só por convite, nesta fase de testes.</p>}
      </div>

      {providers?.dev && (
        <section className="mt-8 rounded-2xl border border-dashed border-line p-4">
          <h2 className="text-sm font-semibold">Login de desenvolvimento</h2>
          <p className="mb-3 text-xs text-muted">Só aparece no ambiente local. Entre com um clique:</p>
          {devError && <Alert>{devError}</Alert>}
          <ul className="divide-y divide-line">
            {devUsers.map(u => (
              <li key={u.id}>
                <button
                  onClick={() => devLogin(u.id)}
                  disabled={busy !== null}
                  className="flex w-full items-center gap-3 py-2.5 text-left disabled:opacity-50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-onprimary">
                    {u.name.split(' ').map(w => w[0]).slice(0, 2).join('')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{u.name}</span>
                    <span className="block truncate text-xs text-muted">{u.email}</span>
                  </span>
                  {u.role === 'admin' && <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-primary">Admin</span>}
                  {busy === u.id && <span className="text-xs text-muted">Entrando…</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mb-3 rounded-xl border border-red-500/20 bg-red-500/5 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-400">
      {children}
    </p>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" />
      <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" />
      <path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9z" />
      <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6z" />
    </svg>
  );
}
