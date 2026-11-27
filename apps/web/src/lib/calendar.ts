/**
 * Link da Google Agenda que abre a tela de **novo evento já preenchida** (título, dia e descrição).
 * A pessoa ajusta o que quiser (horário, lembrete, convidados) e salva lá mesmo.
 * Não precisa conectar a conta nem autorizar nada (decisão do dono de 27/11/2026).
 */
export function googleCalendarUrl(task: { title: string; description?: string | null; dueDate: string }) {
  // dueDate vem como "2026-11-27". Evento de dia inteiro: o fim é o dia seguinte (exclusivo).
  const [y, m, d] = task.dueDate.slice(0, 10).split('-').map(Number);
  const next = new Date(Date.UTC(y!, m! - 1, d! + 1));
  const ymd = (dt: Date) => dt.toISOString().slice(0, 10).replaceAll('-', '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: task.title,
    dates: `${ymd(new Date(Date.UTC(y!, m! - 1, d!)))}/${ymd(next)}`,
  });
  if (task.description?.trim()) params.set('details', task.description.trim());
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Abre a tela de novo evento numa aba nova (chame dentro de um clique, senão o navegador bloqueia). */
export function openGoogleCalendar(task: Parameters<typeof googleCalendarUrl>[0]) {
  window.open(googleCalendarUrl(task), '_blank', 'noopener');
}
