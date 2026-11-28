// Critério 5.3 (regra 12): nenhum arquivo de código-fonte tem mais de 600 linhas.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const EXT = /\.(js|ts|css|html|glsl)$/;

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : EXT.test(e.name) ? [p] : [];
  });
}

describe('estrutura do código', () => {
  it('cada arquivo de src/, tests/ e o index.html tem 600 linhas ou menos', () => {
    const files = [...walk(path.join(ROOT, 'src')), ...walk(path.join(ROOT, 'tests')), path.join(ROOT, 'index.html'), path.join(ROOT, 'public', 'sw.js')];
    const big = files
      .map((f) => [path.relative(ROOT, f), fs.readFileSync(f, 'utf8').split('\n').length] as const)
      .filter(([, n]) => n > 600);
    expect(big).toEqual([]);
  });
});
