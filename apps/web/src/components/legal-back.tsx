'use client';

import { Icon } from './icon';

/**
 * "Voltar" das páginas de termos e privacidade. Elas abrem numa aba nova (para não perder o
 * que a pessoa já preencheu): se há para onde voltar, volta; se não, fecha a aba; se o
 * navegador não deixar fechar (ex.: app instalado), vai para o início do app.
 */
export function LegalBack() {
  const back = () => {
    // Só volta se a página anterior for do próprio app (nunca para fora dele).
    const fromApp = document.referrer.startsWith(window.location.origin);
    if (fromApp && window.history.length > 1) return window.history.back();
    window.close();
    setTimeout(() => window.location.assign('/'), 300);
  };
  return (
    <button
      type="button"
      onClick={back}
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:bg-sunk"
    >
      <Icon n="arrowL" className="h-4 w-4" />
      Voltar
    </button>
  );
}
