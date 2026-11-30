// Etapa 5 (D-069): posição vertical do texto em cada slide — em cima, no centro ou embaixo.
// Sem escolha, o layout é o da v51. Em cima e embaixo, o bloco encosta na margem de 8% da altura.
import { describe, expect, it } from 'vitest';
import { fakeMeasure } from '../helpers/v51';
import { fixtureSong, MAIN_FIXTURES } from '../helpers/fixtures';
import { buildProgramFromSong } from '../../src/core/program';
import { computeSlideLayout } from '../../src/core/straightLayout';
import { blockExtent, VALIGN_MARGIN_FRAC } from '../../src/core/verticalAlign';
import { jobSignature } from '../../src/core/signature';
import type { ProgramItem, Song } from '../../src/core/types';

const W = 1920, H = 1080, MARGIN = H * VALIGN_MARGIN_FRAC;
const BASE: ProgramItem = buildProgramFromSong(fixtureSong('musica-6-slides.json'))[0];

function gaps(item: ProgramItem): number[] {
  const ys = computeSlideLayout(item, W, H, fakeMeasure).yPositions;
  return ys.slice(1).map((y, i) => y - ys[i]);
}

describe('posição vertical do texto', () => {
  it('sem escolha ou com "center", o layout não muda (igual à v51)', () => {
    for (const f of MAIN_FIXTURES) {
      for (const item of buildProgramFromSong(fixtureSong(f))) {
        const a = computeSlideLayout(item, W, H, fakeMeasure);
        expect(computeSlideLayout({ ...item, vAlign: 'center' }, W, H, fakeMeasure)).toEqual(a);
      }
    }
  });

  for (const layoutMode of ['reto', 'solto'] as const) {
    it(`desenho ${layoutMode}: "top" encosta o bloco na margem de cima`, () => {
      const ext = blockExtent(computeSlideLayout({ ...BASE, layoutMode, vAlign: 'top' }, W, H, fakeMeasure))!;
      expect(ext.top).toBeCloseTo(-H / 2 + MARGIN, 6);
    });

    it(`desenho ${layoutMode}: "bottom" encosta o bloco na margem de baixo`, () => {
      const ext = blockExtent(computeSlideLayout({ ...BASE, layoutMode, vAlign: 'bottom' }, W, H, fakeMeasure))!;
      expect(ext.bottom).toBeCloseTo(H / 2 - MARGIN, 6);
    });

    it(`desenho ${layoutMode}: o espaço entre as linhas e a rotação não mudam`, () => {
      const item = { ...BASE, layoutMode };
      const center = computeSlideLayout(item, W, H, fakeMeasure);
      for (const vAlign of ['top', 'bottom'] as const) {
        const moved = computeSlideLayout({ ...item, vAlign }, W, H, fakeMeasure);
        expect(moved.rotationDeg).toBe(center.rotationDeg);
        expect(moved.lines).toEqual(center.lines);
        gaps({ ...item, vAlign }).forEach((g, i) => expect(g).toBeCloseTo(gaps(item)[i], 6));
      }
    });
  }

  it('o ajuste fino (txtShift) continua valendo depois do alinhamento', () => {
    const top = blockExtent(computeSlideLayout({ ...BASE, vAlign: 'top' }, W, H, fakeMeasure))!;
    const shifted = blockExtent(computeSlideLayout({ ...BASE, vAlign: 'top', txtShift: 0.05 }, W, H, fakeMeasure))!;
    expect(shifted.top).toBeCloseTo(top.top - 0.05 * H, 6);
  });

  it('o item só recebe vAlign fora do centro, então a assinatura dos slides antigos não muda', () => {
    const song = fixtureSong('musica-6-slides.json') as Song;
    const before = buildProgramFromSong(song);
    const centered = buildProgramFromSong({ ...song, slides: song.slides.map((s) => ({ ...s, vAlign: 'center' as const })) });
    expect(centered).toEqual(before);
    const moved = buildProgramFromSong({ ...song, slides: song.slides.map((s, i) => (i === 0 ? { ...s, vAlign: 'bottom' as const } : s)) });
    expect(moved[0].vAlign).toBe('bottom');
    const rp = { res: '1920x1080', fps: 30, durationSec: 8, speed: 1 } as any, le = { seq: false, pauseSec: 0 };
    expect(jobSignature(moved[0] as any, rp, le, 'a.mp4')).not.toBe(jobSignature(before[0] as any, rp, le, 'a.mp4'));
    expect(jobSignature(moved[1] as any, rp, le, 'b.mp4')).toBe(jobSignature(before[1] as any, rp, le, 'b.mp4'));
  });
});

describe('altura do texto da música (D-070)', () => {
  const song = fixtureSong('musica-6-slides.json') as Song;

  it('sem altura na música e nos slides, o programa não muda', () => {
    expect(buildProgramFromSong({ ...song, defaultVAlign: 'center' })).toEqual(buildProgramFromSong(song));
  });

  it('os slides sem altura própria seguem a altura da música', () => {
    const prog = buildProgramFromSong({ ...song, defaultVAlign: 'top' });
    prog.forEach((item) => expect(item.vAlign).toBe('top'));
  });

  it('a altura do slide vence a da música, inclusive "center"', () => {
    const slides = song.slides.map((s, i) => (i === 0 ? { ...s, vAlign: 'center' as const } : i === 1 ? { ...s, vAlign: 'bottom' as const } : s));
    const prog = buildProgramFromSong({ ...song, defaultVAlign: 'top', slides });
    expect(prog[0].vAlign).toBeUndefined();
    expect(prog[1].vAlign).toBe('bottom');
    expect(prog[2].vAlign).toBe('top');
  });

  it('um valor desconhecido é ignorado', () => {
    expect(buildProgramFromSong({ ...song, defaultVAlign: 'meio' as any })).toEqual(buildProgramFromSong(song));
  });
});
