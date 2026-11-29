// Etapa 3, tarefas 5, 6, 10 e 11: escolha do motor de geração e do encoder H.264.
// - Sem WebCodecs: mensagem "Use o Chrome ou o Edge atualizado" (o modo compatível sai, D-012).
// - Sem OffscreenCanvas (ou WebGL2 no worker, quando a música usa cena): geração na thread principal.
// - Encoder: primeiro pela placa de vídeo (prefer-hardware); se falha, pelo processador (prefer-software).
import { afterEach, describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import { SEM_WEBCODECS_MSG, chooseEngine, engineFeatures } from '../../src/export/engineChoice.js';
import { avcCodecCandidates, pickEncoderConfigs } from '../../src/export/avc.js';

const v51 = loadV51<{ avcCodecCandidates: (w: number, h: number) => string[] }>(['avcCodecCandidates']);

const ALL = { videoEncoder: true, worker: true, offscreenCanvas: true, transferControl: true };
const PROBE_OK = { ok: true, webgl2: true };

describe('chooseEngine', () => {
  it('com tudo disponível, gera no worker', () => {
    expect(chooseEngine(ALL, PROBE_OK, true)).toBe('worker');
  });
  it('sem WebCodecs, não gera (mensagem do Chrome/Edge)', () => {
    expect(chooseEngine({ ...ALL, videoEncoder: false }, PROBE_OK, false)).toBe('sem-webcodecs');
    expect(SEM_WEBCODECS_MSG).toContain('Use o Chrome ou o Edge atualizado');
  });
  it('sem OffscreenCanvas, sem transferControlToOffscreen ou sem Worker: thread principal', () => {
    for (const k of ['offscreenCanvas', 'transferControl', 'worker'] as const) {
      expect(chooseEngine({ ...ALL, [k]: false }, PROBE_OK, false), k).toBe('principal');
    }
  });
  it('o worker não respondeu ou falhou no canvas 2D: thread principal', () => {
    expect(chooseEngine(ALL, null, false)).toBe('principal');
    expect(chooseEngine(ALL, { ok: false, webgl2: false }, false)).toBe('principal');
  });
  it('sem WebGL2 no worker: thread principal só quando a música usa cena', () => {
    expect(chooseEngine(ALL, { ok: true, webgl2: false }, true)).toBe('principal');
    expect(chooseEngine(ALL, { ok: true, webgl2: false }, false)).toBe('worker');
  });
  it('engineFeatures lê os recursos do navegador', () => {
    function Canvas() {}
    (Canvas as any).prototype.transferControlToOffscreen = function () {};
    const g = { VideoEncoder: function () {}, Worker: function () {}, OffscreenCanvas: function () {}, HTMLCanvasElement: Canvas };
    expect(engineFeatures(g)).toEqual(ALL);
    expect(engineFeatures({})).toEqual({ videoEncoder: false, worker: false, offscreenCanvas: false, transferControl: false });
  });
});

describe('encoder H.264', () => {
  let saved: any;
  afterEach(() => { (globalThis as any).VideoEncoder = saved; });
  function fakeEncoder(ok: (cfg: any) => boolean) {
    saved = (globalThis as any).VideoEncoder;
    const asked: any[] = [];
    (globalThis as any).VideoEncoder = { isConfigSupported: async (cfg: any) => { asked.push(cfg); return { supported: ok(cfg), config: cfg }; } };
    return asked;
  }

  it('avcCodecCandidates igual à v51', () => {
    for (const [w, h] of [[1920, 1200], [1280, 720], [3840, 2160]]) expect(avcCodecCandidates(w, h)).toEqual(v51.avcCodecCandidates(w, h));
  });

  it('escolhe a placa de vídeo e guarda o processador como reserva', async () => {
    fakeEncoder(() => true);
    const c = await pickEncoderConfigs(1920, 1200, 24, 5_000_000);
    // 1920×1200 passa de 8192 macroblocos: a v51 começa pelo nível 5.0 (avc1.640032).
    expect(c.hardware).toMatchObject({ codec: 'avc1.640032', hardwareAcceleration: 'prefer-hardware', width: 1920, height: 1200, bitrate: 5_000_000, framerate: 24 });
    expect(c.software).toMatchObject({ codec: 'avc1.640032', hardwareAcceleration: 'prefer-software' });
  });

  it('sem encoder pela placa, usa o processador', async () => {
    fakeEncoder((cfg) => cfg.hardwareAcceleration !== 'prefer-hardware');
    const c = await pickEncoderConfigs(1280, 720, 30, 2_000_000);
    expect(c.hardware).toBeNull();
    expect(c.software).toMatchObject({ hardwareAcceleration: 'prefer-software' });
  });

  it('tenta os perfis na ordem da v51', async () => {
    const asked = fakeEncoder((cfg) => cfg.codec === 'avc1.640032');
    const c = await pickEncoderConfigs(1280, 720, 24, 1);
    expect(c.hardware!.codec).toBe('avc1.640032');
    expect(asked.filter((a) => a.hardwareAcceleration === 'prefer-hardware').map((a) => a.codec)).toEqual(['avc1.640028', 'avc1.4d0028', 'avc1.640032']);
  });

  it('sem nenhum encoder H.264: as 2 opções ficam vazias', async () => {
    fakeEncoder(() => false);
    expect(await pickEncoderConfigs(1920, 1200, 24, 1)).toEqual({ hardware: null, software: null });
  });

  it('sem WebCodecs: as 2 opções ficam vazias', async () => {
    saved = (globalThis as any).VideoEncoder;
    delete (globalThis as any).VideoEncoder;
    expect(await pickEncoderConfigs(1920, 1200, 24, 1)).toEqual({ hardware: null, software: null });
  });
});
