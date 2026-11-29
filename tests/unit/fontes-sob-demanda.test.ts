// Etapa 3, tarefa 7: fontes sob demanda. O app carrega só as fontes dos slides que vai desenhar.
// O worker lê as regras @font-face do `fonts.css` (a mesma fonte de verdade da página).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { facesForDefs, familyOf, fontDefsOfItems, parseFontFaces } from '../../src/core/fontFaces.js';
import { BOLD_FONTS, SCRIPT_FONTS, boldFontDef, scriptFontDef } from '../../src/core/fonts.js';
import { buildProgramFromSong } from '../../src/core/program.js';
import { fixtureSong } from '../helpers/fixtures';

const CSS = fs.readFileSync(path.resolve(import.meta.dirname, '..', '..', 'src', 'render', 'fonts.css'), 'utf8');
const FONT_FILES = fs.readdirSync(path.resolve(import.meta.dirname, '..', '..', 'public', 'fonts'));

describe('parseFontFaces', () => {
  const faces = parseFontFaces(CSS);

  it('lê as 34 regras @font-face do fonts.css', () => {
    expect(faces).toHaveLength(34);
    expect(faces[0]).toEqual({ family: 'Anton', style: 'normal', weight: '400', file: 'anton.woff2' });
  });

  it('cada arquivo citado existe em public/fonts', () => {
    for (const f of faces) expect(FONT_FILES, f.file).toContain(f.file);
  });

  it('cada fonte do catálogo tem uma regra @font-face', () => {
    for (const def of [...BOLD_FONTS, ...SCRIPT_FONTS]) {
      expect(facesForDefs([def], faces).length, def.key).toBeGreaterThan(0);
    }
  });

  it('mantém a faixa de pesos (fonte variável)', () => {
    expect(faces.find((f) => f.family === 'Inter')!.weight).toBe('100 900');
  });
});

describe('fontes de uma música', () => {
  it('familyOf pega o primeiro nome da lista CSS', () => {
    expect(familyOf(boldFontDef('anton'))).toBe('Anton');
    expect(familyOf(scriptFontDef('greatvibes'))).toBe('Great Vibes');
  });

  it('a música de exemplo usa só as fontes dos seus slides, sem repetição', () => {
    const items = buildProgramFromSong(fixtureSong('musica-6-slides.json'));
    const defs = fontDefsOfItems(items);
    const keys = defs.map((d) => d.key);
    expect(new Set(keys).size).toBe(keys.length);
    const want = new Set<string>();
    for (const it of items) { want.add(boldFontDef(it.boldFont).key); want.add(scriptFontDef(it.scriptFont).key); }
    expect(new Set(keys)).toEqual(want);
    expect(defs.length).toBeLessThan(BOLD_FONTS.length + SCRIPT_FONTS.length);
  });

  it('facesForDefs devolve só as regras das famílias pedidas', () => {
    const faces = parseFontFaces(CSS);
    const got = facesForDefs([boldFontDef('bebas'), scriptFontDef('greatvibes')], faces);
    expect(got.map((f) => f.family).sort()).toEqual(['Bebas Neue', 'Great Vibes']);
  });
});
