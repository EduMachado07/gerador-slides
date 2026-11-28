/* core/style.js — Fundo padrão, cor da letra em fundo claro e palavra-fantasma.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { stripAccents } from './util.js';
import { SCENES_BY_KEY } from './scenes.js';
import { MN_STYLE } from './straightLayout.js';

/* =========================================================================
   v38 — FUNDO SUGERIDO PELO TEMA (título + letra)
   Só sugere quando há palavra clara de um tema que existe como cena (fogo, água,
   estrelas/noite, amanhecer/montanha). Sem tema reconhecido: fundo NEUTRO de cores
   (Fluxo de cor), nunca uma cena sorteada com outro tema. Sempre dá pra trocar.
   ========================================================================= */
/* v41 — padrão sem tema = fundo AZUL (sorteia entre os azuis novos); sem WebGL2 cai no fluxo de cor */
export var BLUE_DEFAULTS = ['fumaca_azul','nevoa_azul','redemoinho_azul'];
export function isBlueDefaultBg(bg){ return !!(bg && bg.type === 'scene' && BLUE_DEFAULTS.indexOf(bg.value) >= 0); }
/* Fundo claro (papel): a letra creme padrão troca sozinha para tinta escura; outra cor escolhida à mão é respeitada */
export var LIGHT_INK = '#1d1f27';
export function sceneIsLight(bg){ return !!(bg && bg.type === 'scene' && SCENES_BY_KEY[bg.value] && SCENES_BY_KEY[bg.value].light); }
export function lightAdjust(bg, color){
  var light = sceneIsLight(bg);
  var isDefault = String(color || '').toLowerCase() === String(MN_STYLE.color).toLowerCase();
  return { light: light, color: (light && isDefault) ? LIGHT_INK : color };
}
/* Palavra grande desfocada atrás da letra (sugerida pelo título; liga/desliga e troca no editor) */
export var GHOST_PRIORITY = ['jesus','cristo','senhor','deus','cruz','rei','santo','yeshua'];
export var GHOST_STOP = ('a o as os um uma uns umas de da do das dos e em no na nos nas que se eu tu ele ela eles elas nos voce vos me te lhe meu minha meus minhas teu tua teus tuas seu sua seus suas ao aos com por para pra pro mas ou ate ah oh ai la ja nao sim mais muito muita porque como quando igual ser estar vem vai foi sou es e era sera sobre sob entre pois quem qual onde so tao tudo todo toda').split(' ');
export function suggestGhostWord(title){
  var t = String(title || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  var seg = t.split(/\s[-–—]\s|\//)[0];
  var toks = seg.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  var i, k;
  for(i = 0; i < toks.length; i++){ k = stripAccents(toks[i]).toLowerCase(); if(GHOST_PRIORITY.indexOf(k) >= 0) return toks[i].toUpperCase(); }
  var best = '';
  toks.forEach(function(w){
    var n = stripAccents(w).toLowerCase();
    if(w.length < 3 || GHOST_STOP.indexOf(n) >= 0) return;
    if(w.length > best.length) best = w;
  });
  return best.toUpperCase();
}
export function refreshGhost(song){
  if(!song) return;
  if(song.ghostAuto !== false) song.ghostWord = suggestGhostWord(song.title);
}
export function ghostWordOf(song){
  return (song && song.ghostOn && song.ghostWord) ? String(song.ghostWord).trim().toUpperCase().slice(0, 24) : '';
}
