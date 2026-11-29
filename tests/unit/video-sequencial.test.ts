// Etapa 3, tarefa 3: o vídeo de fundo é lido em sequência (Mediabunny + VideoDecoder), sem `seek` por quadro.
// Os tempos pedidos ao leitor e a mistura do loop sem emenda (v49) precisam ser os mesmos da v51.
import { describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import { pastaLoop, pastaTimes, videoTime, frameTimesMs } from '../../src/core/videoLoop.js';

/** v51: pastaMakeState e pastaFrameAt, com seekVideo e drawCover falsos que registram os tempos pedidos. */
function v51Pasta() {
  const seeks: { v: string; t: number }[] = [];
  const alphas: number[] = [];
  const fakeCanvas = () => {
    const ctx: any = { fillRect() {}, drawImage() {} };
    let ga = 1;
    Object.defineProperty(ctx, 'globalAlpha', { get: () => ga, set: (v) => { ga = v; alphas.push(v); } });
    return { width: 0, height: 0, getContext: () => ctx };
  };
  const api = loadV51<any>(['pastaMakeState', 'pastaFrameAt'], {
    seekVideo: async (v: any, t: number) => { seeks.push({ v: v.name, t }); },
    drawCover: () => {},
  }, { document: { createElement: fakeCanvas } });
  return { api, seeks, alphas };
}

describe('pastaLoop e pastaTimes iguais à v51', () => {
  const D = 7.3;
  for (const totalMs of [6000, 16000, 3000]) {
    it(`slide de ${totalMs} ms`, async () => {
      const { api, seeks, alphas } = v51Pasta();
      const S = api.pastaMakeState({ name: 'v1', duration: D }, { name: 'v2', duration: D }, 64, 40, totalMs);
      const loop = pastaLoop(totalMs);
      expect(loop).toEqual({ L: S.L, X: S.X });
      for (const tMs of frameTimesMs(Math.round(totalMs / 1000 * 24), 24)) {
        seeks.length = 0; alphas.length = 0;
        await api.pastaFrameAt(S, tMs);
        const got = pastaTimes(tMs, D, loop);
        expect(got.t1).toBeCloseTo(seeks[0].t, 9);
        if (seeks.length > 1) {
          expect(got.t2).not.toBeNull();
          expect(got.t2!).toBeCloseTo(seeks[1].t, 9);
          expect(got.a).toBeCloseTo(alphas[1], 9);       // 1 (fundo preto e v2), a (v1), 1
        } else {
          expect(got.t2).toBeNull();
        }
      }
    });
  }

  it('vídeo sem duração: só o quadro atual, sem mistura', () => {
    expect(pastaTimes(500, 0, pastaLoop(6000))).toEqual({ t1: 0, t2: null, a: 1 });
  });
});

describe('videoTime (vídeo enviado)', () => {
  it('repete o vídeo como o `seek` da v51: (tempo / 1000) % duração', () => {
    expect(videoTime(0, 4)).toBe(0);
    expect(videoTime(5500, 4)).toBeCloseTo(1.5, 9);
    expect(videoTime(1000, 0)).toBe(0);
  });

  it('frameTimesMs: k * 1000 / fps, como a gravação quadro a quadro da v51', () => {
    expect(frameTimesMs(4, 24)).toEqual([0, 1000 / 24, 2000 / 24, 3000 / 24]);
  });
});
