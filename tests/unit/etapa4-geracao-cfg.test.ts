// Etapa 4 (D-054): a geração recebe a configuração por objeto, sem ler a tela.
// A lista de vídeos e as opções de cada slide precisam sair iguais às da v51 (aba Exportar).
import { describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import { fixtureSong, MAIN_FIXTURES } from '../helpers/fixtures';
import { buildProgramFromSong } from '../../src/core/program';
import { EXPORT_DEFAULTS, collectJobs, jobOptsFor, lineEntryBase, makeExportCfg, renderParams } from '../../src/export/exportCfg.js';

/** Campos da aba Exportar da v51, com os valores de `cfg`. */
function fakeExportDocument(cfg: Record<string, any>) {
  const ids: Record<string, string> = {
    exportRes: 'res', exportFps: 'fps', exportHold: 'hold', exportSpeed: 'speed', exportLoop: 'loop', exportLoopSec: 'loopSec',
    exportBgOnly: 'bgOnly', exportBlankFirst: 'blankFirst', exportDarken: 'darken', exportSceneSpeed: 'sceneSpeed', exportSceneQuality: 'sceneQuality',
    exportLineEntry: 'lineEntry', exportLinePause: 'linePause',
  };
  return {
    getElementById(id: string) {
      const k = ids[id];
      const v = cfg[k];
      return { value: String(v), checked: !!v };
    },
  };
}

const CASES: Record<string, any>[] = [
  {},
  { bgOnly: true },
  { loop: true, loopSec: '6' },
  { blankFirst: false, darken: true, sceneSpeed: 'fast', sceneQuality: '0.5' },
  { loop: true, bgOnly: true, blankFirst: true, res: '1280x720', fps: '30', hold: '9', speed: '0.65', lineEntry: 'seq', linePause: '1.5' },
];

describe('configuração da geração (D-054)', () => {
  it('os padrões são os da v51', () => {
    const v = loadV51<any>(['EXPORT_DEFAULTS']);
    expect(EXPORT_DEFAULTS).toEqual({ ...v.EXPORT_DEFAULTS, lineEntry: 'junto', linePause: '0.8' });
  });

  for (const f of MAIN_FIXTURES) {
    for (const c of CASES) {
      it(`${f} ${JSON.stringify(c)}: mesma lista de vídeos da v51`, () => {
        const program = buildProgramFromSong(fixtureSong(f));
        const cfg = makeExportCfg(c);
        const v = loadV51<any>(['collectExportJobs', 'exportRenderParams', 'lineEntryFromControls'], { program }, { document: fakeExportDocument(cfg) });
        expect(collectJobs(program, cfg)).toEqual(v.collectExportJobs());
        expect(renderParams(cfg)).toEqual(v.exportRenderParams());
        expect(lineEntryBase(cfg)).toEqual(v.lineEntryFromControls());
      });
    }
  }

  it('jobOptsFor segue o jobOpts da v51 (entrada do slide vale mais que a da música)', () => {
    const cfg = makeExportCfg({ res: '1280x800', fps: '30', hold: '12', speed: '1.5', lineEntry: 'seq', linePause: '0.4' });
    const item: any = { lineEntry: null };
    expect(jobOptsFor(item, cfg)).toEqual({ width: 1280, height: 800, fps: 30, durationSec: 12, speedMult: 1.5, lineSeq: true, linePauseMs: 400 });
    expect(jobOptsFor({ lineEntry: { mode: 'junto', pauseSec: 0 } } as any, cfg)).toMatchObject({ lineSeq: false, linePauseMs: 0 });
    expect(jobOptsFor({ lineEntry: { mode: 'seq', pauseSec: 3 } } as any, cfg)).toMatchObject({ lineSeq: true, linePauseMs: 3000 });
  });

  it('área segura e logo entram no vídeo só quando o perfil e o modelo pedem (assinaturas antigas não mudam)', () => {
    const program = buildProgramFromSong(fixtureSong('musica-6-slides.json'));
    for (const j of collectJobs(program, makeExportCfg({})).jobs) {
      expect(j).not.toHaveProperty('safeFrac');
      expect(j).not.toHaveProperty('logo');
    }
    const logo = 'data:image/png;base64,AAAA';
    const jobs = collectJobs(program, makeExportCfg({ safeFrac: 0.8, logo })).jobs;
    for (const j of jobs) {
      expect(j.safeFrac).toBe(0.8);
      expect(j.logo).toBe(logo);
    }
    const noText = collectJobs(program, makeExportCfg({ bgOnly: true, logo })).jobs;
    for (const j of noText) expect(j).not.toHaveProperty('logo');
  });
});
