/* ui/autoBuild.js — Regras do "Montar tudo sozinho": refrão, tamanhos das palavras e fundo intocado.
   Código da v51 (index.html, commit ea122ef). Etapa 4: a parte da tela saiu; o passo Letra usa estas regras (app/services/autoBuild.ts). */
import { normKey } from '../core/lyrics.js';
import { LAYOUT_STYLE, wordKey } from '../core/straightLayout.js';
import { currentPreset } from './suggestions.js';

/* v48 — tamanhos de palavra no refrão (palpite do app, só quando "Montar tudo sozinho"): conectivos pequenos; no máximo UMA palavra grande por linha
   (palavra de tema, senão a mais longa); linha de 1–2 palavras não mexe. Padrão que ele já aprovou: palavra-chave maior, conectivos menores. */
var AUTO_SMALL_WORDS = ['de','da','do','das','dos','na','no','nas','nos','em','e','a','o','as','os','um','uma','que','com','por','pra','para','ao','aos','se','me','te','eu','tu','ele','ela','meu','teu','seu','minha','tua','sua','nem','mas','ou'];
var AUTO_THEME_WORDS = ['jesus','senhor','deus','cristo','rei','santo','espirito','gloria','amor','fe','paz','vida','luz','fogo','terra','ceu','cruz','graca','salvador','yeshua','yahweh','elohim','adonai','aleluia','hosana','louvor','adoracao'];
export function autoSizesForSlide(sl){
  var n = 0;
  if(!sl || sl.semLetra) return 0;
  (sl.lines || []).forEach(function(line){
    if(line.style === 'script' || (line.sz && Object.keys(line.sz).length)) return;
    var words = String(line.text || '').split(' ').filter(function(w){ return w.length > 0; });
    if(words.length < 3) return;
    var keys = words.map(function(w){ return wordKey(w); });
    var map = {}, big = null;
    keys.forEach(function(k){
      if(!k) return;
      if(AUTO_THEME_WORDS.indexOf(k) >= 0 && (big === null || k.length > big.length)) big = k;
    });
    if(big === null) keys.forEach(function(k){ if(k && k.length >= 5 && AUTO_SMALL_WORDS.indexOf(k) < 0 && (big === null || k.length > big.length)) big = k; });
    keys.forEach(function(k){
      if(!k) return;
      if(k === big) map[k] = LAYOUT_STYLE.bigMult;
      else if(AUTO_SMALL_WORDS.indexOf(k) >= 0) map[k] = LAYOUT_STYLE.smallMult;
    });
    if(Object.keys(map).length){ line.sz = map; n++; }
  });
  return n;
}
/* "Montar tudo sozinho": tamanhos por palavra SÓ no refrão (nos outros slides ficam todos iguais; à mão dá em qualquer um) */
export function autoSizesForSong(song){
  var n = 0;
  (song.slides || []).forEach(function(sl){ if(sl.refrao) n += autoSizesForSlide(sl); });
  return n;
}
/* v50 — ⚡ USA os slides que a pessoa já fez. Antes, ele sempre refazia tudo pela letra do campo e os versos apagados voltavam.
   Regra: tem slide com texto e (campo da letra vazio OU os slides parecem ser dessa letra) → usa os slides e aplica por cima só o que ainda não foi decidido à mão
   (refrão por trecho repetido, fundo pelo tema se ainda é o padrão, palavra desfocada, tamanhos do refrão — linhas com tamanho/destaque à mão ficam como estão).
   Os slides não parecem ser da letra do campo (outra música) → pergunta antes de refazer. Saída de emergência: ↻ Refazer do zero. */
export function slidesHaveWork(song){
  return !!(song && (song.slides || []).some(function(sl){ return !sl.semLetra && (sl.lines || []).some(function(l){ return normKey(l.text); }); }));
}
export function slidesMatchLyrics(song, raw){
  var rawN = normKey(raw), tot = 0, hit = 0;
  (song.slides || []).forEach(function(sl){
    if(sl.semLetra) return;
    (sl.lines || []).forEach(function(l){ var k = normKey(l.text); if(!k) return; tot++; if(rawN.indexOf(k) >= 0) hit++; });
  });
  return tot > 0 && hit / tot >= 0.5;
}
export function bgIsUntouched(song){
  var b = song && song.defaultBg;
  if(!b || (song && song.bgAuto === true)) return true;
  return b.type === 'color' && String(b.value).toUpperCase() === '#0B0C10';       /* o fundo com que a música nasce crua */
}
function countOccurrences(hay, needle){
  if(!needle) return 0;
  var n = 0, i = 0;
  while((i = hay.indexOf(needle, i)) >= 0){ n++; i += needle.length; }
  return n;
}
/* marca como refrão (estilo energia + tamanhos + fundo B do preset) os slides cujo texto se repete na letra; respeita quem já tem estilo escolhido à mão */
export function adoptAutoOnSlides(song, rawText){
  var rawN = normKey(rawText || ''), pr = currentPreset(), n = 0;
  var chorusBg = pr && pr.sceneB ? {type:'scene', value: pr.sceneB} : null;
  (song.slides || []).forEach(function(sl){
    if(sl.semLetra || sl.refrao || sl.mood) return;
    var txt = normKey((sl.lines || []).map(function(l){ return l.text; }).join(' '));
    if(!txt) return;
    var repeated = sl.rep > 1 || (rawN && txt.length >= 14 && countOccurrences(rawN, txt) >= 2);
    if(!repeated) return;
    sl.refrao = true; n++;
    if(chorusBg && !sl.bg) sl.bg = JSON.parse(JSON.stringify(chorusBg));
  });
  return n;
}
