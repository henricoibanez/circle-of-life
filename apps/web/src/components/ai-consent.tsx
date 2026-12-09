'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Icon, type IconName } from './icon';
import { Sheet } from './sheet';
import { Button } from './ui/button';
import { api, type Me } from '@/lib/api';

/** Dá ou retira o consentimento do "Me analise" e atualiza o /me na tela. */
export function useAiConsent() {
  const qc = useQueryClient();
  return async (consent: boolean) => {
    const me = await api<Me>('/me/ai-consent', { method: 'POST', body: { consent } });
    qc.setQueryData(['me'], me);
    return me;
  };
}

// A Eduzz não detalhou o que o Agents for Life guarda (prazo, país, treino): não prometa nada disso aqui (dono, 08/12/2026).
const POINTS: [IconName, string, string][] = [
  ['book', 'O que vai', 'O que estiver nas fontes que você marcar: necrológio, notas da Roda, itens da Pirâmide, sonhos e tarefas.'],
  ['globe', 'Para onde', 'Para a inteligência artificial do Agents for Life (Eduzz), só para montar a sua análise.'],
  [
    'lock',
    'O que protegemos',
    'Antes de sair, o seu nome, e-mails, telefones, CPFs e links viram marcadores. Nomes de outras pessoas que você citar (cônjuge, filhos) vão como estão: se preferir, troque por "minha esposa", "meu filho".',
  ],
  ['calendar', 'Por quanto tempo', 'A análise fica guardada no app até você apagar a conta. A Eduzz, que fornece a IA, se compromete a tratar os dados com segurança.'],
  ['undo', 'Você decide', 'Dá para retirar o consentimento quando quiser, no Perfil. As análises que você já fez continuam no app.'],
];

/**
 * "Antes da sua análise": consentimento específico para mandar os dados à IA externa
 * (LGPD, art. 11: o necrológio pode ter dados sensíveis; decisão do dono de 03/12/2026).
 */
export function AiConsentSheet({ onClose, onAgree }: { onClose: () => void; onAgree: () => void }) {
  const consent = useAiConsent();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const agree = async () => {
    setBusy(true);
    setErr('');
    try {
      await consent(true);
      onAgree();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Não foi possível salvar. Tente de novo.');
      setBusy(false);
    }
  };
  return (
    <Sheet
      title="Antes da sua análise"
      onClose={onClose}
      footer={
        <>
          <Button variant="line" className="flex-1" onClick={onClose}>
            Agora não
          </Button>
          <Button className="flex-1" disabled={busy} onClick={agree}>
            {busy ? 'Aguarde…' : 'Concordo'}
          </Button>
        </>
      }
    >
      <p className="text-sm text-ink/80">Para fazer a análise, o app precisa mandar o que você escreveu para uma inteligência artificial de fora. Leia antes de concordar:</p>
      <ul className="mt-4 space-y-3">
        {POINTS.map(([n, title, text]) => (
          <li key={title} className="flex gap-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
              <Icon n={n} className="h-4 w-4" />
            </span>
            <span className="text-sm">
              <b className="block">{title}</b>
              <span className="text-ink/80">{text}</span>
            </span>
          </li>
        ))}
      </ul>
      {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
    </Sheet>
  );
}
