'use client';

import { Icon } from '@/components/icon';
import { calendarAction, calendarUrl } from '@/lib/calendar';
import { useMe } from '@/lib/me';

/**
 * Botão que abre a tela de novo evento já preenchida com a tarefa: Google Agenda ou
 * calendário do Outlook, conforme o último login (nunca os dois).
 */
export function CalendarLink({ task }: { task: Parameters<typeof calendarUrl>[0] }) {
  const kind = useMe().data?.calendar ?? 'google';
  return (
    <a
      href={calendarUrl(task, kind)}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2.5 rounded-xl bg-sunk px-3.5 py-2.5 text-sm font-semibold text-primary hover:bg-primary/10"
    >
      <Icon n="calendar" className="h-4 w-4" />
      <span>{calendarAction(kind)}</span>
    </a>
  );
}
