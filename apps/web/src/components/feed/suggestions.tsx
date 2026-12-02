'use client';

import { AREA, type GroupSuggestionDto, type PersonSuggestionDto } from '@circle/shared';
import Link from 'next/link';
import { useState } from 'react';
import { Icon } from '@/components/icon';
import { Avatar } from '@/components/primitives';
import { GroupCover } from '@/components/social/group-sheets';
import { useMiniProfile } from '@/components/social/mini-profile';
import { useToast } from '@/components/toasts';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { useSocialActions } from '@/lib/social';

/**
 * Faixas de sugestões no meio do Feed (decisão do dono de 01/12/2026), como no Instagram:
 * o "X" tira a sugestão só da faixa; numa próxima vez ela pode aparecer de novo.
 */
function useHidden() {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  return { hidden, hide: (id: string) => setHidden(s => new Set(s).add(id)) };
}

const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n.toLocaleString('pt-BR')} ${many}`);

function DismissBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button aria-label={label} onClick={onClick} className="absolute right-1.5 top-1.5 z-10 grid h-7 w-7 place-items-center rounded-full bg-bg/80 text-muted hover:text-ink">
      <Icon n="x" className="h-3.5 w-3.5" />
    </button>
  );
}

function Strip({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="flex items-baseline">
        <h2 className="flex-1 text-[1rem] font-semibold">{title}</h2>
        <Link href={href} className="text-sm font-semibold text-primary">
          Ver tudo
        </Link>
      </div>
      <div className="no-bar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">{children}</div>
    </section>
  );
}

function why(p: PersonSuggestionDto) {
  if (p.mutualFriends) return plural(p.mutualFriends, 'amigo em comum', 'amigos em comum');
  if (p.sharedGroups > 1) return `${p.sharedGroups} grupos em comum`;
  return p.groupName ? `Também está em ${p.groupName}` : '';
}

export function PeopleSuggestions({ people }: { people: PersonSuggestionDto[] }) {
  const { hidden, hide } = useHidden();
  const [sent, setSent] = useState<Set<string>>(new Set());
  const actions = useSocialActions();
  const toast = useToast();
  const openProfile = useMiniProfile();
  const list = people.filter(p => !hidden.has(p.id));
  if (!list.length) return null;

  const add = async (p: PersonSuggestionDto) => {
    try {
      const r = await actions.request(`@${p.handle}`);
      setSent(s => new Set(s).add(p.id));
      toast(r.status === 'amigos' ? `Agora você e ${p.name} são amigos` : 'Pedido de amizade enviado');
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Não foi possível enviar o pedido.');
    }
  };

  return (
    <Strip title="Pessoas que você talvez conheça" href="/grupos?aba=amigos">
      {list.map(p => (
        <div key={p.id} className="relative flex w-36 shrink-0 flex-col items-center rounded-2xl border border-line/80 bg-surface p-3 text-center shadow-soft">
          <DismissBtn label={`Dispensar sugestão de ${p.name}`} onClick={() => hide(p.id)} />
          <button onClick={() => openProfile(p.id)} className="flex min-w-0 flex-col items-center">
            <Avatar name={p.name} photo={p.photoUrl} size="w-16 h-16 text-lg" />
            <span className="mt-2 w-full truncate text-[0.875rem] font-semibold">{p.name}</span>
            <span className="w-full truncate text-[0.6875rem] text-muted">@{p.handle}</span>
          </button>
          <span className="mt-1 line-clamp-2 min-h-[2lh] text-[0.6875rem] leading-snug text-ink/75">{why(p)}</span>
          {sent.has(p.id) ? (
            <Button variant="line" className="mt-2 w-full px-2 py-1.5 text-[0.8125rem]" disabled>
              Pedido enviado
            </Button>
          ) : (
            <Button className="mt-2 w-full px-2 py-1.5 text-[0.8125rem]" onClick={() => add(p)}>
              Adicionar
            </Button>
          )}
        </div>
      ))}
    </Strip>
  );
}

function groupWhy(g: GroupSuggestionDto) {
  if (g.friendsIn) return g.friendsIn === 1 ? '1 amigo seu está aqui' : `${g.friendsIn} amigos seus estão aqui`;
  if (g.areaMatch) return `Para a sua área ${AREA[g.area].name}`;
  if (g.recentPosts) return plural(g.recentPosts, 'post no último mês', 'posts no último mês');
  return plural(g.members, 'membro', 'membros');
}

export function GroupSuggestions({ groups }: { groups: GroupSuggestionDto[] }) {
  const { hidden, hide } = useHidden();
  const [joined, setJoined] = useState<Set<string>>(new Set());
  const actions = useSocialActions();
  const toast = useToast();
  const list = groups.filter(g => !hidden.has(g.id));
  if (!list.length) return null;

  const join = async (g: GroupSuggestionDto) => {
    try {
      await actions.join(g.id);
      setJoined(s => new Set(s).add(g.id));
      toast(`Você entrou em ${g.name}`);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Não foi possível entrar.');
    }
  };

  return (
    <Strip title="Grupos para você" href="/grupos">
      {list.map(g => (
        <div key={g.id} className="relative flex w-40 shrink-0 flex-col overflow-hidden rounded-2xl border border-line/80 bg-surface shadow-soft">
          <DismissBtn label={`Dispensar sugestão do grupo ${g.name}`} onClick={() => hide(g.id)} />
          <Link href={`/grupos/${g.id}`} className="block flex-1">
            <GroupCover g={g} className="h-20 w-full" />
            <span className="block p-3 pb-0">
              <span className="block truncate text-[0.875rem] font-semibold leading-tight">{g.name}</span>
              <span className="mt-0.5 inline-flex items-center gap-1 text-[0.6875rem]" style={{ color: AREA[g.area].color }}>
                <Icon n={AREA[g.area].icon} className="h-3.5 w-3.5" />
                {AREA[g.area].name}
              </span>
              <span className="mt-1 block line-clamp-2 text-[0.6875rem] leading-snug text-ink/75">{groupWhy(g)}</span>
            </span>
          </Link>
          <div className="p-3 pt-2">
            {joined.has(g.id) ? (
              <Button variant="line" className="w-full px-2 py-1.5 text-[0.8125rem]" disabled>
                Você entrou
              </Button>
            ) : (
              <Button variant="soft" className="w-full px-2 py-1.5 text-[0.8125rem]" onClick={() => join(g)}>
                Entrar
              </Button>
            )}
          </div>
        </div>
      ))}
    </Strip>
  );
}
