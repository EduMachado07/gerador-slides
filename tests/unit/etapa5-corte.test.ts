// Etapa 5, função 9.1: cortar um MP4 externo (Canva) em 1 arquivo por estrofe (D-063).
// Regras puras do corte: leitura dos tempos, partes iguais, partes por tempos, encaixe no quadro e nomes.
import { describe, expect, it } from 'vitest';
import {
  CUT_MAX_PARTS, CUT_MIN_PART_SEC, alignToFrames, cutFolderName, cutPartFileName, equalCuts, formatCutTime, parseCutTime,
  parseCutTimes, snapToFrame, timeCuts,
} from '../../src/core/cutPlan';

describe('leitura de um tempo', () => {
  it('aceita segundos, minutos:segundos e horas:minutos:segundos', () => {
    expect(parseCutTime('65')).toBe(65);
    expect(parseCutTime('1:05')).toBe(65);
    expect(parseCutTime('0:01:05')).toBe(65);
    expect(parseCutTime(' 2:00 ')).toBe(120);
  });

  it('aceita a vírgula e o ponto como separador decimal', () => {
    expect(parseCutTime('1:05,5')).toBe(65.5);
    expect(parseCutTime('1:05.5')).toBe(65.5);
    expect(parseCutTime('12,25')).toBe(12.25);
  });

  it('recusa um texto que não é tempo', () => {
    for (const t of ['', 'abc', '1:75', '-3', '1::2', '1:2:3:4', ':30', '1:']) expect(parseCutTime(t)).toBeNull();
  });
});

describe('leitura de uma lista de tempos', () => {
  it('separa por linha, ponto e vírgula ou espaço', () => {
    expect(parseCutTimes('0:30\n1:00; 1:30  2:00,5')).toEqual({ times: [30, 60, 90, 120.5], invalid: [] });
  });

  it('devolve os itens inválidos sem perder os válidos', () => {
    expect(parseCutTimes('0:30 xx 1:99 1:00')).toEqual({ times: [30, 60], invalid: ['xx', '1:99'] });
  });

  it('aceita uma lista em array (lista editável da tela)', () => {
    expect(parseCutTimes(['0:10', '', ' 0:20 '])).toEqual({ times: [10, 20], invalid: [] });
  });
});

describe('formato do tempo na tela', () => {
  it('mostra minutos:segundos com décimos só quando existem', () => {
    expect(formatCutTime(0)).toBe('0:00');
    expect(formatCutTime(65)).toBe('1:05');
    expect(formatCutTime(65.5)).toBe('1:05,5');
    expect(formatCutTime(3725)).toBe('1:02:05');
  });

  it('o texto mostrado volta ao mesmo tempo', () => {
    for (const t of [0, 7.5, 59.9, 61, 600.4, 3725]) expect(parseCutTime(formatCutTime(t))).toBeCloseTo(t, 5);
  });
});

describe('encaixe no quadro', () => {
  it('leva o tempo para o quadro mais próximo', () => {
    expect(snapToFrame(1.01, 30)).toBeCloseTo(1, 9);
    expect(snapToFrame(1.02, 30)).toBeCloseTo(31 / 30, 9);
    expect(snapToFrame(2.5, 25)).toBeCloseTo(2.52, 9);
  });

  it('sem taxa de quadros válida, o tempo não muda', () => {
    expect(snapToFrame(1.234, 0)).toBe(1.234);
    expect(snapToFrame(1.234, NaN)).toBe(1.234);
  });
});

describe('partes iguais', () => {
  it('corta em partes de N segundos; a última parte fica com o resto', () => {
    const r = equalCuts(65, 20, 30);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.parts.map((p) => [p.start, p.end])).toEqual([[0, 20], [20, 40], [40, 60], [60, 65]]);
    expect(r.parts.map((p) => p.index)).toEqual([0, 1, 2, 3]);
  });

  it('um resto menor que o mínimo junta com a parte anterior', () => {
    const r = equalCuts(60.5, 20, 30);
    expect(r.ok && r.parts.map((p) => [p.start, p.end])).toEqual([[0, 20], [20, 40], [40, 60.5]]);
  });

  it('duração exata: nenhuma parte vazia no fim', () => {
    const r = equalCuts(60, 20, 30);
    expect(r.ok && r.parts.length).toBe(3);
  });

  it('cada corte cai num quadro', () => {
    const r = equalCuts(10, 3.33, 30);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    for (const p of r.parts) expect(Math.abs(p.start * 30 - Math.round(p.start * 30))).toBeLessThan(1e-6);
  });

  it('recusa partes menores que o mínimo e mais partes que o máximo', () => {
    expect(equalCuts(60, CUT_MIN_PART_SEC - 0.1, 30)).toEqual({ ok: false, error: expect.stringMatching(/pelo menos 1 segundo/) });
    expect(equalCuts(CUT_MAX_PARTS * 2 + 10, 2, 30)).toEqual({ ok: false, error: expect.stringMatching(/99 partes/) });
    expect(equalCuts(0, 5, 30)).toEqual({ ok: false, error: expect.stringMatching(/duração/) });
  });

  it('parte maior que o vídeo: 1 parte só', () => {
    const r = equalCuts(12, 30, 30);
    expect(r.ok && r.parts.map((p) => [p.start, p.end])).toEqual([[0, 12]]);
  });
});

describe('partes por tempos', () => {
  it('cada tempo é o início de uma parte; a primeira parte começa em 0', () => {
    const r = timeCuts(90, [30, 60], 30);
    expect(r.ok && r.parts.map((p) => [p.start, p.end])).toEqual([[0, 30], [30, 60], [60, 90]]);
  });

  it('ordena os tempos e tira os repetidos', () => {
    const r = timeCuts(90, [60, 30, 30, 0], 30);
    expect(r.ok && r.parts.map((p) => [p.start, p.end])).toEqual([[0, 30], [30, 60], [60, 90]]);
  });

  it('2 tempos no mesmo quadro contam como 1', () => {
    const r = timeCuts(10, [5, 5.01], 30);
    expect(r.ok && r.parts.length).toBe(2);
  });

  it('recusa tempo depois do fim do vídeo', () => {
    expect(timeCuts(90, [30, 95], 30)).toEqual({ ok: false, error: expect.stringMatching(/1:35.*depois do fim/) });
  });

  it('recusa parte menor que o mínimo', () => {
    expect(timeCuts(90, [30, 30.5], 30)).toEqual({ ok: false, error: expect.stringMatching(/pelo menos 1 segundo/) });
    expect(timeCuts(90, [89.5], 30)).toEqual({ ok: false, error: expect.stringMatching(/pelo menos 1 segundo/) });
  });

  it('sem tempos, pede pelo menos 1', () => {
    expect(timeCuts(90, [], 30)).toEqual({ ok: false, error: expect.stringMatching(/pelo menos 1 tempo/) });
    expect(timeCuts(90, [0], 30)).toEqual({ ok: false, error: expect.stringMatching(/pelo menos 1 tempo/) });
  });

  it('encaixa cada tempo no quadro', () => {
    const r = timeCuts(10, [3.01], 30);
    expect(r.ok && r.parts[1].start).toBeCloseTo(3, 9);
  });
});

describe('nomes da pasta e dos arquivos', () => {
  it('a subpasta tem o nome do arquivo, sem a extensão, válido no Windows', () => {
    expect(cutFolderName('Porque Ele Vive: final.mp4')).toBe('Porque Ele Vive - final');
    expect(cutFolderName('video.MP4')).toBe('video');
    expect(cutFolderName('')).toBe('Sem título');
  });

  it('cada parte segue o padrão de número do app', () => {
    expect(cutPartFileName(0)).toBe('01_PARTE_01.mp4');
    expect(cutPartFileName(11)).toBe('12_PARTE_12.mp4');
    expect(cutPartFileName(98)).toBe('99_PARTE_99.mp4');
  });

  it('cada parte do plano traz o nome do arquivo', () => {
    const r = equalCuts(40, 20, 30);
    expect(r.ok && r.parts.map((p) => p.fileName)).toEqual(['01_PARTE_01.mp4', '02_PARTE_02.mp4']);
  });
});

describe('alinhamento aos tempos reais dos quadros', () => {
  // Quadros a 24/s com o primeiro quadro em 0,5 s (o MP4 pode não começar em 0).
  const frames = Array.from({ length: 240 }, (_, k) => 0.5 + k / 24);
  const fim = 0.5 + 10;

  it('cada corte começa no tempo exato de um quadro do arquivo', () => {
    const r = timeCuts(10, [2, 5.5], 24);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const a = alignToFrames(r.parts, frames, fim);
    expect(a.map((p) => [p.trimStart, p.trimEnd])).toEqual([[frames[0], frames[48]], [frames[48], frames[132]], [frames[132], fim]]);
    expect(a.map((p) => p.frames)).toEqual([48, 84, 108]);
  });

  it('o fim de uma parte é o início da parte seguinte: nenhum quadro repete ou falta', () => {
    const r = equalCuts(10, 3, 24);
    if (!r.ok) throw new Error(r.error);
    const a = alignToFrames(r.parts, frames, fim);
    for (let i = 1; i < a.length; i++) expect(a[i].trimStart).toBe(a[i - 1].trimEnd);
    expect(a.reduce((n, p) => n + p.frames, 0)).toBe(240);
  });

  it('com taxa variável, usa o quadro mais próximo do tempo pedido', () => {
    const vfr = [0, 0.04, 0.1, 0.5, 0.52, 1.3, 2];
    const a = alignToFrames([{ index: 0, start: 0, end: 0.45, fileName: 'a' }, { index: 1, start: 0.45, end: 2.5, fileName: 'b' }], vfr, 2.5);
    expect(a[1].trimStart).toBe(0.5);
    expect(a.map((p) => p.frames)).toEqual([3, 4]);
  });

  it('a lista de quadros fora de ordem (quadros B) é ordenada', () => {
    const a = alignToFrames([{ index: 0, start: 0, end: 1, fileName: 'a' }], [0.5, 0, 0.25, 0.75], 1);
    expect(a[0]).toMatchObject({ trimStart: 0, trimEnd: 1, frames: 4 });
  });
});
