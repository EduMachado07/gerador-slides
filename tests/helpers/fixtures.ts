import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(import.meta.dirname, '..', 'fixtures');

export function fixture<T = any>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(DIR, name), 'utf8'));
}

/** Música de uma fixture no formato de arquivo de música da v51. */
export function fixtureSong(name: string): any {
  return fixture(name).musica;
}

/** As 3 fixtures principais (quadros de referência e layout). */
export const MAIN_FIXTURES = ['musica-6-slides.json', 'musica-slide-sem-letra.json', 'musica-imagem-base64.json'];

/** Troca os ids gerados ao acaso por números em ordem. */
export function normalizeIds<T>(value: T): T {
  const map = new Map<string, string>();
  return JSON.parse(JSON.stringify(value), (k, v) => {
    if (k === 'id' && typeof v === 'string') {
      if (!map.has(v)) map.set(v, 'id#' + map.size);
      return map.get(v);
    }
    return v;
  });
}
