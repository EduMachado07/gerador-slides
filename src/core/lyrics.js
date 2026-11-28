/* core/lyrics.js — Divisão da letra em slides.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { stripAccents, uid } from './util.js';

export function splitLineAtPause(text){
  text = String(text||'').trim();
  if(!text) return [{text:'', style:'bold'}];

  // No marker at all -> the phrase is whole; never guess a split.
  if(text.indexOf('*') === -1){
    return [{text:text, style:'bold'}];
  }

  // *palavra* marks exactly the part(s) that should render in script —
  // works no matter where the highlight falls (start, middle, end, or more than one).
  var result = [];
  var regex = /\*([^*]+)\*/g;
  var lastEnd = 0, m;
  while((m = regex.exec(text)) !== null){
    var before = text.slice(lastEnd, m.index).trim();
    if(before) result.push({text:before, style:'bold'});
    var inner = m[1].trim();
    if(inner) result.push({text:inner, style:'script'});
    lastEnd = regex.lastIndex;
  }
  var after = text.slice(lastEnd).trim();
  if(after) result.push({text:after, style:'bold'});
  if(result.length === 0) return [{text:text.replace(/\*/g,'').trim(), style:'bold'}];
  return result;
}
/* Divide a letra em slides: N versos por slide (padrão 2), sem misturar estrofes
   (estrofe = bloco separado por linha em branco). Repetições idênticas (refrão)
   entram uma vez só quando opt.dedupe; slides repetidos recebem opt.chorusBg. */
export function normKey(txt){
  return stripAccents(String(txt||'')).toLowerCase().replace(/\*/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
}
export function isLyricMarker(line){
  return /^\[[^\]]*\]$/.test(line) ||
    /^(refr[aã]o|coro|verso|estrofe|ponte|intro|pr[eé]-?refr[aã]o|final|solo|instrumental)\s*\d*\s*:?$/i.test(line);
}
export function buildSlidesFromLyrics(raw, opt){
  opt = opt || {};
  var per = Math.max(1, Math.min(4, parseInt(opt.perSlide, 10) || 2));
  var text = String(raw || '').replace(/\r\n?/g, '\n');
  var stanzas = text.split(/\n[ \t]*\n+/).map(function(block){
    return block.split('\n').map(function(l){ return l.trim(); }).filter(function(l){ return l.length > 0 && !isLyricMarker(l); });
  }).filter(function(a){ return a.length > 0; });
  if(stanzas.length && /^paroles de la chanson/i.test(stanzas[0][0])){
    stanzas[0].shift();
    if(!stanzas[0].length) stanzas.shift();
  }
  var groups = [];
  stanzas.forEach(function(st){
    for(var i = 0; i < st.length; i += per){ groups.push(st.slice(i, i + per)); }
  });
  var count = {};
  var keys = groups.map(function(g){ var k = normKey(g.join(' ')); count[k] = (count[k] || 0) + 1; return k; });
  var seen = {}, slides = [];
  groups.forEach(function(g, gi){
    var k = keys[gi];
    if(opt.dedupe && seen[k]) return;
    seen[k] = true;
    var lines = [];
    g.forEach(function(v){ splitLineAtPause(v).forEach(function(l){ lines.push(l); }); });
    var bg = (count[k] > 1 && opt.chorusBg) ? JSON.parse(JSON.stringify(opt.chorusBg)) : null;
    var sld = { id: uid(), lines: lines, bg: bg, anim: null };
    if(count[k] > 1){ if(opt.noChorusFlag) sld.rep = count[k]; else sld.refrao = true; }     /* v48: separar à mão só anota "repetido N×" (fato); o refrão ⚡ é do botão automático */
    slides.push(sld);
  });
  return slides;
}
