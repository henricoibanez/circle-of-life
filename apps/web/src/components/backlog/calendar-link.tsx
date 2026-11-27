'use client';

import { Icon } from '@/components/icon';
import { googleCalendarUrl } from '@/lib/calendar';

/** Botão que abre a tela de novo evento da Google Agenda já preenchida com a tarefa. */
export function CalendarLink({ task }: { task: Parameters<typeof googleCalendarUrl>[0] }) {
  return (
    <a
      href={googleCalendarUrl(task)}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2.5 rounded-xl bg-sunk px-3.5 py-2.5 text-sm font-semibold text-primary hover:bg-primary/10"
    >
      <Icon n="calendar" className="h-4 w-4" />
      <span>Adicionar à Google Agenda</span>
    </a>
  );
}
