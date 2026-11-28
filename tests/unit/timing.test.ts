// T1.02 — lineAnimDurationMs e computeLineStartsMs para cada animação e revelação: mesmos tempos da v51.
import { describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import { impl } from '../helpers/impl';

const v51 = loadV51(['lineAnimDurationMs', 'computeLineStartsMs', 'totalDurationMsV2']);
const ANIMS = ['fade', 'slideup', 'zoom', 'foco', 'impacto', 'esquerda', 'typewriter', 'word', 'letras', 'outra'];
const REVEALS = [null, 'palavra', 'linha', 'tudo'];
const TEXTS = ['', 'Uma', 'Duas palavras', 'Três palavras aqui', 'UMA LINHA BEM COMPRIDA COM MUITAS PALAVRAS'];
const LINES = [{ text: 'Primeira linha do slide' }, { text: 'segunda' }, { text: 'terceira linha' }];
const OPTS = [
  {}, { speedMult: 1.3 }, { speedMult: 0.65, staggerMs: 200 }, { seq: true, pauseMs: 800 },
  { seq: true, pauseMs: 0, speedMult: 1.3 }, { staggerMs: 0 }, { msPerChar: 20, msPerWord: 90, fadeDurMs: 300, animDurMs: 500 },
];

describe('T1.02 tempos das animações', () => {
  it('lineAnimDurationMs igual à v51 em todas as combinações', () => {
    for (const a of ANIMS) for (const r of REVEALS) for (const t of TEXTS) for (const o of OPTS) {
      const opts = { ...o, reveal: r };
      expect(impl.lineAnimDurationMs(a, t, opts), `${a}/${r}/${t}`).toBe(v51.lineAnimDurationMs(a, t, opts));
    }
  });

  it('computeLineStartsMs e totalDurationMsV2 iguais à v51', () => {
    for (const a of ANIMS) for (const r of REVEALS) for (const o of OPTS) {
      const opts = { ...o, reveal: r, holdSec: 2 };
      expect(impl.computeLineStartsMs(a, LINES, { ...opts })).toEqual(v51.computeLineStartsMs(a, LINES, { ...opts }));
      expect(impl.totalDurationMsV2(a, LINES, { ...opts })).toBe(v51.totalDurationMsV2(a, LINES, { ...opts }));
    }
  });

  it('palavra gigante: cada palavra começa no seu passo', () => {
    const lines = [0, 2, 1].map((rank) => ({ text: 'X', ov: { rank, stepMs: 1000 } }));
    expect(impl.computeLineStartsMs('fade', lines, { speedMult: 1.5 })).toEqual([0, 3000, 1500]);
    expect(impl.computeLineStartsMs('fade', lines, {})).toEqual(v51.computeLineStartsMs('fade', lines, {}));
  });

  it('valores conhecidos da v51', () => {
    expect(impl.lineAnimDurationMs('fade', 'a b c')).toBe(700);
    expect(impl.lineAnimDurationMs('word', 'a b c')).toBe(2 * 110 + 450);
    expect(impl.lineAnimDurationMs('zoom', 'a b c')).toBe(650 + 2 * 260);
    expect(impl.lineAnimDurationMs('typewriter', 'abcd')).toBe(4 * 32);
    expect(impl.computeLineStartsMs('fade', LINES, {})).toEqual([0, 150, 300]);
  });
});
