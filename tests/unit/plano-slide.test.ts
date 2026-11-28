// Etapa 3, tarefa 1: o worker calcula o plano do slide (layout, começo das linhas, duração) sem DOM.
// computeSlidePlan precisa dar o mesmo resultado que o prepareSlide da v51.
import { describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import { fixtureSong, MAIN_FIXTURES } from '../helpers/fixtures';
import { computeSlidePlan } from '../../src/render/slidePlan.js';
import { buildProgramFromSong } from '../../src/core/program.js';
import { boldFontDef, scriptFontDef } from '../../src/core/fonts.js';
import { fontStringFor } from '../../src/render/background.js';

/** Medida falsa a partir da string de fonte do canvas ("400 120px "Anton", ..."). */
function measureFont(font: string, text: string): number {
  const size = parseFloat(/(\d+(?:\.\d+)?)px/.exec(font)![1]);
  const k = /cursive/.test(font) ? 0.42 : 0.55;
  let w = 0;
  for (const ch of String(text)) w += /[MW]/.test(ch) ? 1.3 : /[il.,']/.test(ch) ? 0.4 : 1;
  return w * size * k;
}
function fakeDocument() {
  const ctx: any = { font: '', measureText: (t: string) => ({ width: measureFont(ctx.font, t) }) };
  return {
    createElement: () => ({ width: 0, height: 0, getContext: () => ctx }),
    getElementById: () => ({ innerHTML: '', appendChild() {} }),
  };
}

const v51 = loadV51<any>(['prepareSlide'], {
  ensureFontsReady: async () => {},
  SceneGL: { render() {} },
  drawTexture: () => {},
  makeDitherCanvas: () => null,
}, { document: fakeDocument() });

function measureFor(item: any) {
  return (text: string, style: string, size: number) =>
    measureFont(fontStringFor(style === 'script' ? scriptFontDef(item.scriptFont) : boldFontDef(item.boldFont), size), text);
}

const OPTS = [
  { width: 1920, height: 1200, fps: 24, durationSec: 16, speedMult: 1.3, lineSeq: false, linePauseMs: 0 },
  { width: 1280, height: 720, fps: 30, durationSec: 6, speedMult: 1, lineSeq: true, linePauseMs: 800 },
  { width: 1280, height: 800, fps: 24, holdSec: 4, speedMult: 0.65, lineSeq: false, linePauseMs: 0 },
];

describe('computeSlidePlan igual ao prepareSlide da v51', () => {
  for (const f of MAIN_FIXTURES) {
    for (const [i, opts] of OPTS.entries()) {
      it(`${f}, opções ${i + 1}`, async () => {
        for (const raw of buildProgramFromSong(fixtureSong(f))) {
          const variants = [raw, { ...raw, energy: true }, { ...raw, loopMs: 8000 }, { ...raw, noText: true }];
          for (const item of variants) {
            const ref = await v51.prepareSlide({ ...item, bg: { type: 'color', value: '#000' } }, opts, false);
            const got = computeSlidePlan({ ...item, bg: { type: 'color', value: '#000' } }, opts, measureFor(item));
            expect(got).toEqual({ layout: ref.layout, speedMult: ref.speedMult, effStagger: ref.effStagger, lineStarts: ref.lineStarts, totalMs: ref.totalMs });
          }
        }
      });
    }
  }
});
