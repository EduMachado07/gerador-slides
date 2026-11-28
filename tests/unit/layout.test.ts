// T1.01 — computeSlideLayout com as 3 fixtures: mesmas posições e tamanhos da v51.
import { describe, expect, it } from 'vitest';
import { fakeMeasure, loadV51 } from '../helpers/v51';
import { impl } from '../helpers/impl';
import { fixtureSong, MAIN_FIXTURES } from '../helpers/fixtures';

const v51 = loadV51(['computeSlideLayout', 'buildProgramFromSong', 'LAYOUT_STYLE']);
const SIZES: [number, number][] = [[1920, 1200], [1920, 1080], [640, 400]];

describe('T1.01 computeSlideLayout', () => {
  for (const f of MAIN_FIXTURES) {
    it(`${f}: buildProgramFromSong igual à v51`, () => {
      const song = fixtureSong(f);
      expect(impl.buildProgramFromSong(song)).toEqual(v51.buildProgramFromSong(song));
    });
    for (const [w, h] of SIZES) {
      it(`${f}: layout igual à v51 em ${w}x${h}`, () => {
        const items = v51.buildProgramFromSong(fixtureSong(f));
        for (const item of items) {
          expect(impl.computeSlideLayout(item, w, h, fakeMeasure)).toEqual(v51.computeSlideLayout(item, w, h, fakeMeasure));
        }
      });
    }
  }

  it('cada linha do layout reto cabe na largura segura', () => {
    const items = v51.buildProgramFromSong(fixtureSong('musica-6-slides.json'));
    for (const item of items) {
      const lay = impl.computeSlideLayout(item, 1920, 1200, fakeMeasure);
      for (const line of lay.lines) {
        const last = line.words[line.words.length - 1];
        const width = last.xStart + last.textWidth;
        expect(width).toBeLessThanOrEqual(1920 * v51.LAYOUT_STYLE.safeFrac * 1.03 + 1);
      }
    }
  });

  const base = v51.buildProgramFromSong(fixtureSong('musica-6-slides.json'))[0];
  const variants: Record<string, any> = {
    solto: { ...base, layoutMode: 'solto' },
    energia: { ...base, energy: true },
    fogo: { ...base, bg: { type: 'scene', value: 'fogo_a3' } },
    deslocado: { ...base, txtShift: 0.12, txtScale: 1.4 },
    versoMaior: { ...base, lines: [{ text: 'Linha maior que as outras', style: 'bold', vl: 2 }, { text: 'linha menor', style: 'bold' }] },
    gigante: { ...base, lines: [{ text: 'Só uma linha aqui', style: 'bold' }], overlay: { palavra: 'longa', ordem: 'gigante-por-ultimo', posicao: 'abaixo', pausa: 1 } },
    giganteNumero: { ...base, lines: [{ text: 'Duas palavras', style: 'bold' }], overlay: { palavra: 1, base: 0.5 } },
    quatroLinhas: { ...base, lines: [1, 2, 3, 4].map((n) => ({ text: 'Verso número ' + n + ' com várias palavras longas demais', style: n % 2 ? 'bold' : 'script' })) },
    vazio: { ...base, lines: [{ text: '', style: 'bold' }] },
  };
  for (const [name, item] of Object.entries(variants)) {
    it(`variação "${name}" igual à v51`, () => {
      for (const [w, h] of SIZES) {
        expect(impl.computeSlideLayout(item, w, h, fakeMeasure)).toEqual(v51.computeSlideLayout(item, w, h, fakeMeasure));
      }
    });
  }
});
