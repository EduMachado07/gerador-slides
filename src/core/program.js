/* core/program.js — Programa de exportação: estilo resolvido de cada slide.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { SPEED_LEVELS } from './scenes.js';
import { ghostWordOf, lightAdjust, sceneIsLight } from './style.js';
import { splitLineAtPause } from './lyrics.js';
import { MN_STYLE, slideIsEnergy } from './straightLayout.js';

export function resolveSlideStyle(song, slide){
  var bg = slide.bg || song.defaultBg || {type:'color', value:'#0B0C10'};
  var anim = slide.anim || song.defaultAnim || MN_STYLE.anim;
  var boldFont = song.defaultBoldFont || MN_STYLE.bold;
  var scriptFont = song.defaultScriptFont || MN_STYLE.script;
  var textColor = song.defaultTextColor || MN_STYLE.color;
  var vel = (slide.vel && SPEED_LEVELS[slide.vel]) ? slide.vel : ((song.bgSpeed && SPEED_LEVELS[song.bgSpeed]) ? song.bgSpeed : 'slow');
  var fx = slide.fx || song.defaultFx || null, reveal = slide.reveal || song.defaultReveal || null;
  return {bg:bg, anim:anim, boldFont:boldFont, scriptFont:scriptFont, textColor:textColor, vel:vel, fx:fx, reveal:reveal};
}
export function expandLineWithMarkers(line){
  if(!line.text || line.text.indexOf('*') === -1) return [line];
  var parts = splitLineAtPause(line.text);
  if(line.sz) parts.forEach(function(p){ p.sz = line.sz; });
  if(line.vl) parts.forEach(function(p){ p.vl = line.vl; });
  return parts;
}
export function expandAllLines(lines){
  var result = [];
  (lines || []).forEach(function(line){
    expandLineWithMarkers(line).forEach(function(l){ result.push(l); });
  });
  return result;
}
export function buildProgramFromSong(song){
  var prev = null;
  return song.slides.map(function(slide, i){
    var style = resolveSlideStyle(song, slide);
    if(slide.semLetra && prev){
      // slide sem letra: fica no fundo ANTIGO (o do slide anterior); a troca de fundo só vem junto com a letra
      if(!slide.bg) style.bg = prev.bg;
      if(!slide.vel) style.vel = prev.vel;
    }
    var item = { slideId: slide.id, songTitle: song.title, songId: song.id, lines: expandAllLines(slide.lines),
      bg: style.bg, anim: style.anim, boldFont: style.boldFont, scriptFont: style.scriptFont, textColor: lightAdjust(style.bg, style.textColor).color, lightBg: sceneIsLight(style.bg), ghostWord: ghostWordOf(song), isFirstOfSong: i===0,
      sceneLoops: (SPEED_LEVELS[style.vel] || SPEED_LEVELS.slow).loops,
      layoutMode: song.layoutMode === 'solto' ? 'solto' : 'reto', txtScale: (slide.txtScale || 1) * (song.defaultScale || 1), txtShift: (typeof slide.txtShift === 'number') ? slide.txtShift : null, energy: slideIsEnergy(slide), lineEntry: slide.lineEntry || null };
    if(style.fx && style.fx !== 'nenhum') item.fx = style.fx;          /* v48: efeito da letra (só quando existe) */
    if(style.reveal) item.reveal = style.reveal;                        /* v48: como aparece (palavra | linha | tudo) */
    if(slide.semLetra){ item.noText = true; item.instrumental = true; }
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
export function colorFlowGroupInfo(slideIndexInSong, groupSize){
  groupSize = Math.max(1, groupSize || 4);
  var groupIndex = Math.floor(slideIndexInSong / groupSize);
  var isFirstOfGroup = (slideIndexInSong % groupSize === 0) && slideIndexInSong !== 0;
  return { groupIndex: groupIndex, isFirstOfGroup: isFirstOfGroup };
}
