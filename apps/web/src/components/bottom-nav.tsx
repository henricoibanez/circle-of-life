'use client';

import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Icon, type IconName } from './icon';
import { Sheet, useSheets } from './sheet';
import { useBacklogSheets } from './backlog/use-backlog-sheets';
import { usePostForm } from './feed/post-form';
import { journeyActive, socialLocked } from '@/lib/journey';
import { useMe } from '@/lib/me';
import { FEED_KEY } from '@/lib/feed';
import { STORIES_KEY } from '@/lib/stories';

const TABS: { href: string; icon: IconName; label: string }[] = [
  { href: '/feed', icon: 'home', label: 'Feed' },
  { href: '/board', icon: 'board', label: 'Board' },
  { href: '/grupos', icon: 'users', label: 'Grupos' },
  { href: '/mais', icon: 'grid', label: 'Mais' },
];
const JOURNEY_TAB = { href: '/jornada', icon: 'flag' as IconName, label: 'Jornada' };

/** Barra inferior: Feed, Board, botão "+", Grupos (amigos e grupos) e Mais. O Backlog fica no Mais. */
export function BottomNav() {
  const path = usePathname();
  const { openSheet } = useSheets();
  const { data: me } = useMe();
  const qc = useQueryClient();
  // Na Jornada de primeiro acesso, a primeira aba é a Jornada (no lugar do Feed).
  const tabs = journeyActive(me) ? [JOURNEY_TAB, ...TABS.slice(1)] : TABS;
  // "Mais" fica marcado também nas telas que se abrem a partir dele; a tela da sprint é parte do Board.
  const active = path.startsWith('/sprint') ? '/board' : (tabs.find(t => path.startsWith(t.href))?.href ?? '/mais');

  const tab = (t: (typeof TABS)[number]) => {
    const on = active === t.href;
    return (
      <Link
        key={t.href}
        href={t.href}
        aria-current={on ? 'page' : undefined}
        onClick={e => {
          // Já no Feed: tocar na aba volta ao topo e atualiza (como nas redes sociais).
          if (t.href !== '/feed' || path !== '/feed') return;
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          void qc.resetQueries({ queryKey: FEED_KEY });
          void qc.invalidateQueries({ queryKey: STORIES_KEY });
        }}
        className={`mx-1 flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[0.75rem] font-medium ${on ? 'bg-primary/10 text-primary' : 'text-ink/70'}`}
      >
        <Icon n={t.icon} className="h-6 w-6" sw={1.7} />
        {t.label}
      </Link>
    );
  };

  return (
    <nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-2"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.5rem)' }}
    >
      <div className="pointer-events-auto mx-auto flex max-w-2xl items-center rounded-[1.75rem] border border-line/80 bg-surface/95 px-1 py-1.5 shadow-soft backdrop-blur-md">
        {tab(tabs[0]!)}
        {tab(tabs[1]!)}
        <div className="flex flex-1 justify-center">
          <button
            onClick={() => openSheet(close => <AddSheet onClose={close} />)}
            aria-label="Adicionar"
            className="-mt-7 grid h-[3.75rem] w-[3.75rem] place-items-center rounded-full bg-primary text-onprimary shadow-lg shadow-primary/30 ring-[0.3125rem] ring-bg"
          >
            <Icon n="plus" className="h-8 w-8" sw={2.2} />
          </button>
        </div>
        {tab(tabs[2]!)}
        {tab(tabs[3]!)}
      </div>
    </nav>
  );
}

/** Folha do botão "+": escolher o que criar. */
export function AddSheet({ onClose }: { onClose: () => void }) {
  const sheets = useBacklogSheets();
  const newPost = usePostForm();
  const { data: me } = useMe();
  const all: { n: IconName; title: string; d: string; bg: string; ic: string; open: () => void }[] = [
    { n: 'target', title: 'Nova Iniciativa', d: 'Objetivo estratégico de alto nível', bg: 'bg-primary/5', ic: 'bg-primary text-onprimary', open: () => sheets.openInitiative() },
    { n: 'layersArea', title: 'Novo Épico', d: 'Conjunto de entregáveis relacionados', bg: 'bg-accent/5', ic: 'bg-accent text-onprimary', open: () => sheets.openEpic() },
    { n: 'checkSq', title: 'Nova Tarefa', d: 'Ação específica e executável', bg: 'bg-sunk/60', ic: 'bg-emerald-600 text-white', open: () => sheets.openTask() },
    { n: 'edit', title: 'Novo post', d: 'Compartilhar algo no feed', bg: 'bg-sunk/60', ic: 'bg-ink text-bg', open: () => newPost() },
  ];
  // Rede social trancada (Jornada): sem "Novo post".
  const opts = socialLocked(me) ? all.filter(o => o.title !== 'Novo post') : all;
  return (
    <Sheet title="Adicionar" onClose={onClose} footer={<Button variant="line" className="flex-1" onClick={onClose}>Cancelar</Button>}>
      <div className="space-y-3">
        {opts.map(o => (
          <button
            key={o.title}
            onClick={() => {
              onClose();
              o.open();
            }}
            className={`flex w-full items-center gap-4 rounded-2xl border border-line p-4 text-left hover:border-primary/40 ${o.bg}`}
          >
            <span className={`grid h-12 w-12 place-items-center rounded-full ${o.ic}`}>
              <Icon n={o.n} />
            </span>
            <span>
              <span className="block text-[1.0625rem] font-semibold">{o.title}</span>
              <span className="block text-sm text-muted">{o.d}</span>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
