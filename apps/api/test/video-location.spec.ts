/**
 * Vídeos sobem sem a localização (LGPD, item P1; decisão do dono de 08/12/2026).
 * Monta um "moov" como o do iPhone e o do Android, com a localização nos três lugares
 * conhecidos, e confere que só a localização some (o resto fica igual, mesmo tamanho).
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { stripLocationFromMoov } from '@circle/shared';

const bytes = (s: string) => Buffer.from(s, 'latin1');
const u32 = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
};
const box = (type: string, ...parts: Buffer[]) => {
  const body = Buffer.concat(parts);
  return Buffer.concat([u32(body.length + 8), bytes(type), body]);
};
const data = (value: string) => box('data', u32(1), u32(0), bytes(value));
const keyEntry = (name: string) => Buffer.concat([u32(name.length + 8), bytes('mdta'), bytes(name)]);

const GPS = '+23.5505-046.6333+760.000/';

describe('Localização dos vídeos', () => {
  test('apaga a localização do iPhone e do Android sem mexer no resto', () => {
    const moov = box(
      'moov',
      box('mvhd', Buffer.alloc(20, 7)),
      box('udta', box('©xyz', u32(0x0012_15c7), bytes(GPS))),
      box(
        'meta',
        box('hdlr', Buffer.alloc(16)),
        box('keys', u32(0), u32(2), keyEntry('com.apple.quicktime.location.ISO6709'), keyEntry('com.apple.quicktime.make')),
        box('ilst', box('\u0000\u0000\u0000\u0001', data(GPS)), box('\u0000\u0000\u0000\u0002', data('Apple'))),
      ),
      box('trak', box('udta', box('loci', bytes('Casa da praia'), bytes(GPS)))),
    );
    const before = Buffer.from(moov);
    const out = new Uint8Array(moov);
    assert.equal(stripLocationFromMoov(out), 3);
    const text = Buffer.from(out).toString('latin1');
    assert.equal(out.length, before.length, 'mesmo tamanho: o vídeo continua tocando igual');
    assert.ok(!text.includes('23.5505'), 'nenhuma coordenada sobra');
    assert.ok(!text.includes('Casa da praia'));
    assert.ok(!text.includes('©xyz') && !text.includes('loci'), 'as caixas de localização viram "free"');
    assert.ok(text.includes('Apple'), 'o que não é localização continua');
    assert.ok(text.includes('com.apple.quicktime.location.ISO6709'), 'a chave fica; só o valor some');
    assert.deepEqual(Buffer.from(out).subarray(8, 36), before.subarray(8, 36), 'o resto do arquivo não muda');
  });

  test('vídeo sem localização ou com bloco estranho fica igual', () => {
    const plain = new Uint8Array(box('moov', box('mvhd', Buffer.alloc(20))));
    const copy = Buffer.from(plain);
    assert.equal(stripLocationFromMoov(plain), 0);
    assert.deepEqual(Buffer.from(plain), copy);
    const broken = new Uint8Array(Buffer.concat([u32(9999), bytes('moov'), Buffer.alloc(10)]));
    assert.equal(stripLocationFromMoov(broken), 0);
  });
});
