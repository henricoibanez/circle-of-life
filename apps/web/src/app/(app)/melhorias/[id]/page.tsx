'use client';

import { FEEDBACK_KIND_LABEL, FEEDBACK_LIMITS, GEMS, type FeedbackDto } from '@circle/shared';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AiConsentNotice } from '@/components/ai-consent';
import { Gems } from '@/components/coin';
import { ConfirmSheet } from '@/components/confirm';
import { CopySheet, StatusTag } from '@/components/feedback';
import { Header } from '@/components/header';
import { Icon } from '@/components/icon';
import { Avatar, Card, inputCls, Seg } from '@/components/primitives';
import { Sheet, useSheets } from '@/components/sheet';
import { useToast } from '@/components/toasts';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { copyText, useFeedback, useFeedbackActions, usePrd } from '@/lib/feedback';
import { useMe } from '@/lib/me';

const when = (d: string) => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/** Um pedido de melhoria ou problema: a conversa com a IA e, para os admins, a avaliação. */
export default function FeedbackPage() {
  const { id } = useParams<{ id: string }>();
  const { data: f, error } = useFeedback(id);
  const { data: me } = useMe();
  return (
    <>
      <Header title={f ? FEEDBACK_KIND_LABEL[f.kind] : 'Pedido'} sub={f?.title} fallback="/melhorias" />
      <div className="space-y-4 px-4 pb-8">
        {error && <p className="py-12 text-center text-muted">Esse pedido não existe mais.</p>}
        {f && (
          <>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <StatusTag status={f.status} />
              {f.sentAt && <span>Enviado em {when(f.sentAt)}</span>}
              {f.supports > 0 && <span>· {f.supports === 1 ? '1 pessoa apoia' : `${f.supports} pessoas apoiam`}</span>}
            </div>
            {f.status === 'recusado' && f.reason && (
              <Card className="border-red-500/30 bg-red-500/5 p-3.5 text-sm">
                <span className="font-semibold">Motivo: </span>
                {f.reason}
              </Card>
            )}
            {f.status === 'publicado' && f.mine && (
              <Card className="border-primary/30 bg-primary/5 p-3.5 text-sm">
                Seu pedido está no app. Obrigado por ajudar! Você ganhou <Gems n={GEMS.melhoria} />.
              </Card>
            )}
            {me?.role === 'admin' && <AdminPanel f={f} />}
            {f.status === 'conversando' && f.mine && f.similar.length > 0 && <Similar f={f} />}
            {f.files.length > 0 && (
              <div className="flex gap-2">
                {f.files.map(x => (
                  <a key={x.id} href={x.url} target="_blank" rel="noreferrer" className="h-20 w-20 overflow-hidden rounded-xl border border-line">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={x.url} alt="Print anexado" className="h-full w-full object-cover" />
                  </a>
                ))}
              </div>
            )}
            <Chat f={f} />
          </>
        )}
      </div>
    </>
  );
}

/** A conversa e, no rascunho, a resposta e o envio. */
function Chat({ f }: { f: FeedbackDto }) {
  const actions = useFeedbackActions();
  const toast = useToast();
  const router = useRouter();
  const { openSheet } = useSheets();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const draft = f.status === 'conversando' && f.mine;
  const { data: me } = useMe();
  // Sem o "Concordo" da IA, o rascunho fica parado: dá para ler e descartar, não para responder nem enviar.
  const locked = Boolean(me?.features.aiConsent.melhorias && !me.aiConsentAt);

  useEffect(() => {
    if (draft) end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [f.messages.length, draft]);

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      await fn();
      if (ok) toast(ok);
      return true;
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Algo deu errado. Tente de novo.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {draft && (
        <Seg
          items={[
            { id: 'melhoria' as const, label: 'Melhoria', icon: 'sparkles' as const },
            { id: 'problema' as const, label: 'Problema', icon: 'info' as const },
          ]}
          value={f.kind}
          onChange={k => run(() => actions.setKind(f.id, k))}
        />
      )}
      <div className="space-y-2.5">
        {f.messages.map(m => (
          <div key={m.id} className={`flex ${m.role === 'pessoa' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[0.9375rem] leading-relaxed ${
                m.role === 'pessoa' ? 'rounded-br-md bg-primary text-onprimary' : 'rounded-bl-md border border-line bg-surface'
              }`}
            >
              {m.role === 'ia' && (
                <span className="mb-0.5 flex items-center gap-1 text-[0.6875rem] font-semibold text-accent">
                  <Icon n="sparkles" className="h-3 w-3" />
                  Assistente
                </span>
              )}
              {m.text}
            </div>
          </div>
        ))}
        {busy && draft && <p className="text-xs text-muted">O assistente está escrevendo…</p>}
        <div ref={end} />
      </div>

      {draft && (
        <div className="space-y-2">
          {locked && <AiConsentNotice what="Melhorias e problemas" />}
          <textarea
            rows={3}
            className={inputCls}
            maxLength={FEEDBACK_LIMITS.message}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={f.ready ? 'Quer acrescentar algo? (opcional)' : 'Sua resposta'}
          />
          <div className="flex gap-2">
            <Button
              variant="line"
              className="flex-1"
              disabled={busy || locked || !text.trim()}
              onClick={async () => {
                if (await run(() => actions.reply(f.id, text.trim()))) setText('');
              }}
            >
              Responder
            </Button>
            <Button
              variant={f.ready ? 'primary' : 'soft'}
              className="flex-1"
              disabled={busy || locked}
              onClick={() => run(() => actions.send(f.id), 'Pedido enviado aos administradores.')}
            >
              {f.ready ? 'Enviar pedido' : 'Enviar agora'}
            </Button>
          </div>
          <button
            type="button"
            className="mx-auto block text-xs font-semibold text-muted underline"
            onClick={() =>
              openSheet(close => (
                <ConfirmSheet
                  title="Descartar este rascunho?"
                  confirm="Descartar"
                  danger
                  onClose={close}
                  onConfirm={() => run(() => actions.remove(f.id).then(() => router.replace('/melhorias')))}
                >
                  A conversa e os prints deste pedido serão apagados.
                </ConfirmSheet>
              ))
            }
          >
            Descartar rascunho
          </button>
        </div>
      )}
    </div>
  );
}

/** "Apoiar em vez de repetir": pedidos parecidos de outras pessoas (só título e resumo curto). */
function Similar({ f }: { f: FeedbackDto }) {
  const actions = useFeedbackActions();
  const toast = useToast();
  const router = useRouter();
  return (
    <Card className="space-y-3 border-accent/30 bg-accent/5 p-3.5">
      <p className="text-sm font-semibold">Alguém já pediu algo parecido</p>
      <p className="text-xs text-muted">Se for o mesmo, apoie o pedido em vez de mandar outro: os administradores veem quantas pessoas querem isso, e você é avisado quando ele for para o app.</p>
      {f.similar.map(s => (
        <div key={s.id} className="rounded-xl border border-line bg-surface p-3">
          <p className="font-medium">{s.title}</p>
          {s.summary && <p className="mt-0.5 line-clamp-2 text-xs text-muted">{s.summary}</p>}
          <div className="mt-2 flex items-center gap-2">
            <span className="flex-1 text-xs text-muted">
              {FEEDBACK_KIND_LABEL[s.kind]} · {s.supports === 1 ? '1 apoio' : `${s.supports} apoios`}
            </span>
            <Button
              variant="asoft"
              className="px-3 py-1.5 text-[0.8125rem]"
              disabled={s.supported}
              onClick={async () => {
                try {
                  await actions.support(s.id, f.id);
                  toast('Você apoiou o pedido. Seu rascunho foi descartado.');
                  router.replace('/melhorias');
                } catch (e) {
                  toast(e instanceof ApiError ? e.message : 'Não foi possível apoiar.');
                }
              }}
            >
              {s.supported ? 'Você já apoia' : 'Apoiar este pedido'}
            </Button>
          </div>
        </div>
      ))}
    </Card>
  );
}

/** Só admins: quem mandou, contexto, resumo e os botões de avaliação. */
function AdminPanel({ f }: { f: FeedbackDto }) {
  const actions = useFeedbackActions();
  const toast = useToast();
  const { openSheet } = useSheets();
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast(ok);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Algo deu errado.');
    } finally {
      setBusy(false);
    }
  };
  const ctx = f.context;
  const prd = usePrd(f.id, f.status !== 'conversando');
  return (
    <Card className="space-y-3 p-3.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Administração</p>
      {f.author && (
        <div className="flex items-center gap-2.5">
          <Avatar name={f.author.name} photo={f.author.photoUrl} size="w-8 h-8 text-xs" />
          <span className="text-sm">
            <span className="font-medium">{f.author.name}</span> <span className="text-muted">@{f.author.handle}</span>
          </span>
        </div>
      )}
      {ctx && (
        <p className="text-xs leading-relaxed text-muted">
          Tela {ctx.screen ?? '?'} · {ctx.device ?? '?'} · {ctx.browser ?? '?'} · versão {ctx.version ?? '?'} · {ctx.at ?? '?'}
        </p>
      )}
      {f.status !== 'conversando' && (
        <div className="space-y-2 rounded-xl bg-sunk p-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="flex-1 font-semibold">PRD do pedido</span>
            <Button
              variant="asoft"
              className="px-3 py-1.5 text-[0.8125rem]"
              disabled={!prd.data}
              onClick={() => {
                // O texto já está carregado: copia no próprio toque (exigência do navegador).
                if (!prd.data) return;
                void copyText(prd.data.text).then(ok =>
                  ok ? toast('PRD copiado. Cole na conversa com o Claude Code.') : openSheet(close => <CopySheet text={prd.data!.text} onClose={close} />),
                );
              }}
            >
              <Icon n="clip" className="h-4 w-4" />
              Copiar PRD
            </Button>
          </div>
          {f.summary ? (
            <p className="max-h-80 overflow-y-auto whitespace-pre-line leading-relaxed">{f.summary}</p>
          ) : (
            <p className="text-muted">A IA não montou o PRD deste pedido. Ao copiar, vai a conversa original.</p>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {(f.status === 'enviado' || f.status === 'recusado') && (
          <Button className="px-3 py-1.5 text-[0.8125rem]" disabled={busy} onClick={() => run(() => actions.approve(f.id), 'Pedido aprovado.')}>
            Aprovar
          </Button>
        )}
        {(f.status === 'enviado' || f.status === 'aprovado') && (
          <Button variant="line" className="px-3 py-1.5 text-[0.8125rem]" disabled={busy} onClick={() => openSheet(close => <RejectSheet id={f.id} onClose={close} />)}>
            Recusar
          </Button>
        )}
        {f.status === 'aprovado' && (
          <Button variant="line" className="px-3 py-1.5 text-[0.8125rem]" disabled={busy} onClick={() => run(() => actions.develop(f.id), 'Marcado como em desenvolvimento.')}>
            Em desenvolvimento
          </Button>
        )}
        {(f.status === 'aprovado' || f.status === 'desenvolvimento') && (
          <Button
            variant="accent"
            className="px-3 py-1.5 text-[0.8125rem]"
            disabled={busy}
            onClick={() =>
              openSheet(close => (
                <ConfirmSheet title="Marcar como publicado?" confirm="Marcar como publicado" onClose={close} onConfirm={() => run(() => actions.publish(f.id), 'Pedido publicado.')}>
                  Use quando a melhoria já estiver no app publicado. Quem mandou ganha {GEMS.melhoria.toLocaleString('pt-BR')} círculos e quem apoiou é avisado.
                </ConfirmSheet>
              ))
            }
          >
            Marcar como publicado
          </Button>
        )}
      </div>
    </Card>
  );
}

function RejectSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const actions = useFeedbackActions();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Sheet
      title="Recusar pedido"
      onClose={onClose}
      footer={
        <>
          <Button variant="line" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            className="flex-1"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await actions.reject(id, reason.trim());
                toast('Pedido recusado.');
                onClose();
              } catch (e) {
                toast(e instanceof ApiError ? e.message : 'Algo deu errado.');
                setBusy(false);
              }
            }}
          >
            Recusar
          </Button>
        </>
      }
    >
      <p className="mb-3 text-sm text-muted">O motivo aparece para a pessoa (opcional). Ex.: &quot;Já existe em Mais → Relatórios&quot;.</p>
      <textarea rows={3} className={inputCls} maxLength={FEEDBACK_LIMITS.reason} value={reason} onChange={e => setReason(e.target.value)} placeholder="Motivo" />
    </Sheet>
  );
}
