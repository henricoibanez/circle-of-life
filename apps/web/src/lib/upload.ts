'use client';

import { acceptedLabel, MEDIA_RULES, MEDIA_TYPES, MIME_BY_EXT, mediaKind, mediaLimit, type MediaKind, stripLocationFromMoov, type UploadPurpose } from '@circle/shared';
import { api } from './api';

export type { UploadPurpose };

/** Tamanho ideal de cada imagem, conforme o formato em que ela aparece no app (mostrado em cada campo). */
export const IMAGE_SIZE: Record<UploadPurpose, [size: string, note?: string]> = {
  avatar: ['400 × 400 px (quadrada)'],
  dream: ['1200 × 900 px (horizontal)'],
  task: ['até 1200 px no lado maior'],
  post: ['1080 × 1080, 1080 × 1350 ou 1080 × 566 px', 'Escolha o formato e enquadre cada foto.'],
  story: ['1080 × 1920 px (vertical)', 'Arraste e dê zoom para enquadrar.'],
  group: ['1200 × 600 px (horizontal)', 'Deixe o assunto no centro: ela também aparece num círculo.'],
  trilha: ['1200 × 675 px (horizontal)'],
  feedback: ['Print da tela, do jeito que está', 'Vai inteiro, sem cortar.'],
};

/** Formato (em px) em que a imagem sai da tela de ajuste. `round`: moldura redonda. */
export type CropFormat = { w: number; h: number; round?: boolean };

/** Formatos do post, como no Instagram: todas as fotos de um post seguem o mesmo. */
export const POST_FORMATS: { id: string; label: string; format: CropFormat }[] = [
  { id: 'quadrada', label: 'Quadrada', format: { w: 1080, h: 1080 } },
  { id: 'vertical', label: 'Vertical', format: { w: 1080, h: 1350 } },
  { id: 'horizontal', label: 'Horizontal', format: { w: 1080, h: 566 } },
];

/**
 * Formato de cada lugar na tela de ajuste (decisão do dono de 01/12/2026). O post usa
 * o formato escolhido em POST_FORMATS (aqui fica o padrão). Os anexos da tarefa não passam
 * pelo ajuste (nem os prints dos pedidos de melhoria): vão inteiros, só reduzidos.
 */
export const CROP: Record<Exclude<UploadPurpose, 'task' | 'feedback'>, CropFormat> = {
  avatar: { w: 400, h: 400, round: true },
  dream: { w: 1200, h: 900 },
  post: POST_FORMATS[0]!.format,
  story: { w: 1080, h: 1920 },
  group: { w: 1200, h: 600 },
  trilha: { w: 1200, h: 675 },
};

/** O formato com a proporção mais próxima (comparando na escala logarítmica, justa para largas e altas). */
export const closestFormat = <T extends { w: number; h: number }>(w: number, h: number, formats: T[]) =>
  formats.reduce((best, f) => (Math.abs(Math.log(w / h / (f.w / f.h))) < Math.abs(Math.log(w / h / (best.w / best.h))) ? f : best));

/** Reduz a imagem no navegador antes de enviar (lado maior em `max` px, JPEG), como no protótipo. */
export function shrinkImage(file: File, max = 900): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      const k = Math.min(1, max / Math.max(img.width, img.height));
      canvas.width = Math.round(img.width * k);
      canvas.height = Math.round(img.height * k);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Não foi possível ler essa imagem.'))), 'image/jpeg', 0.8);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível abrir essa imagem.'));
    };
    img.src = url;
  });
}

/**
 * Envia um JPEG já pronto (ex.: recortado pela pessoa no story): pede à API uma
 * URL temporária, manda o arquivo direto para o storage e confirma.
 */
export async function uploadBlob(blob: Blob, purpose: UploadPurpose, name = 'imagem.jpg') {
  const { fileId, uploadUrl, headers } = await api<{ fileId: string; uploadUrl: string; headers: Record<string, string> }>('/uploads', {
    method: 'POST',
    body: { purpose, mime: 'image/jpeg', size: blob.size, name },
  });
  const put = await fetch(uploadUrl, { method: 'PUT', headers, body: blob });
  if (!put.ok) throw new Error('Não foi possível enviar a imagem. Tente de novo.');
  return api<{ id: string; name: string; url: string }>(`/uploads/${fileId}/confirm`, { method: 'POST' });
}

/**
 * Envia uma imagem: reduz/recorta no navegador e manda para o storage.
 * Devolve o id do arquivo e a URL para mostrar.
 */
export async function uploadImage(file: File, purpose: UploadPurpose, max = 900) {
  const blob = await shrinkImage(file, max);
  const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
  return uploadBlob(blob, purpose, name);
}

// ---------- Vídeos e documentos (sem redução: vão como estão, dentro dos limites de MEDIA_RULES) ----------

export type UploadedFile = { id: string; name: string; url: string; kind: MediaKind; mime: string };

/** Tipo do arquivo (MIME). Alguns aparelhos não informam: aí vale a extensão do nome. */
export function fileMime(file: File) {
  if (file.type && MEDIA_TYPES[file.type]) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXT[ext] ?? file.type;
}

/** O que o seletor de arquivos mostra naquele lugar (tipos e extensões aceitos). */
export function acceptFor(purpose: UploadPurpose) {
  const kinds = MEDIA_RULES[purpose];
  return Object.entries(MEDIA_TYPES)
    .filter(([, t]) => kinds[t.kind])
    .flatMap(([mime, t]) => [mime, `.${t.ext}`])
    .join(',');
}

/** Duração do vídeo (segundos), lida no próprio aparelho antes de enviar. */
export function videoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.muted = true;
    const done = (d: number) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(d) ? d : 0);
    };
    v.onloadedmetadata = () => {
      if (Number.isFinite(v.duration)) return done(v.duration);
      // Vídeos gravados pelo navegador (WebM) às vezes não informam a duração: pular para o fim revela.
      v.ontimeupdate = () => {
        v.ontimeupdate = null;
        done(v.duration);
      };
      v.currentTime = 1e101;
    };
    v.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível abrir esse vídeo. Tente outro formato (MP4).'));
    };
    v.src = url;
  });
}

/**
 * Confere o arquivo antes de enviar (tipo aceito naquele lugar e tamanho), com a
 * mesma regra da API. Devolve o tipo e o limite; erro vem com a mensagem para a pessoa.
 */
export function checkFile(file: File, purpose: UploadPurpose) {
  const mime = fileMime(file);
  const kind = mediaKind(mime);
  const limit = mediaLimit(purpose, mime);
  if (!kind || !limit) throw new Error(`Envie ${acceptedLabel(purpose)}.`);
  // Imagem é reduzida antes de enviar: o tamanho original não importa.
  if (kind !== 'image' && file.size > limit.maxMb * 1024 * 1024) {
    const name = kind === 'video' ? 'O vídeo' : 'O documento';
    throw new Error(`${name} pode ter até ${limit.maxMb} MB (este tem ${(file.size / 1024 / 1024).toFixed(1).replace('.', ',')} MB).`);
  }
  return { mime, kind, limit };
}

/**
 * Vídeo MP4/MOV sem a localização de onde foi gravado (decisão do dono de 08/12/2026).
 * Lê só o bloco de informações (`moov`), apaga a localização lá dentro e monta o arquivo
 * de novo com o resto intacto (mesmo tamanho, sem regravar o vídeo). Sem localização, devolve o original.
 */
export async function withoutVideoLocation(file: File, mime: string): Promise<File> {
  if (mime !== 'video/mp4' && mime !== 'video/quicktime') return file;
  let at = 0;
  while (at + 8 <= file.size) {
    const head = new DataView(await file.slice(at, at + 16).arrayBuffer());
    let size = head.getUint32(0);
    if (size === 1 && head.byteLength >= 16) size = Number(head.getBigUint64(8));
    else if (size === 0) size = file.size - at;
    if (size < 8 || at + size > file.size) return file;
    const type = String.fromCharCode(head.getUint8(4), head.getUint8(5), head.getUint8(6), head.getUint8(7));
    if (type === 'moov') {
      if (size > 64 * 1024 * 1024) return file;
      const moov = new Uint8Array(await file.slice(at, at + size).arrayBuffer());
      if (!stripLocationFromMoov(moov)) return file;
      return new File([file.slice(0, at), moov, file.slice(at + size)], file.name, { type: file.type, lastModified: file.lastModified });
    }
    at += size;
  }
  return file;
}

/** Envia um vídeo ou documento como está (vídeo sem a localização), mostrando o progresso (0 a 1). */
export async function uploadFile(original: File, purpose: UploadPurpose, onProgress?: (p: number) => void) {
  const { mime, kind } = checkFile(original, purpose);
  const file = kind === 'video' ? await withoutVideoLocation(original, mime).catch(() => original) : original;
  const { fileId, uploadUrl, headers } = await api<{ fileId: string; uploadUrl: string; headers: Record<string, string> }>('/uploads', {
    method: 'POST',
    body: { purpose, mime, size: file.size, name: file.name.slice(0, 200) },
  });
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = e => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error('Não foi possível enviar o arquivo. Tente de novo.')));
    xhr.onerror = () => reject(new Error('A conexão caiu durante o envio. Tente de novo.'));
    xhr.send(file);
  });
  return api<UploadedFile>(`/uploads/${fileId}/confirm`, { method: 'POST' });
}

/** Envia qualquer arquivo aceito: imagem é reduzida (como antes); vídeo e documento vão como estão. */
export async function uploadAny(file: File, purpose: UploadPurpose, opts: { max?: number; onProgress?: (p: number) => void } = {}) {
  const { kind } = checkFile(file, purpose);
  if (kind === 'image') return { ...(await uploadImage(file, purpose, opts.max)), kind } as UploadedFile;
  return uploadFile(file, purpose, opts.onProgress);
}
