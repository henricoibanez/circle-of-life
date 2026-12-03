'use client';

import type { FeedbackContext, FeedbackDto, FeedbackKind, FeedbackListItemDto, FeedbackStatus, MyFeedbackDto } from '@circle/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { api } from './api';

export const FEEDBACK_KEY = ['feedback'];

export function useMyFeedback() {
  return useQuery({ queryKey: [...FEEDBACK_KEY, 'mine'], queryFn: () => api<MyFeedbackDto>('/feedback') });
}

export function useFeedback(id: string) {
  return useQuery({ queryKey: [...FEEDBACK_KEY, id], queryFn: () => api<FeedbackDto>(`/feedback/${id}`), retry: false });
}

export function useAdminFeedback(status: FeedbackStatus) {
  return useQuery({ queryKey: [...FEEDBACK_KEY, 'admin', status], queryFn: () => api<FeedbackListItemDto[]>(`/admin/feedback?status=${status}`) });
}

export function useFeedbackActions() {
  const qc = useQueryClient();
  const keep = (f: FeedbackDto) => {
    qc.setQueryData([...FEEDBACK_KEY, f.id], f);
    qc.invalidateQueries({ queryKey: [...FEEDBACK_KEY, 'mine'] });
    qc.invalidateQueries({ queryKey: [...FEEDBACK_KEY, 'admin'] });
    qc.invalidateQueries({ queryKey: [...FEEDBACK_KEY, f.id, 'prd'] });
    return f;
  };
  const all = () => qc.invalidateQueries({ queryKey: FEEDBACK_KEY });
  return {
    create: (body: { kind?: FeedbackKind; title: string; text: string; fileIds: string[]; context: FeedbackContext }) =>
      api<FeedbackDto>('/feedback', { method: 'POST', body }).then(keep),
    reply: (id: string, text: string) => api<FeedbackDto>(`/feedback/${id}/messages`, { method: 'POST', body: { text } }).then(keep),
    setKind: (id: string, kind: FeedbackKind) => api<FeedbackDto>(`/feedback/${id}`, { method: 'PATCH', body: { kind } }).then(keep),
    send: (id: string) => api<FeedbackDto>(`/feedback/${id}/send`, { method: 'POST' }).then(keep),
    remove: (id: string) => api(`/feedback/${id}`, { method: 'DELETE' }).finally(all),
    support: (id: string, draftId?: string) => api(`/feedback/${id}/support`, { method: 'POST', body: { draftId } }).finally(all),
    unsupport: (id: string) => api(`/feedback/${id}/support`, { method: 'DELETE' }).finally(all),
    approve: (id: string) => api<FeedbackDto>(`/admin/feedback/${id}/approve`, { method: 'POST' }).then(keep),
    reject: (id: string, reason: string) => api<FeedbackDto>(`/admin/feedback/${id}/reject`, { method: 'POST', body: { reason } }).then(keep),
    develop: (id: string) => api<FeedbackDto>(`/admin/feedback/${id}/develop`, { method: 'POST' }).then(keep),
    publish: (id: string) => api<FeedbackDto>(`/admin/feedback/${id}/publish`, { method: 'POST' }).then(keep),
    exportText: () => api<{ text: string; count: number }>('/admin/feedback/export'),
    prdText: (id: string) => api<{ text: string }>(`/admin/feedback/${id}/prd`),
  };
}

/** PRD de um pedido (admin), já carregado para o "Copiar PRD" copiar na hora do toque. */
export function usePrd(id: string, enabled: boolean) {
  return useQuery({ queryKey: [...FEEDBACK_KEY, id, 'prd'], queryFn: () => api<{ text: string }>(`/admin/feedback/${id}/prd`), enabled });
}

/** PRDs dos aprovados (admin), já carregados para o "Copiar PRDs aprovados". */
export function useApprovedPrds() {
  return useQuery({ queryKey: [...FEEDBACK_KEY, 'admin', 'export'], queryFn: () => api<{ text: string; count: number }>('/admin/feedback/export') });
}

/**
 * Copia um texto. Tem que ser chamada direto no toque, com o texto já pronto: o navegador
 * (principalmente o do iPhone) só deixa copiar no momento do toque. Se a cópia moderna for
 * recusada, tenta o jeito antigo (selecionar um campo escondido). Devolve se deu certo.
 */
export function copyText(text: string): Promise<boolean> {
  const old = () => {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    el.remove();
    return ok;
  };
  if (!navigator.clipboard?.writeText) return Promise.resolve(old());
  return navigator.clipboard.writeText(text).then(
    () => true,
    () => old(),
  );
}

// ---------- Contexto automático (ajuste aprovado pelo dono em 02/12/2026) ----------

const LAST_SCREEN = 'col:ultima-tela';

/** Guarda a última tela visitada (fora as de melhorias), para mandar junto com o pedido. */
export function ScreenTracker() {
  const path = usePathname();
  useEffect(() => {
    if (!path || path.startsWith('/melhorias') || path === '/mais') return;
    try {
      sessionStorage.setItem(LAST_SCREEN, path);
    } catch {
      // Navegação privada: segue sem a tela.
    }
  }, [path]);
  return null;
}

/** Navegador e sistema, em texto curto (ex.: "Chrome 142 no Android"). */
function browserLabel(ua: string) {
  const b =
    /Edg\/(\d+)/.exec(ua)?.[1] ? `Edge ${/Edg\/(\d+)/.exec(ua)![1]}`
    : /SamsungBrowser\/(\d+)/.exec(ua) ? `Samsung Internet ${/SamsungBrowser\/(\d+)/.exec(ua)![1]}`
    : /(?:Chrome|CriOS)\/(\d+)/.exec(ua) ? `Chrome ${/(?:Chrome|CriOS)\/(\d+)/.exec(ua)![1]}`
    : /(?:Firefox|FxiOS)\/(\d+)/.exec(ua) ? `Firefox ${/(?:Firefox|FxiOS)\/(\d+)/.exec(ua)![1]}`
    : /Version\/(\d+).*Safari/.exec(ua) ? `Safari ${/Version\/(\d+).*Safari/.exec(ua)![1]}`
    : 'Outro navegador';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'outro sistema';
  return `${b} no ${os}`;
}

/** O que o app guarda sozinho ao criar o pedido: a IA não precisa perguntar. */
export function feedbackContext(): FeedbackContext {
  const ua = navigator.userAgent;
  let screen: string | undefined;
  try {
    screen = sessionStorage.getItem(LAST_SCREEN) ?? undefined;
  } catch {
    screen = undefined;
  }
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches;
  const mobile = /Mobi|Android|iPhone|iPad/.test(ua) || window.matchMedia?.('(pointer: coarse)').matches;
  return {
    screen,
    device: `${mobile ? 'celular' : 'computador'}${standalone ? ' (app instalado)' : ''}`,
    browser: browserLabel(ua),
    version: process.env.NEXT_PUBLIC_APP_VERSION || 'desconhecida',
    at: new Date().toLocaleString('pt-BR'),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}
