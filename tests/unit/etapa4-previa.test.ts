// T4.05 — tempo da prévia contra tempo do MP4 (critério 8.2, D-058).
// A prévia animada da tela Visual usa a mesma linha do tempo do vídeo gravado: diferença de 1 quadro ou menos.
import { describe, expect, it } from 'vitest';
import { fakeMeasure } from '../helpers/v51';
import { fixtureSong, MAIN_FIXTURES } from '../helpers/fixtures';
import { buildProgramFromSong } from '../../src/core/program';
import { computeSlidePlan } from '../../src/render/slidePlan.js';
import { jobOptsFor, makeExportCfg } from '../../src/export/exportCfg.js';
import { PREVIEW_SIZE, previewPlan, previewTimeAt } from '../../src/app/preview/previewPlan';
import type { ProgramItem } from '../../src/core/types';

const ANIMS = ['fade', 'slideup', 'typewriter', 'word', 'zoom', 'foco', 'impacto', 'esquerda', 'letras'];
const REVEALS = [null, 'palavra', 'linha', 'tudo'];
const CFGS = [
  {},
  { speed: '1', fps: '30' },
  { speed: '0.65', lineEntry: 'seq', linePause: '0.8' },
  { speed: '1.5', hold: '20', lineEntry: 'seq', linePause: '3' },
  { loop: true, loopSec: '6' },
];

function items(): ProgramItem[] {
  const out: ProgramItem[] = [];
  for (const f of MAIN_FIXTURES) {
    const prog = buildProgramFromSong(fixtureSong(f));
    for (const it of prog) {
      out.push(it);
      out.push({ ...it, energy: true, layoutMode: 'reto' });
      out.push({ ...it, overlay: { palavra: 'ultima', ordem: 'gigante-primeiro', posicao: 'meio', base: 0.35 }, lines: [{ text: 'tua graça me alcançou', style: 'bold' }] });
    }
  }
  return out;
}

describe('T4.05 prévia com os tempos do MP4', () => {
  for (const c of CFGS) {
    it(`configuração ${JSON.stringify(c)}`, () => {
      const cfg = makeExportCfg(c);
      const frameMs = 1000 / parseInt(cfg.fps, 10);
      let n = 0;
      for (const base of items()) {
        for (const anim of ANIMS) {
          for (const reveal of REVEALS) {
            const item = { ...base, anim, reveal } as ProgramItem;
            const mp4 = computeSlidePlan({ ...item, loopMs: c.loop ? parseFloat(cfg.loopSec) * 1000 : 0 }, jobOptsFor(item, cfg), fakeMeasure);
            const prev = previewPlan(item, cfg, fakeMeasure);
            expect(prev.plan.lineStarts.length).toBe(mp4.lineStarts.length);
            prev.plan.lineStarts.forEach((t: number, i: number) => expect(Math.abs(t - mp4.lineStarts[i])).toBeLessThanOrEqual(frameMs));
            expect(Math.abs(prev.plan.totalMs - mp4.totalMs)).toBeLessThanOrEqual(frameMs);
            expect(prev.plan.speedMult).toBe(mp4.speedMult);
            n++;
          }
        }
      }
      expect(n).toBeGreaterThan(500);
    });
  }

  it('a prévia desenha na proporção do telão, com 640 px de largura', () => {
    const it0 = buildProgramFromSong(fixtureSong('musica-6-slides.json'))[0];
    expect(previewPlan(it0, makeExportCfg({}), fakeMeasure).size).toEqual({ w: PREVIEW_SIZE, h: 400 });
    expect(previewPlan(it0, makeExportCfg({ res: '1920x1080' }), fakeMeasure).size).toEqual({ w: PREVIEW_SIZE, h: 360 });
  });

  it('o relógio da prévia segue o do vídeo e para no fim', () => {
    const it0 = buildProgramFromSong(fixtureSong('musica-6-slides.json'))[0];
    const p = previewPlan(it0, makeExportCfg({}), fakeMeasure);
    expect(previewTimeAt(p, 0)).toBe(0);
    expect(previewTimeAt(p, 1234.5)).toBe(1234.5);
    expect(previewTimeAt(p, p.plan.totalMs + 5000)).toBe(p.plan.totalMs);
  });
});
