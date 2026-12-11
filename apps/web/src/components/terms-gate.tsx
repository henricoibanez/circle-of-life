'use client';

import { TERMS_ACCEPT_LABEL, TERMS_VERSION } from '@circle/shared';
import { useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { Wordmark } from './art';
import { Button } from './ui/button';
import { api, logout, type Me } from '@/lib/api';
import { useMe } from '@/lib/me';

/**
 * "Antes de continuar": quem ainda não aceitou a versão atual dos termos e da política
 * de privacidade (contas do Google, quem entrou antes delas existirem ou quando o texto
 * muda) só usa o app depois de aceitar, com a idade mínima (LGPD; decisão do dono de 03/12/2026).
 * Enquanto isso, nada do app aparece por baixo (nem pop-ups, que roubariam o toque).
 */
export function TermsGate({ children }: { children: ReactNode }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!me?.termsPending) return <>{children}</>;

  const accept = async () => {
    setBusy(true);
    setError('');
    try {
      qc.setQueryData(['me'], await api<Me>('/me/terms', { method: 'POST', body: { version: TERMS_VERSION } }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="terms-title" className="fixed inset-0 z-50 overflow-y-auto bg-bg">
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-5 px-6 py-10">
        <Wordmark className="text-[1.5rem]" />
        <div className="space-y-2">
          <h1 id="terms-title" className="text-xl font-bold">
            Antes de continuar
          </h1>
          <p className="text-sm leading-relaxed text-ink/80">
            O Circle of Life guarda tudo o que você coloca nele, inclusive dados sensíveis. Por isso, leia como cuidamos deles e diga se
            está de acordo.
          </p>
        </div>
        <div className="flex flex-col gap-2 text-sm font-semibold">
          <a href="/termos" target="_blank" className="text-primary underline-offset-2 hover:underline">
            Termos de uso
          </a>
          <a href="/privacidade" target="_blank" className="text-primary underline-offset-2 hover:underline">
            Política de privacidade
          </a>
        </div>
        <label className="flex items-start gap-2.5 text-sm text-ink/80">
          <input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--p))]" />
          <span>{TERMS_ACCEPT_LABEL}</span>
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-col gap-2">
          <Button className="w-full py-3" disabled={!checked || busy} onClick={accept}>
            {busy ? 'Aguarde…' : 'Continuar'}
          </Button>
          <Button variant="ghost" className="w-full py-2.5" onClick={() => void logout()}>
            Sair
          </Button>
        </div>
      </div>
    </div>
  );
}
