#!/usr/bin/env node
// Verificação dos critérios de aceitação da Etapa 0 (docs/02-etapas-e-criterios.md, seção 4.2).
// Uso: node tests/etapa0/verificar-etapa0.mjs [--remoto]
//   --remoto  também confere a tag no GitHub (origin).
// Saída: 0 = nenhuma FALHA (itens PENDENTE são permitidos); 1 = pelo menos 1 FALHA.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const COMMIT_V51 = 'ea122ef';
const TAG = 'v51-original';
const STATUS_DOC = join(ROOT, 'docs', '03-status-e-decisoes.md');
const checkRemote = process.argv.includes('--remoto');

const results = [];
const ok = (id, msg) => results.push({ id, status: 'OK', msg });
const fail = (id, msg) => results.push({ id, status: 'FALHA', msg });
const pending = (id, msg) => results.push({ id, status: 'PENDENTE', msg });

function git(...args) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

// 1. Docs com os nomes usados nos links.
for (const name of ['02-etapas-e-criterios.md', '03-status-e-decisoes.md', '04-design-figma.md']) {
  if (existsSync(join(ROOT, 'docs', name))) ok('docs', `docs/${name} existe`);
  else fail('docs', `docs/${name} não existe`);
}

const statusText = existsSync(STATUS_DOC) ? readFileSync(STATUS_DOC, 'utf8') : '';

// 2. Permissão do autor registrada, com data.
const permissionRow = statusText.split('\n').find((l) =>
  /^\|\s*D-\d{3}\s*\|\s*\d{2}\/\d{2}\/\d{4}\s*\|/.test(l)
  && /permiss[aã]o/i.test(l) && /autor/i.test(l) && /verbal|concedida|recebida/i.test(l)
  && /\|\s*Aceita\s*\|\s*$/.test(l));
if (permissionRow) {
  ok('4.2-a', 'O status registra a permissão do autor, com data');
} else {
  fail('4.2-a', 'O status não registra a permissão do autor com data');
}

// 3. LICENSE: fora do escopo desta execução (pedido do usuário).
if (existsSync(join(ROOT, 'LICENSE'))) ok('4.2-b', 'LICENSE existe');
else pending('4.2-b', 'LICENSE não existe (fora do escopo desta execução)');

// 4. Tag v51-original aponta para ea122ef.
const tagCommit = git('rev-list', '-n', '1', TAG);
const v51Commit = git('rev-parse', COMMIT_V51);
if (!tagCommit) fail('4.2-c', `A tag ${TAG} não existe no repositório local`);
else if (tagCommit !== v51Commit) fail('4.2-c', `A tag ${TAG} aponta para ${tagCommit.slice(0, 7)}, não para ${COMMIT_V51}`);
else ok('4.2-c', `A tag ${TAG} aponta para ${COMMIT_V51}`);

if (checkRemote) {
  const remote = git('ls-remote', '--tags', 'origin', `refs/tags/${TAG}^{}`);
  if (remote && v51Commit && remote.startsWith(v51Commit)) ok('4.2-c', `A tag ${TAG} existe no origin e aponta para ${COMMIT_V51}`);
  else fail('4.2-c', `A tag ${TAG} não existe no origin ou aponta para outro commit`);
}

// 5. Pasta versoes/ apagada (tarefa 5) e fora do índice do Git.
const tracked = git('ls-files', 'versoes');
if (existsSync(join(ROOT, 'versoes')) || tracked) fail('tarefa-5', 'A pasta versoes/ ainda existe');
else ok('tarefa-5', 'A pasta versoes/ não existe');

// 6. Linha de base: 4 valores por PC (seção 3 do status).
const MEASURES = [
  'Tempo por quadro com cena',
  'Tempo por quadro com vídeo da pasta',
  'Tempo total da música com cena',
  'Tamanho da biblioteca exportada',
];
const filled = { holyrics: 0, notebook: 0 };
for (const m of MEASURES) {
  const line = statusText.split('\n').find((l) => l.startsWith(`| ${m}`));
  if (!line) continue;
  const cells = line.split('|').map((c) => c.trim());
  const isValue = (c) => c && !/^[—-]$/.test(c) && !/pendente/i.test(c);
  if (isValue(cells[2])) filled.holyrics++;
  if (isValue(cells[3])) filled.notebook++;
}
if (filled.holyrics === 4 && filled.notebook === 4) ok('4.2-d', 'A linha de base tem 4 valores por PC');
else pending('4.2-d', `Linha de base incompleta: PC do Holyrics ${filled.holyrics}/4, notebook ${filled.notebook}/4`);

// Relatório.
const width = Math.max(...results.map((r) => r.id.length));
for (const r of results) console.log(`${r.status.padEnd(8)} ${r.id.padEnd(width)}  ${r.msg}`);
const nFail = results.filter((r) => r.status === 'FALHA').length;
const nPend = results.filter((r) => r.status === 'PENDENTE').length;
console.log(`\n${results.length - nFail - nPend} OK, ${nPend} PENDENTE, ${nFail} FALHA`);
process.exit(nFail ? 1 : 0);
