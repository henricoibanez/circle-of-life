'use client';

import { FEEDBACK_KIND_LABEL, FEEDBACK_STATUS_LABEL, type FeedbackListItemDto, type FeedbackStatus } from '@circle/shared';
import Link from 'next/link';
import { Icon } from '@/components/icon';
import { inputCls } from '@/components/primitives';
import { Sheet } from '@/components/sheet';

/** Cor de cada situação do pedido. */
export const STATUS_COLOR: Record<FeedbackStatus, string> = {
  conversando: '#6b7280',
  enviado: '#0ea5e9',
  aprovado: '#16a34a',
  recusado: '#ef4444',
  desenvolvimento: '#f59e0b',
  publicado: '#7c4dde',
};

export function StatusTag({ status }: { status: FeedbackStatus }) {
  const c = STATUS_COLOR[status];
  return (
    <span className="shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold" style={{ color: c, background: `${c}1a` }}>
      {FEEDBACK_STATUS_LABEL[status]}
    </span>
  );
}

const date = (d: string) => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');

export function FeedbackRow({ f, href }: { f: FeedbackListItemDto; href?: string }) {
  const body = (
    <>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sunk text-muted">
        <Icon n={f.kind === 'problema' ? 'info' : 'sparkles'} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{f.title}</span>
        <span className="block truncate text-xs text-muted">
          {FEEDBACK_KIND_LABEL[f.kind]} · {date(f.sentAt ?? f.createdAt)}
          {f.author ? ` · ${f.author.name}` : ''}
          {f.supports > 0 ? ` · ${f.supports} ${f.supports === 1 ? 'apoio' : 'apoios'}` : ''}
        </span>
      </span>
      <StatusTag status={f.status} />
    </>
  );
  return href ? (
    <Link href={href} className="flex items-center gap-3 p-3.5 hover:bg-sunk/60">
      {body}
    </Link>
  ) : (
    <div className="flex items-center gap-3 p-3.5">{body}</div>
  );
}


/** Quando o navegador não deixa copiar: mostra o texto selecionado para a pessoa copiar na mão. */
export function CopySheet({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <Sheet title="Copie o texto" onClose={onClose}>
      <p className="mb-3 text-sm text-muted">O navegador não deixou copiar sozinho. Toque no texto, selecione tudo e copie.</p>
      <textarea readOnly rows={12} className={inputCls + ' font-mono text-xs'} value={text} onFocus={e => e.currentTarget.select()} />
    </Sheet>
  );
}
