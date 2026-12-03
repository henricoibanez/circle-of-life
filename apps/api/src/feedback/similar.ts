/**
 * Pedidos parecidos ("Apoiar em vez de repetir"): compara as palavras do título e do texto.
 * Simples de propósito: sem IA, rápido e previsível. Palavras curtas e comuns não contam.
 */

const STOP = new Set(
  'para pela pelo pelos pelas com sem que uma umas uns como quando onde mais menos muito muita isso essa esse esta este aqui ali tem ter tenho seria poderia gostaria queria quero fazer faz pode podia app aplicativo tela favor obrigado'.split(
    ' ',
  ),
);

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Palavras que contam (4 letras ou mais, fora as comuns), sem acento e sem plural simples. */
export function words(text: string) {
  return new Set(
    plain(text)
      .split(/[^\p{L}\p{N}]+/u)
      .filter(w => w.length >= 4 && !STOP.has(w))
      .map(w => w.replace(/(oes|aes|s)$/, '')),
  );
}

/** Quão parecidos são dois textos, de 0 a 1 (palavras em comum sobre as do menor). */
export function similarity(a: Set<string>, b: Set<string>) {
  if (!a.size || !b.size) return 0;
  let common = 0;
  for (const w of a) if (b.has(w)) common++;
  return common / Math.min(a.size, b.size);
}

/** A partir de quanto um pedido é sugerido como parecido. */
export const SIMILAR_MIN = 0.34;
