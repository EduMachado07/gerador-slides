// T1.05 — jobSignature após mudança em 1 slide: só a assinatura do slide alterado muda.
import { describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import { impl } from '../helpers/impl';
import { fixtureSong } from '../helpers/fixtures';

const v51 = loadV51(['jobSignature', 'buildProgramFromSong', 'exportFileName']);
const RP = { res: '1920x1200', fps: 24, durationSec: 16, speed: 1.3 };
const LE = { seq: false, pauseSec: 0.8 };

/** Mesma montagem de collectExportJobs da v51 com as opções padrão (sem fundo só, sem loop, com "00 sem letra"). */
function jobsOf(lib: any, song: any) {
  const program = lib.buildProgramFromSong(song);
  const jobs = program.map((it: any) => ({ ...it, cycleBg: true }));
  jobs.unshift({ ...program[0], noText: true, cycleBg: true, blankIntro: true, loopMs: 0 });
  jobs.forEach((j: any, ix: number) => { j.darken = false; j.sceneScale = 1; j.sceneLoops = j.sceneLoops || 1; j.orderIdx = ix; });
  return jobs;
}
function sigs(lib: any, song: any, rp = RP, le = LE) {
  return jobsOf(lib, song).map((j: any) => lib.jobSignature(j, rp, le, lib.exportFileName(j, 'mp4', 1)));
}

describe('T1.05 jobSignature', () => {
  for (const f of ['musica-6-slides.json', 'musica-slide-sem-letra.json', 'musica-imagem-base64.json', 'musica-video-pasta.json']) {
    it(`${f}: assinaturas e nomes iguais à v51`, () => {
      const song = fixtureSong(f);
      expect(sigs(impl, song)).toEqual(sigs(v51, song));
      expect(jobsOf(impl, song).map((j: any) => impl.exportFileName(j, 'mp4', 1))).toEqual(jobsOf(v51, song).map((j: any) => v51.exportFileName(j, 'mp4', 1)));
    });
  }

  it('só a assinatura do slide alterado muda', () => {
    const song = fixtureSong('musica-6-slides.json');
    const before = sigs(impl, song);
    song.slides[2].lines[0].text = 'O vento canta na montanha';
    const after = sigs(impl, song);
    const changed = before.map((s: string, i: number) => (s !== after[i] ? i : -1)).filter((i: number) => i >= 0);
    expect(changed).toEqual([3]);  // índice 0 = "00 sem letra"; o slide 3 da música é o job 3
  });

  it('mudar a resolução muda todas as assinaturas', () => {
    const song = fixtureSong('musica-6-slides.json');
    const a = sigs(impl, song);
    const b = sigs(impl, song, { ...RP, res: '1920x1080' });
    a.forEach((s: string, i: number) => expect(s).not.toBe(b[i]));
  });

  it('mudar a ordem (orderIdx) não muda a assinatura', () => {
    const job = jobsOf(impl, fixtureSong('musica-6-slides.json'))[2];
    expect(impl.jobSignature({ ...job, orderIdx: 99 }, RP, LE, 'x.mp4')).toBe(impl.jobSignature(job, RP, LE, 'x.mp4'));
  });
});
