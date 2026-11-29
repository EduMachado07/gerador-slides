// Testes de paridade do resto de src/core (fontes, estilo, utilidades, programa), antes da conversão para TypeScript.
import { describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import { fixture, fixtureSong } from '../helpers/fixtures';
import * as fonts from '../../src/core/fonts.js';
import * as style from '../../src/core/style.js';
import * as util from '../../src/core/util.js';
import * as program from '../../src/core/program.js';
import * as scenes from '../../src/core/scenes.js';

const v51 = loadV51([
  'findFontDef', 'boldFontDef', 'scriptFontDef', 'BOLD_FONTS', 'SCRIPT_FONTS', 'isBlueDefaultBg', 'sceneIsLight', 'lightAdjust',
  'suggestGhostWord', 'refreshGhost', 'ghostWordOf', 'esc', 'sanitizeFileName', 'stripAccents', 'buildProgramFromSong',
  'resolveSlideStyle', 'colorFlowGroupInfo', 'SCENES', 'SPEED_LEVELS', 'SCENE_ALIAS',
]);

describe('core/fonts', () => {
  it('catálogo e busca iguais à v51', () => {
    expect(fonts.BOLD_FONTS).toEqual(v51.BOLD_FONTS);
    expect(fonts.SCRIPT_FONTS).toEqual(v51.SCRIPT_FONTS);
    for (const k of [undefined, '', 'anton', 'bebas', 'greatvibes', 'nao-existe', 'allura']) {
      expect(fonts.boldFontDef(k)).toEqual(v51.boldFontDef(k));
      expect(fonts.scriptFontDef(k)).toEqual(v51.scriptFontDef(k));
    }
    expect(fonts.boldFontDef('nao-existe').key).toBe('anton');
  });
});

describe('core/scenes', () => {
  it('cenas, velocidades e apelidos iguais à v51', () => {
    expect(scenes.SCENES).toEqual(v51.SCENES);
    expect(scenes.SPEED_LEVELS).toEqual(v51.SPEED_LEVELS);
    expect(scenes.SCENE_ALIAS).toEqual(v51.SCENE_ALIAS);
    expect(Object.keys(scenes.SCENES_BY_KEY)).toHaveLength(17);
  });
});

describe('core/style', () => {
  const BGS: any[] = [null, { type: 'scene', value: 'papel_tinta' }, { type: 'scene', value: 'fumaca_azul' }, { type: 'scene', value: 'fogo_a3' }, { type: 'color', value: '#fff' }];
  it('fundo azul padrão e fundo claro iguais à v51', () => {
    for (const bg of BGS) {
      expect(style.isBlueDefaultBg(bg)).toBe(v51.isBlueDefaultBg(bg));
      expect(style.sceneIsLight(bg)).toBe(v51.sceneIsLight(bg));
      for (const c of ['#f6e6c4', '#F6E6C4', '#ffffff', '', undefined]) expect(style.lightAdjust(bg, c)).toEqual(v51.lightAdjust(bg, c));
    }
    expect(style.lightAdjust({ type: 'scene', value: 'papel_tinta' }, '#f6e6c4').color).toBe('#1d1f27');
  });
  it('palavra-fantasma igual à v51', () => {
    const titulos = ['Porque Ele Vive (Harpa 545)', 'Grande é o Senhor', 'Rei dos reis — Ao vivo', 'A luz / versão 2', 'Oh, quão lindo esse nome é', '', 'De da do'];
    for (const t of titulos) expect(style.suggestGhostWord(t), t).toBe(v51.suggestGhostWord(t));
    for (const sg of [{ title: 'Santo Espírito' }, { title: 'Santo Espírito', ghostAuto: false, ghostWord: 'X' }] as any[]) {
      const a = { ...sg }, b = { ...sg };
      style.refreshGhost(a); v51.refreshGhost(b);
      expect(a).toEqual(b);
    }
    style.refreshGhost(null);
    for (const sg of [null, { ghostOn: false, ghostWord: 'a' }, { ghostOn: true, ghostWord: ' cruz ' }, { ghostOn: true, ghostWord: 'x'.repeat(40) }]) {
      expect(style.ghostWordOf(sg)).toBe(v51.ghostWordOf(sg));
    }
  });
});

describe('core/util', () => {
  it('esc, sanitizeFileName e stripAccents iguais à v51', () => {
    for (const s of ['<a href="x">&</a>', null, undefined, 0, 'Ação ç', '']) {
      expect(util.esc(s)).toBe(v51.esc(s));
      expect(util.sanitizeFileName(s)).toBe(v51.sanitizeFileName(s));
      expect(util.stripAccents(s)).toBe(v51.stripAccents(s));
    }
  });
  it('uid tem o formato da v51 e não repete', () => {
    const ids = new Set(Array.from({ length: 200 }, () => util.uid()));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(id).toMatch(/^id_[0-9a-z]+_[0-9a-z]{1,6}$/);
  });
  it('pickRandom escolhe um item da lista', () => {
    for (let i = 0; i < 20; i++) expect(['a', 'b', 'c']).toContain(util.pickRandom(['a', 'b', 'c']));
  });
});

describe('core/program', () => {
  it('as 20 músicas da biblioteca geram o mesmo programa da v51', () => {
    for (const song of fixture('biblioteca-v51.json').songs) expect(program.buildProgramFromSong(song)).toEqual(v51.buildProgramFromSong(song));
  });
  it('variações de estilo por slide iguais à v51', () => {
    const song = fixtureSong('musica-6-slides.json');
    song.defaultFx = 'contorno'; song.defaultReveal = 'tudo'; song.defaultScale = 1.1; song.layoutMode = 'solto';
    song.defaultTextColor = '#f6e6c4'; song.defaultBg = { type: 'scene', value: 'papel_tinta' }; song.bgSpeed = 'fast';
    song.ghostOn = true; song.ghostWord = 'luz';
    song.slides[0].vel = 'mid'; song.slides[0].fx = 'nenhum'; song.slides[1].sobrepor = { palavra: 'longa' };
    song.slides[2].txtShift = 0.1; song.slides[3].mood = 'calmo'; song.slides[4].mood = 'energia';
    song.slides[5].lineEntry = { mode: 'seq', pauseSec: 1 };
    song.slides.push({ id: 'x1', lines: [], semLetra: true, sobrepor: { palavra: 1 } });
    song.slides.push({ id: 'x2', lines: [{ text: 'cor *viva*', style: 'bold', sz: { cor: 2 }, vl: 1 }], bg: { type: 'colorflow', value: 3 } });
    expect(program.buildProgramFromSong(song)).toEqual(v51.buildProgramFromSong(song));
    for (const sl of song.slides) expect(program.resolveSlideStyle(song, sl)).toEqual(v51.resolveSlideStyle(song, sl));
    for (let i = 0; i < 12; i++) for (const g of [undefined, 0, 1, 3, 4]) expect(program.colorFlowGroupInfo(i, g)).toEqual(v51.colorFlowGroupInfo(i, g));
  });
});
