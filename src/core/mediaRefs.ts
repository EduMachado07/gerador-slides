/* core/mediaRefs.ts — Mídia fora da música (Etapa 2, D-039).
   Em memória, a música guarda a imagem ou o vídeo como data URL, como na v51.
   No banco e na pasta do grupo, cada data URL vira uma referência { $media: id }, e a mídia fica num Blob. */

export const MEDIA_KEY = '$media';
export interface MediaRef { $media: string }

const DATA_URL = /^data:[^,]*;base64,/;

/** Data URL em base64: a forma que o FileReader e a busca do Openverse geram. */
export function isDataUrl(v: unknown): v is string {
  return typeof v === 'string' && DATA_URL.test(v);
}

export function isMediaRef(v: unknown): v is MediaRef {
  return !!v && typeof v === 'object' && !Array.isArray(v) && typeof (v as any)[MEDIA_KEY] === 'string' && Object.keys(v).length === 1;
}

/** Junta as data URLs de um valor (música ou biblioteca). */
export function collectDataUrls(value: unknown, out: Set<string> = new Set()): Set<string> {
  if (isDataUrl(value)) out.add(value);
  else if (Array.isArray(value)) for (const v of value) collectDataUrls(v, out);
  else if (value && typeof value === 'object') for (const k in value) collectDataUrls((value as any)[k], out);
  return out;
}

/** Cópia do valor com cada data URL trocada por { $media: id }. Sem id, a data URL fica como está. */
export function replaceDataUrls(value: any, idFor: (url: string) => string | undefined): any {
  if (isDataUrl(value)) {
    const id = idFor(value);
    return id ? { [MEDIA_KEY]: id } : value;
  }
  if (Array.isArray(value)) return value.map((v) => replaceDataUrls(v, idFor));
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const k in value) out[k] = replaceDataUrls(value[k], idFor);
    return out;
  }
  return value;
}

/** Cópia do valor com cada { $media: id } trocada pela data URL. Sem a mídia, o valor fica null (fundo vazio). */
export function restoreDataUrls(value: any, urlFor: (id: string) => string | undefined): any {
  if (isMediaRef(value)) return urlFor(value[MEDIA_KEY]) ?? null;
  if (Array.isArray(value)) return value.map((v) => restoreDataUrls(v, urlFor));
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const k in value) out[k] = restoreDataUrls(value[k], urlFor);
    return out;
  }
  return value;
}

/** Ids das mídias que um valor gravado usa. */
export function mediaIdsOf(value: unknown, out: Set<string> = new Set()): Set<string> {
  if (isMediaRef(value)) out.add(value[MEDIA_KEY]);
  else if (Array.isArray(value)) for (const v of value) mediaIdsOf(v, out);
  else if (value && typeof value === 'object') for (const k in value) mediaIdsOf((value as any)[k], out);
  return out;
}

/** Extensão do arquivo de mídia na pasta do grupo, a partir do tipo. */
export function mediaExtension(mime: string): string {
  const map: Record<string, string> = {
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg',
    'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
  };
  return map[mime.toLowerCase()] || 'bin';
}
