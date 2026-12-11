'use client';

import { AREAS, type AreaId, FREE_POST_PRICE, MAX_POST_IMAGES, MAX_POST_VIDEOS, MEDIA_RULES, type MediaDto, type PostDraft, type PostDto, type VideoClip, type Visibility } from '@circle/shared';
import { useEffect, useRef, useState } from 'react';
import { Gems } from '@/components/coin';
import { ConfirmSheet } from '@/components/confirm';
import { Icon } from '@/components/icon';
import { Avatar, Field, ImageHint, inputCls } from '@/components/primitives';
import { Sheet, useSheets } from '@/components/sheet';
import { useToast } from '@/components/toasts';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { useFeedActions } from '@/lib/feed';
import { useMe } from '@/lib/me';
import { useGroups } from '@/lib/social';
import { acceptFor, checkFile, closestFormat, POST_FORMATS, uploadBlob, uploadFile, videoDuration } from '@/lib/upload';
import { ImageCropper } from '@/components/image-cropper';
import { ClipPicker, ClipVideo, UploadBar } from '@/components/media';
import { VisibilitySeg } from '@/components/feed/visibility-seg';

/** Trecho máximo de vídeo no post (segundos). */
const POST_VIDEO_MAX = MEDIA_RULES.post.video!.maxSeconds!;

/**
 * Criar post (como no protótipo), com visibilidade. Pode vir preenchido ao compartilhar uma conclusão.
 * Até 3 áreas e quantos grupos quiser; os membros dos grupos veem além do que a visibilidade libera.
 * Com `post`, edita um post seu.
 */
export function PostForm({ draft, groupId, post, onClose }: { draft?: PostDraft; groupId?: string; post?: PostDto; onClose: () => void }) {
  const { data: me } = useMe();
  const { data: groups } = useGroups();
  const actions = useFeedActions();
  const toast = useToast();
  const { openSheet } = useSheets();
  // Post que não vem de uma conquista custa círculos (decisão do dono de 10/12/2026; a API confere).
  const paid = !post && !draft?.refId;
  const [f, setF] = useState({
    title: post?.title ?? draft?.title ?? '',
    text: post?.text ?? draft?.text ?? '',
    areas: post ? post.areas : draft?.area ? [draft.area] : ([] as AreaId[]),
    groups: post ? post.groups.map(g => g.id) : groupId ? [groupId] : ([] as string[]),
    tags: post?.tags.join(', ') ?? '',
    visibility: (post?.visibility ?? me?.preferences.defaultPostVisibility ?? 'amigos') as Visibility,
  });
  const [media, setMedia] = useState<MediaDto[]>(post?.media ?? []);
  // Vídeo novo: prévia local, andamento do envio e trecho escolhido (o vídeo que já estava no post mantém o trecho dele).
  const [video, setVideo] = useState<{ src: string; duration: number; id: string | null; pct: number } | null>(null);
  const [clip, setClip] = useState<VideoClip>({ start: 0, end: 0 });
  const videos = media.filter(m => m.kind === 'video').length + (video && !video.id ? 1 : 0);

  /** Vídeo escolhido: confere tipo, tamanho e duração, mostra a prévia com o trecho e já começa a enviar. */
  const addVideo = async (file: File) => {
    if (videos >= MAX_POST_VIDEOS) return toast(`Cada post pode ter até ${MAX_POST_VIDEOS} vídeo.`);
    let duration: number;
    try {
      checkFile(file, 'post');
      duration = await videoDuration(file);
    } catch (e) {
      return toast(e instanceof Error ? e.message : 'Não foi possível abrir esse vídeo.');
    }
    const src = URL.createObjectURL(file);
    setVideo({ src, duration, id: null, pct: 0 });
    setClip({ start: 0, end: Math.min(POST_VIDEO_MAX, duration) });
    try {
      const up = await uploadFile(file, 'post', pct => setVideo(v => (v?.src === src ? { ...v, pct } : v)));
      setVideo(v => (v?.src === src ? { ...v, id: up.id, pct: 1 } : v));
      setMedia(x => [...x, { id: up.id, url: src, kind: 'video', clip: null }]);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Não foi possível enviar o vídeo.');
      setVideo(v => (v?.src === src ? null : v));
    }
  };
  // Trecho só vai junto quando há um vídeo novo (o que já estava no post mantém o dele).
  const clipBody = video?.id && media.some(m => m.id === video.id) ? { clipStart: clip.start, clipEnd: clip.end } : {};
  const [uploading, setUploading] = useState(0);
  const [busy, setBusy] = useState(false);
  // Fotos escolhidas que a pessoa ainda não confirmou ("Usar esta foto"). Só são enviadas ao confirmar.
  const [pending, setPending] = useState<{ key: number; file: File; preview: string }[]>([]);
  const nextKey = useRef(0);
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  const locked = pending.length > 0;
  // Libera as prévias da memória ao fechar o formulário.
  useEffect(() => () => pendingRef.current.forEach(p => URL.revokeObjectURL(p.preview)), []);

  /** Tira uma foto ainda não confirmada (ou todas, sem `key`). */
  const dropPending = (key?: number) => {
    pending.filter(p => key === undefined || p.key === key).forEach(p => URL.revokeObjectURL(p.preview));
    setPending(x => (key === undefined ? [] : x.filter(p => p.key !== key)));
  };

  // Formato das fotos do post (como no Instagram, um só para todas). Depois da 1ª foto, fica fixo.
  const [fmt, setFmt] = useState(POST_FORMATS[0]!.id);
  const hasImages = media.some(m => m.kind === 'image');
  const format = POST_FORMATS.find(x => x.id === fmt)!.format;
  // Editando um post com fotos: descobre o formato delas pela primeira foto.
  const firstImage = post?.media.find(m => m.kind === 'image')?.url;
  useEffect(() => {
    if (!firstImage) return;
    const im = new Image();
    im.onload = () => setFmt(closestFormat(im.naturalWidth, im.naturalHeight, POST_FORMATS.map(x => ({ ...x.format, id: x.id }))).id);
    im.src = firstImage;
  }, [firstImage]);

  /** "Usar esta foto": envia a foto enquadrada e passa para a próxima (ou libera o formulário). */
  const confirmPending = async (blob: Blob) => {
    const first = pending[0];
    if (!first) return;
    const name = first.file.name.replace(/\.[^.]+$/, '') + '.jpg';
    dropPending(first.key);
    setUploading(n => n + 1);
    try {
      const up = await uploadBlob(blob, 'post', name);
      setMedia(x => [...x, { id: up.id, url: up.url, kind: 'image', clip: null }]);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Não foi possível enviar essa imagem');
    } finally {
      setUploading(n => n - 1);
    }
  };

  /** Enquanto houver foto sem confirmar, o resto do formulário fica bloqueado e apagado. */
  const lock = (cls: string) =>
    locked ? { inert: true, 'aria-disabled': true, className: `${cls} pointer-events-none select-none opacity-40 transition` } : { className: `${cls} transition` };

  /** Post pago: confirma o gasto antes (e avisa se faltar saldo). */
  const askPublish = () => {
    if (!paid) return void publish();
    if ((me?.xp.gems ?? 0) < FREE_POST_PRICE)
      return toast(`Um post sem vínculo custa ${FREE_POST_PRICE} círculos e você ainda não tem o suficiente. Compartilhar uma conquista é sempre grátis.`);
    openSheet(close => (
      <ConfirmSheet
        title="Publicar post sem vínculo?"
        confirm={<>Publicar por <Gems n={FREE_POST_PRICE} bare /></>}
        onConfirm={() => publish()}
        onClose={close}
      >
        <p className="text-[0.9375rem] leading-relaxed text-ink/85">
          Este post vai custar <Gems n={FREE_POST_PRICE} />. Você tem <Gems n={me?.xp.gems ?? 0} />.
        </p>
      </ConfirmSheet>
    ));
  };

  const publish = async () => {
    setBusy(true);
    try {
      if (post) {
        await actions.update(post.id, {
          title: f.title.trim(),
          text: f.text.trim(),
          areas: f.areas,
          groupIds: f.groups,
          tags: f.tags.split(/[\s,#]+/).filter(Boolean),
          mediaIds: media.map(m => m.id),
          ...clipBody,
          visibility: f.visibility,
        });
        toast('Post atualizado');
        onClose();
        return;
      }
      const r = await actions.create({
        title: f.title.trim(),
        text: f.text.trim(),
        areas: f.areas,
        groupIds: f.groups,
        visibility: f.visibility,
        tags: f.tags.split(/[\s,#]+/).filter(Boolean),
        mediaIds: media.map(m => m.id),
        ...clipBody,
        refType: draft?.refType,
        refId: draft?.refId,
      });
      toast(r.xp.gained > 0 ? `Publicado no feed, +${r.xp.gained} XP` : 'Publicado no feed');
      onClose();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : post ? 'Não foi possível salvar.' : 'Não foi possível publicar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      title={post ? 'Editar post' : 'Criar post'}
      onClose={onClose}
      footer={
        <>
          <Button variant="line" className="flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button className="flex-1" disabled={busy || locked || uploading > 0 || Boolean(video && !video.id) || (!f.text.trim() && !f.title.trim())} onClick={askPublish}>
            {post ? 'Salvar' : paid ? <>Publicar · <Gems n={FREE_POST_PRICE} bare /></> : 'Publicar'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar name={me?.name} photo={me?.photoUrl} />
          <p className="font-semibold">{me?.name}</p>
        </div>
        {paid && (
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-3 text-[0.8125rem] leading-snug text-ink/85">
            <p className="font-semibold text-ink">
              Post sem vínculo: <Gems n={FREE_POST_PRICE} />
            </p>
            <p className="mt-1">
              O feed é o lugar das suas conquistas. Compartilhar uma tarefa pronta, um épico, uma iniciativa, uma sprint ou um sonho realizado é
              grátis. Guarde o post sem vínculo para uma dica ou algo que valha a pena dividir.
            </p>
          </div>
        )}
        <div {...lock('space-y-4')}>
        <Field label="Conquista (opcional)">
          <input className={inputCls} maxLength={120} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="Ex.: Sprint 12 concluída" />
        </Field>
        <textarea
          autoFocus={!draft}
          rows={4}
          maxLength={3000}
          className={inputCls}
          value={f.text}
          onChange={e => setF({ ...f, text: e.target.value })}
          placeholder="O que aconteceu na sua sprint?"
        />
        </div>
        {locked && (
          <div className="rounded-2xl border border-primary/40 bg-primary/5 p-3">
            <ImageCropper
              key={pending[0]!.key}
              file={pending[0]!.file}
              format={format}
              top={
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="flex flex-1 gap-1.5">
                      {POST_FORMATS.map(x => (
                        <button
                          key={x.id}
                          type="button"
                          disabled={hasImages && x.id !== fmt}
                          onClick={() => setFmt(x.id)}
                          className={`rounded-full border px-3 py-1 text-xs font-semibold transition disabled:opacity-40 ${x.id === fmt ? 'border-primary bg-primary text-onprimary' : 'border-line bg-surface text-ink/80'}`}
                        >
                          {x.label}
                        </button>
                      ))}
                    </div>
                    {pending.length > 1 && <span className="shrink-0 text-xs text-muted">{pending.length} fotos na fila</span>}
                  </div>
                  {hasImages && <p className="text-xs text-muted">Todas as fotos do post seguem o mesmo formato.</p>}
                </div>
              }
              cancelLabel="Tirar esta foto"
              confirmLabel={pending.length > 1 ? 'Usar e ir para a próxima' : 'Usar esta foto'}
              onCancel={() => dropPending(pending[0]!.key)}
              onDone={confirmPending}
            />
            {pending.length > 1 && (
              <button type="button" onClick={() => dropPending()} className="mx-auto mt-2 block text-xs font-semibold text-muted underline">
                Cancelar todas as fotos
              </button>
            )}
          </div>
        )}
        <div {...lock('space-y-4')}>
        <div className="grid grid-cols-4 gap-2">
          {media.map(m => (
            <div key={m.id} className="relative overflow-hidden rounded-xl">
              {m.kind === 'video' ? (
                <>
                  <ClipVideo src={m.url} clip={m.clip ?? (m.id === video?.id ? clip : null)} muted className="aspect-square w-full bg-black object-cover" />
                  <span className="pointer-events-none absolute bottom-1 left-1 grid h-6 w-6 place-items-center rounded-full bg-black/50 text-white">
                    <Icon n="play" className="h-3 w-3" fill="currentColor" />
                  </span>
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" className="aspect-square w-full object-cover" />
              )}
              <button
                aria-label={m.kind === 'video' ? 'Remover vídeo' : 'Remover imagem'}
                onClick={() => {
                  setMedia(x => x.filter(y => y.id !== m.id));
                  if (m.id === video?.id) setVideo(null);
                }}
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/50 text-white"
              >
                <Icon n="x" className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {Array.from({ length: uploading }, (_, i) => (
            <div key={`up${i}`} className="grid aspect-square animate-pulse place-items-center rounded-xl bg-sunk text-xs text-muted">
              Enviando…
            </div>
          ))}
          {media.length + uploading + pending.length < MAX_POST_IMAGES && (
            <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-muted hover:text-primary">
              <Icon n="camera" />
              <span className="sr-only">Adicionar fotos ou vídeo</span>
              <input
                type="file"
                accept={acceptFor('post')}
                multiple
                className="sr-only"
                onChange={e => {
                  const all = [...(e.target.files ?? [])].slice(0, MAX_POST_IMAGES - media.length - uploading - pending.length);
                  e.target.value = '';
                  // Vídeo vai direto (com a escolha do trecho); fotos passam pela confirmação.
                  const isVideo = (file: File) => file.type.startsWith('video/') || /.(mp4|mov|m4v|webm)$/i.test(file.name);
                  all.filter(isVideo).forEach(file => void addVideo(file));
                  const files = all.filter(file => !isVideo(file));
                  // Primeiro mostra a prévia; o envio só acontece em "Usar esta foto".
                  setPending(x => [...x, ...files.map(file => ({ key: nextKey.current++, file, preview: URL.createObjectURL(file) }))]);
                }}
              />
            </label>
          )}
        </div>
        {video && (
          <div className="space-y-2 rounded-2xl border border-line p-3">
            <ClipPicker src={video.src} duration={video.duration} max={POST_VIDEO_MAX} value={clip} onChange={setClip} frameClassName="aspect-video w-full" />
            {!video.id && <UploadBar pct={video.pct} />}
          </div>
        )}
        <ImageHint purpose="post" />
        <p className="-mt-2 text-xs text-muted">
          Vídeo: {MAX_POST_VIDEOS} por post, até {MEDIA_RULES.post.video!.maxMb} MB; aparecem até {POST_VIDEO_MAX} segundos.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <MultiSelect
            label="Áreas"
            empty="Nenhuma"
            plural="áreas"
            allowAll
            options={AREAS.map(a => ({ id: a.id, label: a.name, icon: a.icon, color: a.color }))}
            value={f.areas}
            onChange={areas => setF({ ...f, areas: areas as AreaId[] })}
          />
          <MultiSelect
            label="Grupos"
            empty="Nenhum"
            plural="grupos"
            align="right"
            options={(groups?.mine ?? []).map(g => ({ id: g.id, label: g.name, icon: g.icon }))}
            value={f.groups}
            onChange={groups => setF({ ...f, groups })}
          />
        </div>
        <Field label="Hashtags">
          <input className={inputCls} value={f.tags} onChange={e => setF({ ...f, tags: e.target.value })} placeholder="sprint, evolução" />
        </Field>
        <div>
          <p className="mb-1.5 text-sm font-semibold">Quem pode ver</p>
          <VisibilitySeg value={f.visibility} onChange={visibility => setF(prev => ({ ...prev, visibility }))} />
          <p className="mt-1.5 text-xs text-muted">
            {f.visibility === 'publico' ? 'Todas as pessoas do app.' : f.visibility === 'amigos' ? 'Só os seus amigos.' : 'Só você.'}
            {f.groups.length > 0 && (f.visibility === 'publico' ? ' O post também aparece nos grupos escolhidos.' : ' E os membros dos grupos escolhidos.')}
          </p>
        </div>
        </div>
      </div>
    </Sheet>
  );
}

type Option = { id: string; label: string; icon: string; color?: string };

/** Caixa de seleção que aceita várias opções: abre uma lista com marcações. */
function MultiSelect({
  label,
  empty,
  plural,
  max,
  allowAll,
  align = 'left',
  options,
  value,
  onChange,
}: {
  label: string;
  empty: string;
  plural: string;
  max?: number;
  /** Mostra "Marcar todas / Limpar" no topo da lista. */
  allowAll?: boolean;
  align?: 'left' | 'right';
  options: Option[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  const chosen = options.filter(o => value.includes(o.id));
  const full = max !== undefined && value.length >= max;

  return (
    <div ref={box} className="relative">
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <button
        type="button"
        aria-expanded={open}
        disabled={options.length === 0}
        onClick={() => setOpen(o => !o)}
        className={`${inputCls} flex items-center gap-2 text-left disabled:opacity-50`}
      >
        {chosen.length > 0 && (
          <span className="flex shrink-0 gap-0.5">
            {chosen.map(o => (
              <Icon key={o.id} n={o.icon} className="h-4 w-4" style={{ color: o.color }} />
            ))}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate">{chosen.length === 0 ? empty : chosen.length === 1 ? chosen[0]!.label : `${chosen.length} ${plural}`}</span>
        <Icon n="chevR" className={`h-4 w-4 shrink-0 text-muted transition ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>
      {open && (
        <div
          className={`absolute top-full z-20 mt-1 max-h-72 w-[15rem] max-w-[calc(100vw-2rem)] overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lg ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {allowAll && (
            <div className="flex justify-end px-1.5 pb-1 pt-0.5">
              {value.length >= options.length ? (
                <button type="button" onClick={() => onChange([])} className="text-xs font-semibold text-muted">
                  Limpar
                </button>
              ) : (
                <button type="button" onClick={() => onChange(options.map(o => o.id))} className="text-xs font-semibold text-primary">
                  Marcar todas
                </button>
              )}
            </div>
          )}
          {options.map(o => {
            const on = value.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                role="menuitemcheckbox"
                aria-checked={on}
                disabled={!on && full}
                onClick={() => onChange(on ? value.filter(x => x !== o.id) : [...value, o.id])}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-sunk disabled:opacity-40"
              >
                <span
                  className={`grid h-4.5 w-4.5 shrink-0 place-items-center rounded border ${on ? 'border-primary bg-primary text-onprimary' : 'border-line'}`}
                >
                  {on && <Icon n="check" className="h-3 w-3" sw={3} />}
                </span>
                <Icon n={o.icon} className="h-4 w-4 shrink-0" style={{ color: o.color }} />
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
              </button>
            );
          })}
          {full && <p className="px-2.5 pb-1.5 pt-1 text-xs text-muted">Até {max} por post. Desmarque uma para trocar.</p>}
        </div>
      )}
    </div>
  );
}

/** Abre o "Criar post" (vazio ou com um rascunho). */
export function usePostForm() {
  const { openSheet } = useSheets();
  return (draft?: PostDraft, groupId?: string) => openSheet(close => <PostForm draft={draft} groupId={groupId} onClose={close} />);
}

/**
 * "Quer compartilhar?" — perguntado sempre que uma tarefa é concluída.
 * Compartilhar abre o "Criar post" já preenchido; nada vai para o feed sem a pessoa publicar.
 */
export function SharePrompt({ draft, xp, onClose }: { draft: PostDraft; xp?: number; onClose: () => void }) {
  const { openSheet } = useSheets();
  return (
    <Sheet title="" onClose={onClose}>
      <div className="pb-2 text-center">
        <div className="burst mx-auto grid h-20 w-20 place-items-center rounded-full bg-primary/10 text-primary">
          <Icon n="checkSq" className="h-10 w-10" sw={1.6} />
        </div>
        <h2 className="mt-4 text-xl font-bold">Tarefa concluída!</h2>
        <p className="mt-1 text-muted">“{draft.title}”</p>
        {(xp ?? 0) > 0 && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 font-bold text-amber-600">
            <Icon n="star" className="h-4 w-4" fill="currentColor" />+{xp} XP
          </p>
        )}
        <p className="mt-4 font-semibold">Quer compartilhar?</p>
        <div className="mt-4 flex gap-2">
          <Button variant="line" className="flex-1" onClick={onClose}>
            Agora não
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              onClose();
              openSheet(close => <PostForm draft={draft} onClose={close} />);
            }}
          >
            <Icon n="share" className="h-4 w-4" />
            Compartilhar
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted">Compartilhar é opcional. Só aparece no feed se você quiser.</p>
      </div>
    </Sheet>
  );
}
