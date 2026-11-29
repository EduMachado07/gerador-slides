// T1.03 — buildSlidesFromLyrics com marcadores, pausas e linhas vazias: mesmos slides da v51.
import { describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import { impl } from '../helpers/impl';
import { normalizeIds } from '../helpers/fixtures';

const v51 = loadV51(['buildSlidesFromLyrics', 'splitLineAtPause']);

const LETRAS: Record<string, string> = {
  simples: 'Linha um\nLinha dois\nLinha três\nLinha quatro',
  estrofes: 'A primeira estrofe\ncom duas linhas\n\n\nA segunda estrofe\ntem três linhas\nnesta parte\n\n  \nfim',
  marcadores: '[Verso 1]\nO sol nasce no *monte*\nE a *brisa* vem\n\nRefrão:\nCanta comigo\ncanta *agora*\n\n[Refrão]\nCanta comigo\ncanta *agora*\n\nPonte 2\nUma ponte curta\n\nInstrumental\n\nPré-refrão\nQuase lá',
  crlf: 'Linha com CRLF\r\nOutra linha\r\n\r\nNova estrofe\rFinal com CR',
  pausas: 'Palavra *destacada* no meio\n*Começo* destacado\nFim *destacado*\n*Dois* e *três*\nSem fechar *aqui\n**',
  paroles: 'Paroles de la chanson Teste\nLinha real um\nLinha real dois',
  parolesSozinha: 'Paroles de la chanson Teste\n\nEstrofe depois',
  refraoRepetido: 'Coro\nRepete isto\nduas vezes\n\nVerso\nalgo novo\n\nCoro\nRepete isto\nduas vezes\n\nREPETE ISTO\nDuas Vezes!',
  vazia: '',
  soEspacos: ' \n\n \t \n',
};
const OPTS = [
  {}, { perSlide: 1 }, { perSlide: 3 }, { perSlide: 4 }, { perSlide: 9 }, { perSlide: '0' },
  { dedupe: true }, { chorusBg: { type: 'scene', value: 'fogo_b3' } }, { dedupe: true, chorusBg: { type: 'color', value: '#123456' } },
  { noChorusFlag: true }, { noChorusFlag: true, chorusBg: null, perSlide: 2 },
];

describe('T1.03 buildSlidesFromLyrics', () => {
  for (const [nome, letra] of Object.entries(LETRAS)) {
    it(`"${nome}" igual à v51 em todas as opções`, () => {
      for (const o of OPTS) {
        expect(normalizeIds(impl.buildSlidesFromLyrics(letra, { ...o })), JSON.stringify(o)).toEqual(normalizeIds(v51.buildSlidesFromLyrics(letra, { ...o })));
      }
    });
  }

  it('não mistura estrofes e descarta marcadores', () => {
    const slides = impl.buildSlidesFromLyrics(LETRAS.marcadores, { perSlide: 4 });
    const texts = slides.map((s: any) => s.lines.map((l: any) => l.text).join(' / '));
    expect(texts).toEqual(['O sol nasce no / monte / E a / brisa / vem', 'Canta comigo / canta / agora', 'Canta comigo / canta / agora', 'Uma ponte curta', 'Quase lá']);
    expect(slides[1].refrao).toBe(true);
  });

  it('*palavra* vira linha em script', () => {
    expect(impl.splitLineAtPause('Palavra *destacada* no meio')).toEqual([
      { text: 'Palavra', style: 'bold' }, { text: 'destacada', style: 'script' }, { text: 'no meio', style: 'bold' },
    ]);
    for (const t of LETRAS.pausas.split('\n')) expect(impl.splitLineAtPause(t)).toEqual(v51.splitLineAtPause(t));
  });
});
