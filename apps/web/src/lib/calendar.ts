import type { Me } from './api';

type CalTask = { title: string; description?: string | null; dueDate: string };

/** Qual agenda aparece, conforme o último login (decisão do dono de 09/12/2026; nunca as duas). */
export type CalendarKind = Me['calendar'];

/** Nome da agenda nos textos da tela. */
export const calendarName = (kind: CalendarKind) => (kind === 'google' ? 'Google Agenda' : 'calendário do Outlook');

/** "Adicionar à Google Agenda" / "Adicionar ao calendário do Outlook". */
export const calendarAction = (kind: CalendarKind) => (kind === 'google' ? 'Adicionar à Google Agenda' : 'Adicionar ao calendário do Outlook');

/** Dia do prazo ("2026-11-27") e o dia seguinte, para o evento de dia inteiro. */
function days(dueDate: string) {
  const [y, m, d] = dueDate.slice(0, 10).split('-').map(Number);
  return { start: new Date(Date.UTC(y!, m! - 1, d!)), end: new Date(Date.UTC(y!, m! - 1, d! + 1)) };
}

/**
 * Link da Google Agenda que abre a tela de **novo evento já preenchida** (título, dia e descrição).
 * A pessoa ajusta o que quiser (horário, lembrete, convidados) e salva lá mesmo.
 * Não precisa conectar a conta nem autorizar nada (decisão do dono de 27/11/2026).
 */
export function googleCalendarUrl(task: CalTask) {
  // Evento de dia inteiro: o fim é o dia seguinte (exclusivo).
  const { start, end } = days(task.dueDate);
  const ymd = (dt: Date) => dt.toISOString().slice(0, 10).replaceAll('-', '');
  const params = new URLSearchParams({ action: 'TEMPLATE', text: task.title, dates: `${ymd(start)}/${ymd(end)}` });
  if (task.description?.trim()) params.set('details', task.description.trim());
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Mesmo link para o Outlook: abre o novo evento já preenchido. Conta pessoal (Outlook/Hotmail)
 * usa outlook.live.com; conta de empresa ou escola, outlook.office.com.
 */
export function outlookCalendarUrl(task: CalTask, work: boolean) {
  const { start, end } = days(task.dueDate);
  const ymd = (dt: Date) => dt.toISOString().slice(0, 10);
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: task.title,
    startdt: ymd(start),
    enddt: ymd(end),
    allday: 'true',
  });
  if (task.description?.trim()) params.set('body', task.description.trim());
  return `https://outlook.${work ? 'office' : 'live'}.com/calendar/0/deeplink/compose?${params.toString()}`;
}

/** Link da agenda certa para a pessoa. */
export function calendarUrl(task: CalTask, kind: CalendarKind = 'google') {
  return kind === 'google' ? googleCalendarUrl(task) : outlookCalendarUrl(task, kind === 'outlook-empresa');
}

/** Abre a tela de novo evento numa aba nova (chame dentro de um clique, senão o navegador bloqueia). */
export function openCalendar(task: CalTask, kind: CalendarKind = 'google') {
  window.open(calendarUrl(task, kind), '_blank', 'noopener');
}
