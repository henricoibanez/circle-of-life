import type { PersonDto } from './social';

/**
 * Melhorias e problemas (decisão do dono de 02/12/2026; plano em docs/plano-melhorias.md).
 * A pessoa conta uma ideia ou um problema, a IA conversa com ela para entender, os admins
 * avaliam e o que for aprovado é programado pelo Claude Code no computador do dono.
 * Regras e limites num lugar só, como o XP em xp.ts. Os círculos ao publicar ficam em GEMS.melhoria.
 */

export type FeedbackKind = 'melhoria' | 'problema';
export type FeedbackStatus = 'conversando' | 'enviado' | 'aprovado' | 'recusado' | 'desenvolvimento' | 'publicado';

export const FEEDBACK_KIND_LABEL: Record<FeedbackKind, string> = { melhoria: 'Melhoria', problema: 'Problema' };

export const FEEDBACK_STATUS_LABEL: Record<FeedbackStatus, string> = {
  conversando: 'Rascunho',
  enviado: 'Em análise',
  aprovado: 'Aprovado',
  recusado: 'Recusado',
  desenvolvimento: 'Em desenvolvimento',
  publicado: 'Publicado',
};

export const FEEDBACK_LIMITS = {
  /** Tamanho do título. */
  title: 120,
  /** Tamanho de cada mensagem da conversa. */
  message: 2000,
  /** A IA faz no máximo tantas perguntas (contando os pedidos de detalhe); depois fecha o PRD. */
  questions: 10,
  /** Prints por pedido. */
  files: 3,
  /** Pedidos novos por pessoa a cada 24 horas. */
  perDay: 5,
  /** Pedidos parecidos sugeridos para "Apoiar" (no máximo). */
  similar: 3,
  /** Motivo da recusa. */
  reason: 500,
} as const;

/** Situações em que um pedido pode ser apoiado por outras pessoas (ainda vivo). */
export const FEEDBACK_OPEN: FeedbackStatus[] = ['enviado', 'aprovado', 'desenvolvimento'];

/** Contexto que o app guarda sozinho ao enviar (a IA não precisa perguntar). */
export type FeedbackContext = {
  /** Tela em que a pessoa estava antes de abrir o pedido (ex.: "/board"). */
  screen?: string;
  /** "celular" ou "computador". */
  device?: string;
  /** Navegador e sistema (ex.: "Chrome 142 no Android"). */
  browser?: string;
  /** Versão do app (o commit publicado). */
  version?: string;
  /** Dia e hora no aparelho, com o fuso. */
  at?: string;
  timezone?: string;
};

export type FeedbackMessageDto = { id: string; role: 'pessoa' | 'ia'; text: string; createdAt: string };

/** Pedido parecido (sugerido para apoiar): só título, tipo e resumo, sem quem mandou. */
export type FeedbackSimilarDto = { id: string; kind: FeedbackKind; title: string; summary: string; status: FeedbackStatus; supports: number; supported: boolean };

export type FeedbackDto = {
  id: string;
  kind: FeedbackKind;
  title: string;
  status: FeedbackStatus;
  summary: string;
  reason: string;
  context: FeedbackContext | null;
  files: { id: string; url: string }[];
  messages: FeedbackMessageDto[];
  /** Quantas pessoas apoiam (fora quem mandou). */
  supports: number;
  /** Eu sou quem mandou. */
  mine: boolean;
  /** A IA já entendeu o suficiente: a tela destaca "Enviar pedido". */
  ready: boolean;
  /** Pedidos parecidos de outras pessoas (só no rascunho). */
  similar: FeedbackSimilarDto[];
  /** Só para admins: quem mandou. */
  author: PersonDto | null;
  sentAt: string | null;
  reviewedAt: string | null;
  publishedAt: string | null;
  createdAt: string;
};

/** Item das listas (meus pedidos, apoiados e a fila dos admins). */
export type FeedbackListItemDto = {
  id: string;
  kind: FeedbackKind;
  title: string;
  status: FeedbackStatus;
  supports: number;
  mine: boolean;
  author: PersonDto | null;
  sentAt: string | null;
  createdAt: string;
};

export type MyFeedbackDto = { mine: FeedbackListItemDto[]; supported: FeedbackListItemDto[] };
