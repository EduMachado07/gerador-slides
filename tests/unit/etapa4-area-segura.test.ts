// Etapa 4, tarefa 6: área segura do Perfil do telão (D-057).
// Sem área segura escolhida, o layout é o da v51 (o T1.01 compara com a v51). Com área segura, o texto fica dentro dela.
import { describe, expect, it } from 'vitest';
import { fakeMeasure } from '../helpers/v51';
import { fixtureSong, MAIN_FIXTURES } from '../helpers/fixtures';
import { buildProgramFromSong } from '../../src/core/program';
import { computeSlideLayout } from '../../src/core/straightLayout';
import type { ProgramItem, SlideLayout } from '../../src/core/types';

const W = 1920, H = 1080;

/** Largura ocupada por cada linha (do começo da primeira palavra ao fim da última). `xStart` é a borda esquerda da palavra. */
function lineWidths(layout: SlideLayout): number[] {
  return layout.lines.map((l) => {
    if (!l.words.length) return 0;
    const xs = l.words.map((w) => w.xStart);
    const ends = l.words.map((w, i) => xs[i] + w.textWidth);
    return Math.max(...ends) - Math.min(...xs);
  });
}

const LONG: ProgramItem = {
  ...buildProgramFromSong(fixtureSong('musica-6-slides.json'))[0],
  lines: [{ text: 'uma linha bem comprida que precisa caber dentro da área segura do telão', style: 'bold' }],
};

describe('área segura', () => {
  it('sem safeFrac, o layout não muda (mesmo objeto da v51)', () => {
    for (const f of MAIN_FIXTURES) {
      for (const item of buildProgramFromSong(fixtureSong(f))) {
        const a = computeSlideLayout(item, W, H, fakeMeasure);
        const b = computeSlideLayout({ ...item, safeFrac: undefined }, W, H, fakeMeasure);
        expect(b).toEqual(a);
      }
    }
  });

  for (const layoutMode of ['reto', 'solto'] as const) {
    it(`desenho ${layoutMode}: a linha comprida fica dentro da área segura escolhida`, () => {
      const base = computeSlideLayout({ ...LONG, layoutMode }, W, H, fakeMeasure);
      for (const safeFrac of [0.7, 0.8]) {
        const lay = computeSlideLayout({ ...LONG, layoutMode, safeFrac }, W, H, fakeMeasure);
        for (const w of lineWidths(lay)) expect(w).toBeLessThanOrEqual(W * safeFrac * 1.03 + 1);
        expect(lay.lines[0].fontSize).toBeLessThan(base.lines[0].fontSize);
      }
    });
  }
});
