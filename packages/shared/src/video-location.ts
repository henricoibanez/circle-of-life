/**
 * Apaga a localização (GPS) escondida em vídeos MP4 e MOV, como os do iPhone e da maioria dos
 * Android, sem regravar o vídeo (LGPD, item P1 da varredura; decisão do dono de 08/12/2026).
 *
 * Esses arquivos são feitos de "caixas" (blocos com tamanho e nome de 4 letras). A localização
 * fica no bloco de informações gerais (`moov`), em um destes lugares:
 * - caixa `©xyz` (Apple e Android) ou `loci` (padrão 3GPP), dentro de `udta`: vira `free`
 *   (caixa vazia, que todo player ignora) e o conteúdo é zerado;
 * - metadados da Apple (`meta` com `keys` + `ilst`): o valor de cada chave com "location"
 *   (e de itens `©xyz`) é trocado por espaços em branco.
 * Nada muda de tamanho nem de lugar, então o vídeo continua tocando igual.
 * Trabalha só sobre os bytes do `moov`; devolve quantas localizações apagou.
 */
export function stripLocationFromMoov(moov: Uint8Array): number {
  const view = new DataView(moov.buffer, moov.byteOffset, moov.byteLength);
  let count = 0;

  const typeAt = (at: number) => String.fromCharCode(moov[at + 4]!, moov[at + 5]!, moov[at + 6]!, moov[at + 7]!);

  /** Percorre as caixas entre start e end, chamando visit(início, fim, tipo, início do conteúdo). */
  const boxes = (start: number, end: number, visit: (s: number, e: number, type: string, body: number) => void) => {
    let at = start;
    while (at + 8 <= end) {
      let size = view.getUint32(at);
      let header = 8;
      if (size === 1) {
        if (at + 16 > end) return;
        size = Number(view.getBigUint64(at + 8));
        header = 16;
      } else if (size === 0) size = end - at;
      if (size < header || at + size > end) return; // arquivo estranho: para sem mexer no resto
      visit(at, at + size, typeAt(at), at + header);
      at += size;
    }
  };

  const blank = (from: number, to: number, byte: number) => moov.fill(byte, from, to);

  /** Troca o valor das caixas `data` de um item do `ilst` por espaços. */
  const blankItem = (start: number, end: number) =>
    boxes(start, end, (_s, e, type, body) => {
      if (type === 'data' && body + 8 <= e) {
        blank(body + 8, e, 0x20);
        count++;
      }
    });

  const meta = (start: number, end: number) => {
    // No padrão ISO, `meta` tem 4 bytes de versão antes das caixas; no QuickTime, não.
    const first = start + 8 <= end && typeAt(start) === 'hdlr' ? start : start + 4;
    const locationKeys = new Set<number>();
    boxes(first, end, (_s, e, type, body) => {
      if (type !== 'keys' || body + 8 > e) return;
      let at = body + 8; // versão (4) + quantidade (4)
      let index = 1;
      while (at + 8 <= e) {
        const size = view.getUint32(at);
        if (size < 8 || at + size > e) break;
        const name = String.fromCharCode(...moov.subarray(at + 8, at + size));
        if (name.toLowerCase().includes('location')) locationKeys.add(index);
        at += size;
        index++;
      }
    });
    boxes(first, end, (_s, e, type, body) => {
      if (type !== 'ilst') return;
      boxes(body, e, (s2, e2, t2, b2) => {
        if (t2 === '©xyz' || locationKeys.has(view.getUint32(s2 + 4))) blankItem(b2, e2);
      });
    });
  };

  const walk = (start: number, end: number) =>
    boxes(start, end, (s, e, type, body) => {
      if (type === '©xyz' || type === 'loci') {
        moov.set([0x66, 0x72, 0x65, 0x65], s + 4); // "free"
        blank(body, e, 0);
        count++;
      } else if (type === 'meta') meta(body, e);
      else if (type === 'moov' || type === 'trak' || type === 'udta') walk(body, e);
    });

  walk(0, moov.length);
  return count;
}
