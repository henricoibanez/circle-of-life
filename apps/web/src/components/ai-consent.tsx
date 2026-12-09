'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Icon, type IconName } from './icon';
import { Sheet, useSheets } from './sheet';
import { useToast } from './toasts';
import { Button } from './ui/button';
import { api, type Me } from '@/lib/api';

/** Dá ou retira o consentimento da IA (Me analise e Melhorias e problemas) e atualiza o /me na tela. */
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
  [
    'book',
    'O que vai',
    'No Me analise, o que estiver nas fontes que você marcar: necrológio, notas da Roda, itens da Pirâmide, sonhos e tarefas. Em Melhorias e problemas, o que você escrever sobre o pedido (os prints não vão).',
  ],
  ['globe', 'Para onde', 'Para a inteligência artificial do Agents for Life (Eduzz), só para montar a sua análise e o resumo dos seus pedidos.'],
  [
    'lock',
    'O que protegemos',
    'Antes de sair, o seu nome, e-mails, telefones, CPFs e links viram marcadores. Nomes de outras pessoas que você citar (cônjuge, filhos) vão como estão: se preferir, troque por "minha esposa", "meu filho".',
  ],
  ['calendar', 'Por quanto tempo', 'O que a IA devolve fica guardado no app até você apagar a conta. A Eduzz, que fornece a IA, se compromete a tratar os dados com segurança.'],
  [
    'undo',
    'Você decide',
    'Dá para retirar o consentimento quando quiser, no Perfil. Sem ele, o Me analise e Melhorias e problemas ficam desligados; o que você já fez continua no app.',
  ],
];

/**
 * "Antes de usar a IA": consentimento específico para mandar os dados à IA externa
 * (LGPD, art. 11: o necrológio pode ter dados sensíveis; decisão do dono de 03/12/2026).
 * Um aceite só vale para o Me analise e para Melhorias e problemas (decisão do dono de 08/12/2026).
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
      title="Antes de usar a IA"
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
      <p className="text-sm text-ink/80">O Me analise e Melhorias e problemas mandam o que você escreve para uma inteligência artificial de fora. Leia antes de concordar:</p>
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

/**
 * Abre o aceite. Se a pessoa fechar sem concordar, avisa que a função fica desligada
 * (decisão do dono de 08/12/2026: sem o aceite, o Me analise e Melhorias e problemas ficam travados).
 */
export function useAskAiConsent() {
  const { openSheet } = useSheets();
  const toast = useToast();
  return (what: string, onAgree?: () => void) =>
    openSheet(close => {
      let agreed = false;
      const dismiss = () => {
        close();
        if (!agreed) toast(`Sem o seu aceite, ${what} fica desligado. Você pode aceitar quando quiser, aqui ou no Perfil.`);
      };
      return (
        <AiConsentSheet
          onClose={dismiss}
          onAgree={() => {
            agreed = true;
            close();
            toast('Consentimento registrado');
            onAgree?.();
          }}
        />
      );
    });
}

/** Aviso no topo da tela enquanto falta o aceite da IA, com o botão para ler e aceitar. */
export function AiConsentNotice({ what, onAgree }: { what: string; onAgree?: () => void }) {
  const ask = useAskAiConsent();
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 p-3.5 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
      <Icon n="lock" className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="flex-1">
        <p className="text-sm font-semibold">Para usar {what}, aceite o envio dos seus dados para a IA.</p>
        <p className="mt-0.5 text-xs opacity-80">Enquanto você não aceitar, nada do que você escreve vai para a IA.</p>
        <Button className="mt-2.5 px-3 py-2" onClick={() => ask(what, onAgree)}>
          Ler e aceitar
        </Button>
      </div>
    </div>
  );
}
