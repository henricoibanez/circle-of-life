'use client';

import { FEEDBACK_LIMITS, GEMS, type FeedbackKind } from '@circle/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AiConsentNotice } from '@/components/ai-consent';
import { Gems } from '@/components/coin';
import { FeedbackRow } from '@/components/feedback';
import { Header } from '@/components/header';
import { Icon } from '@/components/icon';
import { Card, Field, ImageHint, inputCls, Seg } from '@/components/primitives';
import { useToast } from '@/components/toasts';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { feedbackContext, useFeedbackActions, useMyFeedback } from '@/lib/feedback';
import { useMe } from '@/lib/me';
import { uploadImage } from '@/lib/upload';

/**
 * Melhorias e problemas (decisão do dono de 02/12/2026): a pessoa conta uma ideia ou um problema,
 * a IA conversa com ela para entender e os admins avaliam. Aberto para todos, inclusive na Jornada.
 */
export default function MelhoriasPage() {
  const { data: me } = useMe();
  // Fase de teste: só admins (MELHORIAS_PARA=admins). Quem não pode, vê um aviso.
  if (me && !me.features.melhorias)
    return (
      <>
        <Header title="Melhorias e problemas" />
        <p className="px-6 py-12 text-center text-muted">Essa área ainda está em teste e vai abrir para todos em breve.</p>
      </>
    );
  return <Melhorias />;
}

function Melhorias() {
  const { data } = useMyFeedback();
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  // Com o agente de IA externo, sem o "Concordo" não dá para abrir pedido (decisão do dono de 08/12/2026).
  const locked = Boolean(me?.features.aiConsent.melhorias && !me.aiConsentAt);
  return (
    <>
      <Header title="Melhorias e problemas" sub="Ajude a melhorar o Circle of Life" />
      <div className="space-y-5 px-4 pb-8">
        {locked && <AiConsentNotice what="Melhorias e problemas" />}
        {open && !locked ? (
          <NewRequest onCancel={() => setOpen(false)} />
        ) : (
          <Card className="space-y-3 p-4">
            <p className="text-sm leading-relaxed text-ink/80">
              Teve uma ideia ou achou algo que não funciona? Conte aqui. Uma IA conversa com você para entender bem o pedido, e os administradores avaliam. Se ele for
              para o app, você ganha <Gems n={GEMS.melhoria} />.
            </p>
            <Button className="w-full" disabled={locked} onClick={() => setOpen(true)}>
              <Icon n="plus" className="h-4 w-4" />
              Novo pedido
            </Button>
          </Card>
        )}

        <section className="space-y-2">
          <h2 className="text-[1.0625rem] font-semibold">Meus pedidos</h2>
          {data && !data.mine.length && <p className="text-sm text-muted">Você ainda não mandou nenhum pedido.</p>}
          {!!data?.mine.length && (
            <Card className="divide-y divide-line overflow-hidden">
              {data.mine.map(f => (
                <FeedbackRow key={f.id} f={f} href={`/melhorias/${f.id}`} />
              ))}
            </Card>
          )}
        </section>

        {!!data?.supported.length && (
          <section className="space-y-2">
            <h2 className="text-[1.0625rem] font-semibold">Pedidos que você apoia</h2>
            <Card className="divide-y divide-line overflow-hidden">
              {data.supported.map(f => (
                <FeedbackRow key={f.id} f={f} />
              ))}
            </Card>
            <p className="text-xs text-muted">Você recebe um aviso quando eles forem para o app.</p>
          </section>
        )}
      </div>
    </>
  );
}

/** Formulário do pedido novo: tipo, título, descrição e até 3 prints. */
function NewRequest({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const actions = useFeedbackActions();
  const [kind, setKind] = useState<FeedbackKind>('melhoria');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [files, setFiles] = useState<{ id: string; url: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    setBusy(true);
    try {
      const f = await actions.create({ kind, title: title.trim(), text: text.trim(), fileIds: files.map(x => x.id), context: feedbackContext() });
      router.push(`/melhorias/${f.id}`);
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Não foi possível começar o pedido.');
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-4 p-4">
      <Seg
        items={[
          { id: 'melhoria' as const, label: 'Melhoria', icon: 'sparkles' as const },
          { id: 'problema' as const, label: 'Problema', icon: 'info' as const },
        ]}
        value={kind}
        onChange={setKind}
      />
      <Field label="Título">
        <input
          className={inputCls}
          maxLength={FEEDBACK_LIMITS.title}
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder={kind === 'problema' ? 'Ex.: O quadro não salva a ordem dos cartões' : 'Ex.: Lembrete para a revisão da semana'}
        />
      </Field>
      <Field label={kind === 'problema' ? 'O que aconteceu?' : 'Qual é a ideia?'}>
        <textarea
          rows={4}
          className={inputCls}
          maxLength={FEEDBACK_LIMITS.message}
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder={kind === 'problema' ? 'Conte o que você fez e o que deu errado.' : 'Conte como seria e por que ajudaria você.'}
        />
      </Field>

      <div className="space-y-2">
        <span className="block text-sm font-semibold">Prints (opcional)</span>
        <div className="flex gap-2">
          {files.map(f => (
            <div key={f.id} className="relative h-20 w-20 overflow-hidden rounded-xl border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt="" className="h-full w-full object-cover" />
              <button
                aria-label="Tirar este print"
                onClick={() => setFiles(x => x.filter(y => y.id !== f.id))}
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/50 text-white"
              >
                <Icon n="x" className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {files.length < FEEDBACK_LIMITS.files && (
            <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-muted hover:text-primary">
              {uploading ? <span className="text-xs">Enviando…</span> : <Icon n="camera" />}
              <span className="sr-only">Anexar print</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploading}
                onChange={async e => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setUploading(true);
                  try {
                    // Print vai inteiro (sem a tela de ajuste), só reduzido.
                    const up = await uploadImage(file, 'feedback', 1600);
                    setFiles(x => [...x, { id: up.id, url: up.url }]);
                  } catch (err) {
                    toast(err instanceof Error ? err.message : 'Não foi possível enviar o print.');
                  } finally {
                    setUploading(false);
                  }
                }}
              />
            </label>
          )}
        </div>
        <ImageHint purpose="feedback" />
        <p className="text-xs text-muted">
          Só você e os administradores veem os prints. Se o print mostrar post, nome ou foto de outra pessoa, corte ou cubra essa parte antes de
          enviar. O app também guarda sozinho a tela em que você estava, o aparelho e o navegador.
        </p>
      </div>

      {/* Aviso de privacidade (LGPD, item C5 da varredura; decisão do dono de 08/12/2026). */}
      <p className="flex items-start gap-2 rounded-xl bg-sunk p-3 text-xs text-ink/80">
        <Icon n="lock" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Ao continuar, uma inteligência artificial do Agents for Life (Eduzz) faz algumas perguntas sobre o seu pedido. O que você escrever aqui e nas
          respostas vai para ela, sem o seu nome nem os seus prints.
        </span>
      </p>

      <div className="flex gap-2">
        <Button variant="line" className="flex-1" onClick={onCancel}>
          Cancelar
        </Button>
        <Button className="flex-1" disabled={busy || uploading || title.trim().length < 3 || text.trim().length < 5} onClick={start}>
          {busy ? 'Começando…' : 'Continuar'}
        </Button>
      </div>
    </Card>
  );
}
