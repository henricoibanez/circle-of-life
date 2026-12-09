'use client';

import { AREA, type TrilhaDto } from '@circle/shared';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { ConfirmSheet } from '@/components/confirm';
import { PostCard } from '@/components/feed/post-card';
import { usePostForm } from '@/components/feed/post-form';
import { Header } from '@/components/header';
import { Icon } from '@/components/icon';
import { Avatar, Card, Empty, IconBtn, inputCls, Seg, Tag } from '@/components/primitives';
import { useSheets } from '@/components/sheet';
import { ForumSection, TopicSheet } from '@/components/social/forum';
import { useMiniProfile } from '@/components/social/mini-profile';
import { AddTrilhaSheet, GroupCover, GroupForm, InviteSheet, RejectSheet } from '@/components/social/group-sheets';
import { useToast } from '@/components/toasts';
import { Cover, PublishSheet, statusTag, TrilhaSheet } from '@/components/trilhas/trilha-sheets';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { mix } from '@/lib/color';
import { useFeed } from '@/lib/feed';
import { useMe } from '@/lib/me';
import { useGroup, useSocialActions } from '@/lib/social';
import { since } from '@/lib/time';

/** Página de um grupo: trilhas do grupo (e sugestões), fórum, posts e membros com os gestores. */
export default function GrupoPage() {
  return (
    <Suspense>
      <Grupo />
    </Suspense>
  );
}

function Grupo() {
  const { id } = useParams<{ id: string }>();
  const topico = useSearchParams().get('topico');
  const openedTopic = useRef(false);
  const [memberQuery, setMemberQuery] = useState('');
  const params = useSearchParams();
  // "?aba=membros" (aviso de pedido no sino) abre direto nas solicitações.
  const fromRequest = params.get('aba') === 'membros';
  const [memberTab, setMemberTab] = useState<'ativos' | 'solicitacoes'>(fromRequest ? 'solicitacoes' : 'ativos');
  const scrolled = useRef(false);
  const router = useRouter();
  const { data: g, error } = useGroup(id);
  const { data: me } = useMe();
  const actions = useSocialActions();
  const toast = useToast();
  const { openSheet, openActions } = useSheets();
  const openProfile = useMiniProfile();
  const newPost = usePostForm();
  const posts = useFeed({ group: id });

  // Aviso do sino ("?topico=..."): abre o tópico assim que a página do grupo carregar.
  useEffect(() => {
    if (!topico || !g?.member || openedTopic.current) return;
    openedTopic.current = true;
    openSheet(close => <TopicSheet groupId={id} topicId={topico} onClose={close} />);
  }, [topico, g?.member, id, openSheet]);

  // Aviso do sino ("?trilha=..."): abre a trilha do grupo (nova, sugerida, aprovada ou recusada).
  const trilhaParam = params.get('trilha');
  const openedTrilha = useRef(false);
  useEffect(() => {
    if (!trilhaParam || !g || openedTrilha.current) return;
    openedTrilha.current = true;
    openSheet(close => <TrilhaSheet id={trilhaParam} onClose={close} />);
  }, [trilhaParam, g, openSheet]);

  useEffect(() => {
    if (!fromRequest || !g || scrolled.current) return;
    scrolled.current = true;
    document.getElementById('membros')?.scrollIntoView({ behavior: 'smooth' });
  }, [fromRequest, g]);

  if (error) {
    return (
      <>
        <Header title="Grupo" fallback="/grupos" />
        <div className="px-4">
          <Empty action={<Button onClick={() => router.push('/grupos')}>Ver grupos</Button>}>Esse grupo não existe mais.</Empty>
        </div>
      </>
    );
  }
  if (!g) return <Header title="Grupo" fallback="/grupos" />;

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      toast(ok);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Algo deu errado. Tente de novo.');
    }
  };
  const color = AREA[g.area].color;
  const openTrilha = (tid: string) => openSheet(close => <TrilhaSheet id={tid} onClose={close} />);

  const menu = () =>
    openActions(g.name, [
      g.admin && { icon: 'edit', label: 'Editar grupo', run: () => openSheet(close => <GroupForm group={g} onClose={close} />) },
      g.admin && { icon: 'plus', label: 'Nova trilha do grupo', run: () => openSheet(close => <PublishSheet groupId={g.id} onClose={close} />) },
      g.admin && { icon: 'bag', label: 'Trazer trilha da loja', run: () => openSheet(close => <AddTrilhaSheet group={g} onClose={close} />) },
      g.member && {
        icon: 'x',
        label: 'Sair do grupo',
        run: () =>
          openSheet(close => (
            <ConfirmSheet title={`Sair de ${g.name}?`} confirm="Sair" onConfirm={() => run(() => actions.leave(g.id), `Você saiu de ${g.name}`)} onClose={close}>
              {g.memberList.some(m => m.creator && m.id === me?.id) && g.members > 1
                ? 'Você é o dono do grupo. O membro mais antigo passa a ser o novo dono.'
                : g.admin && g.memberList.filter(m => m.role === 'admin').length === 1 && g.members > 1
                  ? 'Você é o único gestor. O membro mais antigo passa a ser gestor do grupo.'
                  : 'Você pode entrar de novo quando quiser.'}
            </ConfirmSheet>
          )),
      },
      // Só o dono exclui o grupo (decisão do dono de 08/12/2026).
      g.owner && {
        icon: 'trash',
        label: 'Excluir grupo',
        danger: true,
        run: () =>
          openSheet(close => (
            <ConfirmSheet
              title={`Excluir ${g.name}?`}
              confirm="Excluir"
              danger
              onConfirm={async () => {
                await run(() => actions.remove(g.id), 'Grupo excluído');
                router.replace('/grupos');
              }}
              onClose={close}
            >
              O grupo e as trilhas dele somem para todos os membros. Quem já importou continua com os épicos no backlog.
            </ConfirmSheet>
          )),
      },
    ]);

  return (
    <>
      <Header title={g.name} fallback="/grupos" right={g.member ? <IconBtn n="more" label="Opções do grupo" box onClick={menu} /> : undefined} />
      <div className="space-y-4 px-4 pb-8">
        <div className="overflow-hidden rounded-3xl text-white shadow-soft" style={{ background: `linear-gradient(120deg, ${mix(color, '#000', 0.78)}, ${mix(color, '#000', 0.55)})` }}>
          <GroupCover g={g} className="h-36 w-full" />
          <div className="p-4">
            <p className="flex flex-wrap items-center gap-2 text-[1.3125rem] font-semibold">
              {g.name}
              {g.admin && <span className="rounded-md border border-white/20 bg-white/15 px-1.5 py-0.5 text-[0.625rem] font-semibold">Gestor</span>}
            </p>
            {g.description && <p className="mt-1 text-[0.875rem] text-white/85">{g.description}</p>}
            <p className="mt-3 flex items-center gap-3 text-[0.75rem] text-white/85">
              <span className="inline-flex items-center gap-1">
                <Icon n="users" className="h-4 w-4" />
                {g.members === 1 ? '1 membro' : `${g.members} membros`}
              </span>
              <span className="inline-flex items-center gap-1">
                <Icon n={AREA[g.area].icon} className="h-4 w-4" />
                {AREA[g.area].name}
              </span>
              <span className="inline-flex items-center gap-1">
                <Icon n={g.private ? 'lock' : 'globe'} className="h-4 w-4" />
                {g.private ? 'Privado' : 'Público'}
              </span>
            </p>
            {!g.member && g.pending === 'convite' && (
              <div className="mt-4 rounded-2xl bg-white/15 p-3">
                <p className="text-sm font-semibold">Você foi convidado para este grupo</p>
                <div className="mt-2 flex gap-2">
                  <Button variant="line" className="flex-1 border-white/30 bg-transparent text-white hover:bg-white/10" onClick={() => run(() => actions.cancelRequest(g.id), 'Convite recusado')}>
                    Recusar
                  </Button>
                  <Button className="flex-1 bg-white text-ink hover:bg-white/90" onClick={() => run(() => actions.join(g.id), `Você entrou em ${g.name}`)}>
                    Aceitar
                  </Button>
                </div>
              </div>
            )}
            {!g.member && g.pending === 'pedido' && (
              <div className="mt-4 rounded-2xl bg-white/15 p-3">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Icon n="mail" className="h-4 w-4" />
                  Pedido enviado. Agora é só esperar um gestor aprovar.
                </p>
                <Button variant="line" className="mt-2 w-full border-white/30 bg-transparent text-white hover:bg-white/10" onClick={() => run(() => actions.cancelRequest(g.id), 'Pedido cancelado')}>
                  Cancelar pedido
                </Button>
              </div>
            )}
            {!g.member && !g.pending && (
              <Button
                variant="accent"
                className="mt-4 w-full"
                onClick={() => run(() => actions.join(g.id), g.private ? 'Pedido enviado aos gestores' : `Você entrou em ${g.name}`)}
              >
                <Icon n={g.private ? 'lock' : 'userPlus'} className="h-4 w-4" />
                {g.private ? 'Pedir para entrar' : 'Entrar no grupo'}
              </Button>
            )}
          </div>
        </div>

        <section>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h2 className="flex-1 text-[1.0625rem] font-semibold">Trilhas do grupo</h2>
            {g.admin && (
              <Button variant="line" className="rounded-full px-3 py-1.5 text-[0.75rem]" onClick={() => openSheet(close => <AddTrilhaSheet group={g} onClose={close} />)}>
                <Icon n="bag" className="h-4 w-4" />
                Da loja
              </Button>
            )}
            {g.member && (
              <Button variant="aline" className="rounded-full px-3 py-1.5 text-[0.75rem]" onClick={() => openSheet(close => <PublishSheet groupId={g.id} onClose={close} />)}>
                <Icon n="plus" className="h-4 w-4" />
                {g.admin ? 'Nova trilha' : 'Sugerir trilha'}
              </Button>
            )}
          </div>
          {g.trilhaList.length ? (
            <TrilhaList list={g.trilhaList} open={openTrilha} />
          ) : (
            <p className="text-sm text-muted">
              {!g.member
                ? 'Entre no grupo para ver as trilhas.'
                : g.admin
                  ? 'Crie uma trilha a partir de um épico seu ou traga uma da loja. Só os membros veem.'
                  : 'O grupo ainda não tem trilhas. Você pode sugerir uma a partir de um épico seu.'}
            </p>
          )}
          {g.suggestions.length > 0 && (
            <div className="mt-3 space-y-2 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-amber-700">
                <Icon n="alert" className="h-4 w-4" />
                {g.admin
                  ? g.suggestions.length === 1
                    ? '1 sugestão aguardando um gestor'
                    : `${g.suggestions.length} sugestões aguardando um gestor`
                  : 'Suas sugestões'}
              </p>
              <TrilhaList list={g.suggestions} open={openTrilha} />
            </div>
          )}
        </section>

        {g.member && <ForumSection groupId={g.id} />}

        {g.member && (
          <section className="space-y-3">
            <div className="flex items-center">
              <h2 className="flex-1 text-[1.0625rem] font-semibold">Posts do grupo</h2>
              <Button variant="aline" className="rounded-full px-3 py-1.5 text-[0.75rem]" onClick={() => newPost(undefined, g.id)}>
                <Icon n="plus" className="h-4 w-4" />
                Criar post
              </Button>
            </div>
            {posts.data?.pages.flatMap(p => p.posts).map(p => <PostCard key={p.id} p={p} />)}
            {posts.hasNextPage && (
              <Button variant="line" className="w-full" disabled={posts.isFetchingNextPage} onClick={() => posts.fetchNextPage()}>
                Ver mais posts
              </Button>
            )}
            {posts.data && !posts.data.pages[0]?.posts.length && <p className="text-sm text-muted">Ninguém postou no grupo ainda.</p>}
          </section>
        )}

        <section id="membros" className="scroll-mt-20">
          <div className="flex items-center gap-2">
            <h2 className="flex-1 text-[1.0625rem] font-semibold">Membros</h2>
            {g.admin && (
              <Button variant="aline" className="rounded-full px-3 py-1.5 text-[0.75rem]" onClick={() => openSheet(close => <InviteSheet group={g} onClose={close} />)}>
                <Icon n="userPlus" className="h-4 w-4" />
                Convidar
              </Button>
            )}
          </div>
          {!g.member && g.private ? (
            <p className="mt-1 text-sm text-muted">Só os membros veem quem está no grupo.</p>
          ) : (
            <>
          {g.admin && (
            <div className="mt-2">
              <Seg
                items={[
                  { id: 'ativos', label: `Ativos (${g.memberList.length})` },
                  { id: 'solicitacoes', label: g.requests.length ? `Solicitações (${g.requests.length})` : 'Solicitações' },
                ]}
                value={memberTab}
                onChange={setMemberTab}
              />
            </div>
          )}
          {g.admin && memberTab === 'solicitacoes' ? (
            <div className="mt-3 space-y-4">
              <Card className="divide-y divide-line">
                {g.requests.length === 0 && (
                  <p className="p-3.5 text-sm text-muted">{g.private ? 'Nenhum pedido aguardando.' : 'Grupo público: qualquer pessoa entra direto, sem pedido.'}</p>
                )}
                {g.requests.map(p => (
                  <div key={p.id} className="flex items-center gap-3 p-3.5">
                    <button onClick={() => openProfile(p.id)} aria-label={`Ver perfil de ${p.name}`} className="shrink-0">
                      <Avatar name={p.name} photo={p.photoUrl} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{p.name}</p>
                      <p className="truncate text-xs text-muted">
                        @{p.handle} • pediu {since(p.createdAt)}
                      </p>
                    </div>
                    <Button variant="line" className="px-3 py-1.5" onClick={() => openSheet(close => <RejectSheet group={g} person={p} onClose={close} />)}>
                      Recusar
                    </Button>
                    <Button className="px-3 py-1.5" onClick={() => run(() => actions.approve(g.id, p.id), `${p.name} entrou no grupo`)}>
                      Aprovar
                    </Button>
                  </div>
                ))}
              </Card>
              {g.invites.length > 0 && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Convites enviados</h3>
                  <Card className="divide-y divide-line">
                    {g.invites.map(p => (
                      <div key={p.id} className="flex items-center gap-3 p-3.5">
                        <Avatar name={p.name} photo={p.photoUrl} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{p.name}</p>
                          <p className="truncate text-xs text-muted">
                            @{p.handle} • convidado {since(p.createdAt)}
                          </p>
                        </div>
                        <Button variant="line" className="px-3 py-1.5" onClick={() => run(() => actions.cancelInvite(g.id, p.id), 'Convite cancelado')}>
                          Cancelar
                        </Button>
                      </div>
                    ))}
                  </Card>
                </div>
              )}
            </div>
          ) : (
            <>
          <p className="mb-2 mt-1 text-xs text-muted">Gestores aprovam as trilhas sugeridas e cuidam das trilhas do grupo.{g.canManageGestores ? ' Toque em ⋯ para escolher os gestores.' : ''}</p>
          {g.memberList.length > 5 && (
            <div className="relative mb-2">
              <Icon n="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={memberQuery}
                onChange={e => setMemberQuery(e.target.value)}
                placeholder="Buscar membro por nome ou @"
                className={`${inputCls} pl-9`}
              />
            </div>
          )}
          {(() => {
            const q = memberQuery.trim().toLowerCase();
            const filtered = q ? g.memberList.filter(m => m.name.toLowerCase().includes(q) || m.handle.toLowerCase().includes(q)) : g.memberList;
            return (
          <Card className="divide-y divide-line">
            {filtered.length === 0 && <p className="p-3.5 text-sm text-muted">Ninguém encontrado para “{memberQuery.trim()}”.</p>}
            {filtered.map(m => (
              <div key={m.id} className="flex items-center gap-3 p-3.5">
                <button onClick={() => openProfile(m.id)} aria-label={`Ver perfil de ${m.name}`} className="shrink-0">
                  <Avatar name={m.name} photo={m.photoUrl} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {m.name}
                    {m.id === me?.id && <span className="font-normal text-muted"> (você)</span>}
                  </p>
                  <p className="truncate text-xs text-muted">@{m.handle}</p>
                </div>
                {m.role === 'admin' && <Tag c="rgb(var(--a))">{m.creator ? 'Dono • Gestor' : 'Gestor'}</Tag>}
                {g.admin && !m.creator && m.id !== me?.id && (g.canManageGestores || m.role !== 'admin') && (
                  <IconBtn
                    n="more"
                    label={`Opções de ${m.name}`}
                    onClick={() =>
                      openActions(m.name, [
                        g.canManageGestores &&
                          (m.role === 'admin'
                            ? { icon: 'x', label: 'Tirar de gestor', run: () => run(() => actions.setRole(g.id, m.id, 'member'), `${m.name} não é mais gestor`) }
                            : { icon: 'verified', label: 'Tornar gestor', run: () => run(() => actions.setRole(g.id, m.id, 'admin'), `${m.name} agora é gestor`) }),
                        m.role !== 'admin' && {
                          icon: 'x',
                          label: 'Remover do grupo',
                          run: () => run(() => actions.removeMember(g.id, m.id), `${m.name} saiu do grupo (pode voltar)`),
                        },
                        m.role !== 'admin' && {
                          icon: 'lock',
                          label: 'Banir do grupo',
                          danger: true,
                          run: () =>
                            openSheet(close => (
                              <ConfirmSheet
                                title={`Banir ${m.name}?`}
                                confirm="Banir"
                                danger
                                onConfirm={() => run(() => actions.banMember(g.id, m.id), `${m.name} foi banido do grupo`)}
                                onClose={close}
                              >
                                A pessoa sai do grupo e não consegue entrar de novo até um gestor desbanir.
                              </ConfirmSheet>
                            )),
                        },
                      ])
                    }
                  />
                )}
              </div>
            ))}
          </Card>
            );
          })()}
          {g.admin && g.bans.length > 0 && (
            <div className="mt-4">
              <h3 className="mb-2 text-sm font-semibold">Banidos</h3>
              <Card className="divide-y divide-line">
                {g.bans.map(b => (
                  <div key={b.id} className="flex items-center gap-3 p-3.5">
                    <Avatar name={b.name} photo={b.photoUrl} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{b.name}</p>
                      <p className="truncate text-xs text-muted">@{b.handle}</p>
                    </div>
                    <Button variant="line" onClick={() => run(() => actions.unban(g.id, b.id), `${b.name} pode entrar de novo`)}>
                      Desbanir
                    </Button>
                  </div>
                ))}
              </Card>
            </div>
          )}
            </>
          )}
            </>
          )}
        </section>
      </div>
    </>
  );
}

/** Lista de trilhas do grupo (ou de sugestões), com o selo do status. */
function TrilhaList({ list, open }: { list: TrilhaDto[]; open: (id: string) => void }) {
  return (
    <Card className="divide-y divide-line">
      {list.map(t => {
        const st = statusTag(t);
        return (
          <button key={t.id} className="flex w-full items-center gap-3 p-3 text-left" onClick={() => open(t.id)}>
            <Cover t={t} className="h-14 w-20 shrink-0 overflow-hidden rounded-lg" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{t.title}</span>
              <span className="block text-xs text-muted">
                {AREA[t.area].name} • {t.tasksCount === 1 ? '1 tarefa' : `${t.tasksCount} tarefas`}
                {t.author && ` • por ${t.author.name}`}
              </span>
              {(st || t.acquired) && (
                <span className="mt-1 flex gap-1">
                  {st && <Tag c={st[1]}>{st[0]}</Tag>}
                  {t.acquired && <Tag c="#16a34a">Importada</Tag>}
                </span>
              )}
            </span>
            <Icon n="chevR" className="h-4 w-4 text-muted" />
          </button>
        );
      })}
    </Card>
  );
}
