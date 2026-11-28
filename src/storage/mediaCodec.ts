/* storage/mediaCodec.ts — Data URL ⇄ Blob, sem perda (Etapa 2, D-039).
   A volta precisa dar o mesmo texto da data URL: a exportação e o envio de música continuam iguais aos da v51. */

export interface MediaData {
  /** Início da data URL, antes da vírgula. Exemplo: `data:image/png;base64`. */
  prefix: string;
  blob: Blob;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000) as unknown as number[]);
  return btoa(bin);
}

/** Data URL em base64 → Blob. Devolve null quando o base64 não volta igual (a data URL fica no texto da música). */
export function dataUrlToMedia(url: string): MediaData | null {
  const comma = url.indexOf(',');
  if (comma < 0 || !/;base64$/.test(url.slice(0, comma))) return null;
  const prefix = url.slice(0, comma);
  const b64 = url.slice(comma + 1);
  let bytes: Uint8Array;
  try { bytes = base64ToBytes(b64); } catch { return null; }
  if (bytesToBase64(bytes) !== b64) return null;
  const mime = prefix.slice(5).split(';')[0] || 'application/octet-stream';
  return { prefix, blob: new Blob([bytes as BlobPart], { type: mime }) };
}

/** Blob → data URL, com o mesmo início da data URL original. */
export async function mediaToDataUrl(prefix: string, blob: Blob): Promise<string> {
  return prefix + ',' + bytesToBase64(new Uint8Array(await blob.arrayBuffer()));
}

/** Id da mídia: SHA-256 da data URL. A mesma imagem em 3 slides fica gravada 1 vez. */
export async function hashDataUrl(url: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(url));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
