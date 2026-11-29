// Etapa 2: mídia fora da música. Data URL ⇄ referência { $media: id } e data URL ⇄ Blob.
import { describe, expect, it } from 'vitest';
import { collectDataUrls, mediaIdsOf, replaceDataUrls, restoreDataUrls } from '../../src/core/mediaRefs.js';
import { dataUrlToMedia, hashDataUrl, mediaToDataUrl } from '../../src/storage/mediaCodec.js';
import { fixtureSong } from '../helpers/fixtures.js';

const song = fixtureSong('musica-imagem-base64.json');

describe('referências de mídia (core/mediaRefs)', () => {
  it('encontra as data URLs em base64 da música', () => {
    const urls = collectDataUrls(song);
    expect(urls.size).toBe(2);
    for (const u of urls) expect(u.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('troca cada data URL por uma referência e volta ao original', () => {
    const ids = new Map([...collectDataUrls(song)].map((u, i) => [u, 'm' + i]));
    const stored = replaceDataUrls(song, (u) => ids.get(u));
    expect(JSON.stringify(stored)).not.toContain('data:');
    expect(mediaIdsOf(stored)).toEqual(new Set(['m0', 'm1']));
    const back = new Map([...ids].map(([u, id]) => [id, u]));
    expect(restoreDataUrls(stored, (id) => back.get(id))).toEqual(song);
  });

  it('não altera a música original', () => {
    const before = JSON.stringify(song);
    replaceDataUrls(song, () => 'x');
    expect(JSON.stringify(song)).toBe(before);
  });

  it('mantém a data URL quando não há id, e usa null quando a mídia falta', () => {
    const s = { bg: { type: 'image', value: 'data:image/png;base64,AAAA' } };
    expect(replaceDataUrls(s, () => undefined)).toEqual(s);
    expect(restoreDataUrls({ bg: { type: 'image', value: { $media: 'falta' } } }, () => undefined)).toEqual({ bg: { type: 'image', value: null } });
  });

  it('ignora textos comuns e data URL sem base64', () => {
    expect(collectDataUrls({ a: 'data: texto', b: 'data:text/plain,oi', c: ['x', 1, null] }).size).toBe(0);
  });
});

describe('codificação da mídia (storage/mediaCodec)', () => {
  it('data URL → Blob → data URL devolve o mesmo texto', async () => {
    for (const url of collectDataUrls(song)) {
      const m = dataUrlToMedia(url)!;
      expect(m.blob).toBeInstanceOf(Blob);
      expect(m.blob.type).toBe('image/png');
      expect(m.blob.size).toBe(Math.floor((url.length - url.indexOf(',') - 1) * 3 / 4) - (url.endsWith('==') ? 2 : url.endsWith('=') ? 1 : 0));
      expect(await mediaToDataUrl(m.prefix, m.blob)).toBe(url);
    }
  });

  it('recusa base64 fora do padrão: o texto não voltaria igual', () => {
    expect(dataUrlToMedia('data:image/png;base64,AA\nAA')).toBeNull();
    expect(dataUrlToMedia('data:image/png;base64,AAA')).toBeNull();
  });

  it('o id é o SHA-256 da data URL: a mesma mídia tem o mesmo id', async () => {
    const [a, b] = [...collectDataUrls(song)];
    expect(await hashDataUrl(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashDataUrl(a)).toBe(await hashDataUrl(a));
    expect(await hashDataUrl(a)).not.toBe(await hashDataUrl(b));
  });
});
