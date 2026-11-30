/* core/program.ts — Programa de exportação: estilo resolvido de cada slide.
   Código da v51 (index.html, commit ea122ef), separado em módulos e convertido para TypeScript na Etapa 1. */
import { SPEED_LEVELS } from './scenes.js';
import { ghostWordOf, lightAdjust, sceneIsLight } from './style.js';
import { splitLineAtPause } from './lyrics.js';
import { MN_STYLE, slideIsEnergy } from './straightLayout.js';
import type { Bg, Line, ProgramItem, Slide, Song } from './types.js';
import { isVAlign } from './verticalAlign.js';

export interface SlideStyle { bg: Bg; anim: string; boldFont: string; scriptFont: string; textColor: string; vel: string; fx: string | null; reveal: string | null }

export function resolveSlideStyle(song: Song, slide: Slide): SlideStyle {
  var bg: Bg = slide.bg || song.defaultBg || {type:'color', value:'#0B0C10'};
  var anim = slide.anim || song.defaultAnim || MN_STYLE.anim;
  var boldFont = song.defaultBoldFont || MN_STYLE.bold;
  var scriptFont = song.defaultScriptFont || MN_STYLE.script;
  var textColor = song.defaultTextColor || MN_STYLE.color;
  var vel: string = (slide.vel && SPEED_LEVELS[slide.vel]) ? slide.vel : ((song.bgSpeed && SPEED_LEVELS[song.bgSpeed]) ? song.bgSpeed : 'slow');
  var fx = slide.fx || song.defaultFx || null, reveal = slide.reveal || song.defaultReveal || null;
  return {bg:bg, anim:anim, boldFont:boldFont, scriptFont:scriptFont, textColor:textColor, vel:vel, fx:fx, reveal:reveal};
}
export function expandLineWithMarkers(line: Line): Line[] {
  if(!line.text || line.text.indexOf('*') === -1) return [line];
  var parts = splitLineAtPause(line.text);
  if(line.sz) parts.forEach(function(p){ p.sz = line.sz; });
  if(line.vl) parts.forEach(function(p){ p.vl = line.vl; });
  return parts;
}
export function expandAllLines(lines: Line[] | undefined): Line[] {
  var result: Line[] = [];
  (lines || []).forEach(function(line){
    expandLineWithMarkers(line).forEach(function(l){ result.push(l); });
  });
  return result;
}
export function buildProgramFromSong(song: Song): ProgramItem[] {
  var prev: { bg: Bg; vel: string } | null = null;
  return song.slides.map(function(slide, i){
    var style = resolveSlideStyle(song, slide);
    if(slide.semLetra && prev){
      // slide sem letra: fica no fundo ANTIGO (o do slide anterior); a troca de fundo só vem junto com a letra
      if(!slide.bg) style.bg = prev.bg;
      if(!slide.vel) style.vel = prev.vel;
    }
    var item: ProgramItem = { slideId: slide.id, songTitle: song.title, songId: song.id, lines: expandAllLines(slide.lines),
      bg: style.bg, anim: style.anim, boldFont: style.boldFont, scriptFont: style.scriptFont, textColor: lightAdjust(style.bg, style.textColor).color as string, lightBg: sceneIsLight(style.bg), ghostWord: ghostWordOf(song), isFirstOfSong: i===0,
      sceneLoops: (SPEED_LEVELS[style.vel] || SPEED_LEVELS.slow).loops,
      layoutMode: song.layoutMode === 'solto' ? 'solto' : 'reto', txtScale: (slide.txtScale || 1) * (song.defaultScale || 1), txtShift: (typeof slide.txtShift === 'number') ? slide.txtShift : null, energy: slideIsEnergy(slide), lineEntry: slide.lineEntry || null };
    if(style.fx && style.fx !== 'nenhum') item.fx = style.fx;          /* v48: efeito da letra (só quando existe) */
    if(style.reveal) item.reveal = style.reveal;                        /* v48: como aparece (palavra | linha | tudo) */
    if(slide.semLetra){ item.noText = true; item.instrumental = true; }
    var vAlign = isVAlign(slide.vAlign) ? slide.vAlign : song.defaultVAlign;          /* Etapa 5 (D-070): o slide vence a música */
    if(vAlign === 'top' || vAlign === 'bottom') item.vAlign = vAlign;   /* Etapa 5 (D-069): só entra no item (e na assinatura do arquivo) fora do centro */
    if(slide.sobrepor && !slide.semLetra) item.overlay = Object.assign({}, slide.sobrepor);       /* v48: só entra no item (e na assinatura do arquivo) quando existe */
    prev = {bg: style.bg, vel: style.vel};
    if(style.bg && style.bg.type === 'colorflow'){
      var info = colorFlowGroupInfo(i, style.bg.value);
      item.colorFlowGroupIndex = info.groupIndex;
      item.colorFlowIsFirstOfGroup = info.isFirstOfGroup;
    }
    return item;
  });
}
export function colorFlowGroupInfo(slideIndexInSong: number, groupSize?: number): { groupIndex: number; isFirstOfGroup: boolean } {
  groupSize = Math.max(1, groupSize || 4);
  var groupIndex = Math.floor(slideIndexInSong / groupSize);
  var isFirstOfGroup = (slideIndexInSong % groupSize === 0) && slideIndexInSong !== 0;
  return { groupIndex: groupIndex, isFirstOfGroup: isFirstOfGroup };
}
