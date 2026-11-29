// T1.04 — folderNameFromTitle e slideFileBase com acentos, ":" e 120 caracteres: nomes válidos no Windows.
import { describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import { impl } from '../helpers/impl';

const v51 = loadV51(['folderNameFromTitle', 'slideFileBase', 'sanitizeFileName']);
const LONGO = 'Canção muito longa com acentuação: é, ã, ç, ô e mais palavras até passar de cento e vinte caracteres no total do nome';
const TITULOS = [
  'Porque Ele Vive (Harpa 545)', 'Título: com dois pontos', 'Barra/invertida\\e|pipe', 'Perguntas? "aspas" <tags> *estrela*',
  ' . começa com ponto e espaço . ', 'CON', 'com1', 'LPT9', 'nul.', '', '   ', 'Ação & Graça — 2026', 'linha\nquebrada\tcom tab',
  LONGO, LONGO + LONGO, 'a--b---c', '...',
];
const FRASES = ['Este é um slide', 'Ç ã é í ô ü', 'frase: com / barras \\ e ? coisas *', LONGO, LONGO + ' ' + LONGO, '', '___', 'Palavra'.repeat(30)];
const PROIBIDOS = /[<>:"/\\|?*\u0000-\u001f]/;
const RESERVADOS = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

describe('T1.04 nomes de arquivo e pasta', () => {
  it('folderNameFromTitle igual à v51 e válido no Windows', () => {
    for (const t of TITULOS) {
      const n = impl.folderNameFromTitle(t);
      expect(n, t).toBe(v51.folderNameFromTitle(t));
      expect(n).not.toMatch(PROIBIDOS);
      expect(n).not.toMatch(RESERVADOS);
      expect(n).not.toMatch(/[ .]$/);
      expect(n.length).toBeGreaterThan(0);
      expect(n.length).toBeLessThanOrEqual(80);
    }
  });

  it('slideFileBase igual à v51, válido no Windows, com 100 caracteres ou menos', () => {
    for (const num of ['01', '12', '00']) for (const f of FRASES) {
      const n = impl.slideFileBase(num, f);
      expect(n, f).toBe(v51.slideFileBase(num, f));
      expect(n).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(n.length).toBeLessThanOrEqual(100);
      expect(n.startsWith(num)).toBe(true);
    }
  });

  it('sanitizeFileName igual à v51', () => {
    for (const f of [...FRASES, ...TITULOS]) expect(impl.sanitizeFileName(f)).toBe(v51.sanitizeFileName(f));
  });
});
