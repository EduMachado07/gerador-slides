#!/usr/bin/env node
// Contador de biblioteca da v51 (teste T0.03).
// Lê arquivos exportados pela v51 e conta músicas e slides.
//
// Uso:
//   node tests/etapa0/contar-biblioteca.mjs <arquivo.json>
//   node tests/etapa0/contar-biblioteca.mjs <original.json> <reexportado.json>
//
// Com 2 arquivos, compara as contagens e o conteúdo de cada música.
// Saída: 0 = contagens iguais; 1 = diferença; 2 = arquivo inválido.
//
// Formatos aceitos (v51):
//   - biblioteca inteira: { songs: [...] }                        (botão "Exportar biblioteca")
//   - pacote de músicas:  { formato: 'slides-holyrics-musicas', musicas: [...] }
//   - 1 música:           { formato: 'slides-holyrics-musica', musica: {...} }
//
// O script não mostra letras: o relatório tem só títulos, números e tamanhos.

import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';

// Campos que valem só no aparelho, ou que a v51 troca na importação.
const VOLATILE_KEYS = new Set(['exportSig']);

export function extractSongs(data) {
  if (data && Array.isArray(data.songs)) return { kind: 'biblioteca', songs: data.songs };
  if (data && data.formato === 'slides-holyrics-musicas' && Array.isArray(data.musicas)) return { kind: 'pacote', songs: data.musicas };
  if (data && data.formato === 'slides-holyrics-musica' && data.musica) return { kind: 'musica', songs: [data.musica] };
  return null;
}

function stableStringify(value) {
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).filter((k) => !VOLATILE_KEYS.has(k)).sort()
      .map((k) => JSON.stringify(k) + ':' + stableStringify(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}

export function summarize(data) {
  const ex = extractSongs(data);
  if (!ex) return null;
  const songs = ex.songs.map((s) => ({
    id: s && s.id,
    title: String((s && s.title) || 'Sem título'),
    slides: Array.isArray(s && s.slides) ? s.slides.length : 0,
    signature: stableStringify(s),
  }));
  const settings = Object.keys(data).filter((k) => k !== 'songs').sort();
  return {
    kind: ex.kind,
    songs,
    totalSongs: songs.length,
    totalSlides: songs.reduce((n, s) => n + s.slides, 0),
    settings,
    settingsSignature: stableStringify(Object.fromEntries(settings.map((k) => [k, data[k]]))),
  };
}

function load(path) {
  let data;
  try {
    data = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    console.error(`Arquivo inválido: ${path} (${e.message})`);
    process.exit(2);
  }
  const sum = summarize(data);
  if (!sum) {
    console.error(`Formato desconhecido: ${path}. Use um arquivo exportado pela v51.`);
    process.exit(2);
  }
  sum.sizeMB = statSync(path).size / (1024 * 1024);
  return sum;
}

function report(path, s) {
  console.log(`${basename(path)} (${s.kind})`);
  console.log(`  Músicas: ${s.totalSongs}`);
  console.log(`  Slides:  ${s.totalSlides}`);
  console.log(`  Tamanho: ${s.sizeMB.toFixed(2).replace('.', ',')} MB`);
  if (s.kind === 'biblioteca') console.log(`  Outras chaves: ${s.settings.join(', ') || '(nenhuma)'}`);
}

function main(argv) {
  const files = argv.slice(2);
  if (files.length < 1 || files.length > 2) {
    console.error('Uso: node tests/etapa0/contar-biblioteca.mjs <original.json> [reexportado.json]');
    process.exit(2);
  }
  const a = load(files[0]);
  report(files[0], a);
  if (files.length === 1) return 0;

  const b = load(files[1]);
  report(files[1], b);
  console.log('\nComparação');

  const problems = [];
  if (a.totalSongs !== b.totalSongs) problems.push(`Músicas: ${a.totalSongs} → ${b.totalSongs}`);
  if (a.totalSlides !== b.totalSlides) problems.push(`Slides: ${a.totalSlides} → ${b.totalSlides}`);

  // Casa as músicas por id; sem id, casa por título.
  const key = (s) => s.id || 't:' + s.title;
  const bByKey = new Map(b.songs.map((s) => [key(s), s]));
  let changed = 0;
  for (const s of a.songs) {
    const other = bByKey.get(key(s));
    if (!other) { problems.push(`Música ausente: "${s.title}"`); continue; }
    if (other.slides !== s.slides) problems.push(`"${s.title}": ${s.slides} → ${other.slides} slides`);
    else if (other.signature !== s.signature) changed++;
  }
  if (changed) console.log(`  AVISO: ${changed} música(s) com o mesmo número de slides e conteúdo diferente (por exemplo, migração de cena da v51).`);
  if (a.kind === 'biblioteca' && b.kind === 'biblioteca' && a.settingsSignature !== b.settingsSignature) {
    console.log('  AVISO: as configurações fora de "songs" são diferentes.');
  }

  if (problems.length) {
    problems.forEach((p) => console.log(`  FALHA: ${p}`));
    return 1;
  }
  console.log('  OK: mesmo número de músicas e de slides.');
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main(process.argv));
