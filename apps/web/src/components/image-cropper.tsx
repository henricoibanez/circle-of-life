'use client';

import { type PointerEvent as ReactPointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Sheet, useSheets } from '@/components/sheet';
import { Button } from '@/components/ui/button';
import { CROP, type CropFormat, uploadBlob } from '@/lib/upload';

const MAX_ZOOM = 4;
/** Ao soltar os dedos perto de um ângulo reto (graus), a foto encaixa nele. */
const SNAP = 4;

type Pt = { x: number; y: number };

/**
 * Tela de ajuste de imagem, igual para o app inteiro (decisão do dono de 01/12/2026), só no
 * toque, como no Instagram (decisão do dono de 10/12/2026): arrastar com um dedo; pinçar com
 * dois para dar zoom e girar os dois dedos para virar a foto (perto de um ângulo reto, encaixa).
 * No computador: roda do mouse dá zoom e Shift + roda gira. Tudo dentro do formato daquele lugar (`format`). Com `round`, a moldura é redonda
 * (foto de perfil). Ao confirmar, recorta exatamente o que ficou visível e entrega um JPEG.
 * A foto sempre cobre a moldura inteira: nunca sobra borda vazia.
 */
export function ImageCropper({
  file,
  format,
  round,
  top,
  cancelLabel = 'Trocar foto',
  confirmLabel = 'Usar esta foto',
  onCancel,
  onDone,
}: {
  file: File;
  format: CropFormat;
  round?: boolean;
  /** Algo acima da moldura (ex.: escolha do formato do post). */
  top?: ReactNode;
  cancelLabel?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onDone: (blob: Blob) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [frame, setFrame] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  /** Centro da foto em relação ao centro da moldura (px na tela). */
  const [offset, setOffset] = useState<Pt>({ x: 0, y: 0 });
  /** Giro da foto, em graus (livre, pelos dois dedos). */
  const [rot, setRot] = useState(0);
  const [busy, setBusy] = useState(false);

  const pointers = useRef<Map<number, Pt>>(new Map());
  /** Começo do gesto: ponto (meio dos dedos), deslocamento, distância e ângulo entre os dedos, escala e giro. */
  const gesture = useRef<{ p: Pt; o: Pt; dist: number; ang: number; scale: number; rot: number } | null>(null);

  // Sempre a versão mais nova de onCancel, sem recarregar a foto quando a tela se redesenha.
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    // Depois de desmontar (ou na 2ª montagem do modo de desenvolvimento), ignora esta carga:
    // o endereço já foi liberado e o "erro" fecharia a tela de ajuste sozinha.
    let alive = true;
    im.onload = () => {
      if (!alive) return;
      setImg(im);
      setZoom(1);
      setRot(0);
      setOffset({ x: 0, y: 0 });
    };
    im.onerror = () => alive && onCancelRef.current();
    im.src = url;
    return () => {
      alive = false;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const measure = () => setFrame({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [img]);

  const angle = (rot * Math.PI) / 180;
  const iw = img?.naturalWidth ?? 1;
  const ih = img?.naturalHeight ?? 1;
  const ready = Boolean(img && frame.w);

  /**
   * Escalas da foto para um ângulo: `cover` faz a foto cobrir a moldura inteira; `fit` faz
   * a foto inteira caber nela (decisão do dono de 01/12/2026: a foto abre inteira e a sobra
   * é preenchida com ela mesma desfocada). O zoom vai de `fit` até MAX_ZOOM × `cover`.
   */
  const scalesAt = (a: number) => {
    const c = Math.abs(Math.cos(a));
    const s = Math.abs(Math.sin(a));
    // Caixa da moldura vista "de dentro" da foto girada (para cobrir) e caixa da foto girada (para caber).
    const nw = frame.w * c + frame.h * s;
    const nh = frame.w * s + frame.h * c;
    const cover = Math.max(nw / iw, nh / ih);
    const fit = Math.min(frame.w / (iw * c + ih * s), frame.h / (iw * s + ih * c));
    return { cover, fit: Math.min(fit, cover), nw, nh };
  };
  const { cover: base, fit } = ready ? scalesAt(angle) : { cover: 1, fit: 1 };
  /** Zoom mínimo (foto inteira), relativo ao `cover`. */
  const minZoom = fit / base;

  /**
   * Limita o deslocamento: com a foto maior que a moldura, ela não deixa borda; com a foto
   * menor (inteira, com fundo desfocado), ela não sai da moldura.
   */
  const clamp = (o: Pt, z = zoom, a = angle): Pt => {
    const { cover, nw, nh } = scalesAt(a);
    const sc = cover * z;
    const sx = Math.abs(iw * sc - nw) / 2;
    const sy = Math.abs(ih * sc - nh) / 2;
    // Passa o deslocamento para as coordenadas da foto (girada), limita e volta.
    const dx = o.x * Math.cos(a) + o.y * Math.sin(a);
    const dy = -o.x * Math.sin(a) + o.y * Math.cos(a);
    const cx = Math.min(sx, Math.max(-sx, dx));
    const cy = Math.min(sy, Math.max(-sy, dy));
    return { x: cx * Math.cos(a) - cy * Math.sin(a), y: cx * Math.sin(a) + cy * Math.cos(a) };
  };

  // Moldura mudou de tamanho (ou trocou o formato): mantém o zoom no intervalo e a foto no lugar.
  useEffect(() => {
    if (!ready) return;
    const z = Math.min(MAX_ZOOM, Math.max(minZoom, zoom));
    setZoom(z);
    setOffset(o => clamp(o, z));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame.w, frame.h]);

  // Ao abrir (ou trocar de foto), começa com a foto inteira, centralizada.
  // Vem depois do efeito acima de propósito: na 1ª medida da moldura, este é o que vale.
  const started = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!ready || started.current === img) return;
    started.current = img;
    setZoom(minZoom);
    setOffset({ x: 0, y: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, img]);

  /** Muda o zoom mantendo fixo o ponto da foto que está sob `p` (relativo ao centro da moldura). */
  const zoomTo = (next: number, p: Pt = { x: 0, y: 0 }) => {
    const z = Math.min(MAX_ZOOM, Math.max(minZoom, next));
    const k = z / zoom;
    setOffset(o => clamp({ x: p.x - (p.x - o.x) * k, y: p.y - (p.y - o.y) * k }, z));
    setZoom(z);
  };

  /**
   * Leva a foto a um giro (graus) e a um tamanho na tela (`scale`), com o deslocamento `o`.
   * O tamanho fica entre a foto inteira e MAX_ZOOM; a foto não sai da moldura.
   */
  const place = (deg: number, scale: number, o: Pt) => {
    const a = (deg * Math.PI) / 180;
    const s = scalesAt(a);
    const z = Math.min(MAX_ZOOM, Math.max(s.fit / s.cover, scale / s.cover));
    setRot(deg);
    setZoom(z);
    setOffset(clamp(o, z, a));
  };

  /** Encaixa no ângulo reto mais perto (ao soltar os dedos), mantendo o tamanho. */
  const snap = () => {
    const near = Math.round(rot / 90) * 90;
    if (rot !== near && Math.abs(rot - near) <= SNAP) place(near, base * zoom, offset);
  };

  /** Ponto do ponteiro relativo ao centro da moldura. */
  const rel = (e: { clientX: number; clientY: number }): Pt => {
    const r = frameRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  };

  const startGesture = () => {
    const pts = [...pointers.current.values()];
    const scale = base * zoom;
    if (pts.length === 1) gesture.current = { p: pts[0]!, o: offset, dist: 0, ang: 0, scale, rot };
    else if (pts.length >= 2) {
      const [a, b] = pts as [Pt, Pt];
      gesture.current = {
        p: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        o: offset,
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        ang: Math.atan2(b.y - a.y, b.x - a.x),
        scale,
        rot,
      };
    } else gesture.current = null;
  };

  const onDown = (e: ReactPointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, rel(e));
    startGesture();
  };

  const onMove = (e: ReactPointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, rel(e));
    const g = gesture.current;
    if (!g) return;
    const pts = [...pointers.current.values()];
    if (pts.length === 1) {
      const p = pts[0]!;
      setOffset(clamp({ x: g.o.x + p.x - g.p.x, y: g.o.y + p.y - g.p.y }));
    } else if (pts.length >= 2 && g.dist > 0) {
      // Pinçar: zoom; girar os dedos: gira a foto em volta do meio deles (que também arrasta).
      const [a, b] = pts as [Pt, Pt];
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const k = Math.hypot(a.x - b.x, a.y - b.y) / g.dist;
      const d = Math.atan2(b.y - a.y, b.x - a.x) - g.ang;
      const vx = (g.o.x - g.p.x) * k;
      const vy = (g.o.y - g.p.y) * k;
      place(g.rot + (d * 180) / Math.PI, g.scale * k, { x: m.x + vx * Math.cos(d) - vy * Math.sin(d), y: m.y + vx * Math.sin(d) + vy * Math.cos(d) });
    }
  };

  const onUp = (e: ReactPointerEvent) => {
    const hadTwo = pointers.current.size >= 2;
    pointers.current.delete(e.pointerId);
    if (hadTwo && pointers.current.size < 2) snap();
    startGesture(); // recomeça com os dedos que sobraram (evita "pulo" ao soltar um)
  };

  const scale = base * zoom;

  const confirm = () => {
    if (!img || !frame.w) return;
    setBusy(true);
    // Não amplia além da resolução da foto (evita ficar borrado).
    const res = Math.min(1, frame.w / (format.w * scale) || 1);
    const outW = Math.max(1, Math.round(format.w * res));
    const outH = Math.max(1, Math.round(format.h * res));
    const k = outW / frame.w;
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Fundo: a própria foto desfocada (aparece onde a foto não cobre a moldura).
    // O desfoque é feito reduzindo muito e ampliando de volta, que funciona em todo navegador.
    const tiny = document.createElement('canvas');
    tiny.width = 24;
    tiny.height = Math.max(1, Math.round((24 * outH) / outW));
    const bg = Math.max(tiny.width / iw, tiny.height / ih);
    tiny.getContext('2d')!.drawImage(img, (tiny.width - iw * bg) / 2, (tiny.height - ih * bg) / 2, iw * bg, ih * bg);
    ctx.drawImage(tiny, 0, 0, outW, outH);
    ctx.translate(outW / 2 + offset.x * k, outH / 2 + offset.y * k);
    ctx.rotate(angle);
    const dw = iw * scale * k;
    const dh = ih * scale * k;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    canvas.toBlob(
      b => {
        setBusy(false);
        if (b) onDone(b);
      },
      'image/jpeg',
      0.85,
    );
  };

  const ratio = format.w / format.h;

  return (
    <div className="space-y-3">
      {top}
      <div
        ref={frameRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={e => {
          // Computador: roda do mouse dá zoom; com Shift, gira.
          if (e.shiftKey) place(rot + ((e.deltaY || e.deltaX) < 0 ? -2 : 2), base * zoom, offset);
          else zoomTo(zoom * (e.deltaY < 0 ? 1.1 : 0.9), rel(e));
        }}
        className={`relative mx-auto w-full touch-none select-none overflow-hidden bg-black ${round ? 'rounded-xl' : 'rounded-2xl'}`}
        // Molduras altas (story) não passam de ~55% da altura da tela.
        style={{ aspectRatio: `${format.w} / ${format.h}`, maxWidth: `min(100%, ${(55 * ratio).toFixed(2)}vh)` }}
      >
        {/* Fundo: a própria foto desfocada, onde a foto inteira não cobre a moldura. */}
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.src} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-xl" />
        )}
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img.src}
            alt=""
            draggable={false}
            className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
            style={{
              width: iw * scale,
              height: ih * scale,
              transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rot}deg)`,
            }}
          />
        )}
        {/* Grade de terços, para ajudar a enquadrar e endireitar. */}
        {img && (
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
          </div>
        )}
        {/* Foto de perfil: escurece fora do círculo, que é como ela aparece no app. */}
        {round && img && <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_100vmax_rgba(0,0,0,0.55)] ring-2 ring-white/80" />}
        {!img && <span className="absolute inset-0 grid place-items-center text-sm text-white/70">Abrindo…</span>}
      </div>

      <div className="flex justify-center">
        <Button
          variant="ghost"
          className="px-3 py-1 text-[0.8125rem]"
          disabled={Math.abs(zoom - minZoom) < 1e-6 && rot === 0 && offset.x === 0 && offset.y === 0}
          onClick={() => {
            // Volta ao começo: foto inteira, sem giro, centralizada.
            const s = scalesAt(0);
            setRot(0);
            setZoom(s.fit / s.cover);
            setOffset({ x: 0, y: 0 });
          }}
        >
          Desfazer ajustes
        </Button>
      </div>
      <p className="text-center text-xs text-muted">Arraste para enquadrar. Com dois dedos, afaste para dar zoom e gire para virar a foto.</p>

      <div className="flex gap-2">
        <Button variant="line" className="flex-1" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button className="flex-1" disabled={!img || busy} onClick={confirm}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}

/**
 * Ajusta e envia: abre a tela de ajuste e, se a pessoa confirmar, manda a imagem pronta
 * para o storage. Devolve null se ela cancelar.
 */
export function useCropUpload() {
  const crop = useCropImage();
  return async (file: File, purpose: keyof typeof CROP) => {
    const blob = await crop(file, purpose);
    if (!blob) return null;
    return uploadBlob(blob, purpose, file.name.replace(/\.[^.]+$/, '') + '.jpg');
  };
}

/**
 * Abre a tela de ajuste numa folha e devolve a imagem pronta (ou null se a pessoa cancelar):
 * `const crop = useCropImage(); const blob = await crop(file, 'avatar')`.
 */
export function useCropImage() {
  const { openSheet } = useSheets();
  return (file: File, purpose: keyof typeof CROP) =>
    new Promise<Blob | null>(resolve => {
      const c = CROP[purpose];
      // Fora da função de desenho da folha: ela roda de novo a cada atualização da tela.
      let done = false;
      openSheet(close => {
        const finish = (b: Blob | null) => {
          if (done) return;
          done = true;
          close();
          resolve(b);
        };
        return (
          <Sheet title="Ajustar foto" onClose={() => finish(null)}>
            <ImageCropper file={file} format={c} round={c.round} cancelLabel="Cancelar" onCancel={() => finish(null)} onDone={finish} />
          </Sheet>
        );
      });
    });
}
