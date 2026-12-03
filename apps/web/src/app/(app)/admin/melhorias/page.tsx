'use client';

import type { FeedbackStatus } from '@circle/shared';
import { useState } from 'react';
import { CopySheet, FeedbackRow } from '@/components/feedback';
import { Header } from '@/components/header';
import { Icon } from '@/components/icon';
import { Card, Chips } from '@/components/primitives';
import { useToast } from '@/components/toasts';
import { Button } from '@/components/ui/button';
import { copyText, useAdminFeedback, useApprovedPrds } from '@/lib/feedback';
import { useSheets } from '@/components/sheet';

const TABS: { id: FeedbackStatus; label: string; empty: string }[] = [
  { id: 'enviado', label: 'Enviados', empty: 'Nenhum pedido aguardando avaliação.' },
  { id: 'aprovado', label: 'Aprovados', empty: 'Nenhum pedido aprovado na fila.' },
  { id: 'desenvolvimento', label: 'Em desenvolvimento', empty: 'Nada em desenvolvimento agora.' },
  { id: 'publicado', label: 'Publicados', empty: 'Nenhum pedido publicado ainda.' },
  { id: 'recusado', label: 'Recusados', empty: 'Nenhum pedido recusado.' },
];

/**
 * Só administradores: avaliar os pedidos de melhoria e problema. "Copiar para o Claude" copia
 * os aprovados e em desenvolvimento em texto, para o dono colar no Claude Code (decisão de 02/12/2026).
 */
export default function MelhoriasAdminPage() {
  const [tab, setTab] = useState<FeedbackStatus>('enviado');
  const { data } = useAdminFeedback(tab);
  const prds = useApprovedPrds();
  const toast = useToast();
  const { openSheet } = useSheets();
  const info = TABS.find(t => t.id === tab)!;

  // O texto já vem carregado: copia no próprio toque (o navegador só deixa assim).
  const copy = () => {
    const r = prds.data;
    if (!r) return;
    if (!r.count) return toast('Não há pedidos aprovados para copiar.');
    void copyText(r.text).then(ok =>
      ok
        ? toast(r.count === 1 ? '1 PRD copiado. Cole na conversa com o Claude Code.' : `${r.count} PRDs copiados. Cole na conversa com o Claude Code.`)
        : openSheet(close => <CopySheet text={r.text} onClose={close} />),
    );
  };

  return (
    <>
      <Header title="Melhorias e problemas" sub="Avalie os pedidos das pessoas" />
      <div className="space-y-4 px-4 pb-8">
        <Card className="space-y-2 p-4">
          <p className="text-sm text-ink/80">
            Cada pedido vira um PRD (o documento do que precisa ser feito). Copie os PRDs dos aprovados e cole na conversa com o Claude Code: para cada um, ele mostra um mini-plano e só programa depois do seu OK. Dentro de cada pedido também há o botão Copiar PRD.
          </p>
          <Button variant="accent" className="w-full" disabled={!prds.data} onClick={copy}>
            <Icon n="sparkles" className="h-4 w-4" />
            {prds.data ? `Copiar PRDs aprovados (${prds.data.count})` : 'Carregando…'}
          </Button>
        </Card>
        <Chips items={TABS.map(t => ({ id: t.id, label: t.label }))} value={tab} onChange={id => setTab(id as FeedbackStatus)} />
        {data && !data.length && <p className="py-8 text-center text-sm text-muted">{info.empty}</p>}
        {!!data?.length && (
          <Card className="divide-y divide-line overflow-hidden">
            {data.map(f => (
              <FeedbackRow key={f.id} f={f} href={`/melhorias/${f.id}`} />
            ))}
          </Card>
        )}
      </div>
    </>
  );
}
