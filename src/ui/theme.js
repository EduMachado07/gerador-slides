/* ui/theme.js — Fundo sugerido pelo tema (título e letra).
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { SCENES_BY_KEY } from '../core/scenes.js';
import { SceneGL, neutralBg } from '../render/sceneGL.js';
import { isBlueDefaultBg } from '../core/style.js';
import { FUNDOS_EXT } from '../storage/fundos.js';
import { suggestFundoVideo } from './fundosUi.js';

var THEME_RULES = [
  { tema:'Fogo', def:'fogo_a3',
    groups:[
      {scene:'fogo_a3', words:['fogo','fogos','fogueira','incendio','incendeia','incendiar','arde','arder','ardera','arderei','ardente','ardentes','ardendo','queima','queimar','queimando']},
      {scene:'fogo_b3', words:['brasa','brasas','cinza','cinzas','carvao']}],
    weak:['chama','chamas'] },
  { tema:'Água', def:'agua_lago',
    groups:[
      {scene:'agua_mar', words:['mar','mares','oceano','oceanos','onda','ondas','mare','tempestade','barco','navegar']},
      {scene:'agua_fundo', words:['profundo','profundos','profunda','profundas','profundeza','profundezas','abismo','abismos','mergulho','mergulhar']},
      {scene:'agua_lago', words:['agua','aguas','rio','rios','lago','lagos','chuva','chuvas','fonte','fontes','nascente','correnteza','batismo','batizar','orvalho']}],
    weak:[] },
  { tema:'Estrelas e noite', def:'estrelas_a3',
    groups:[
      {scene:'estrelas_a3', words:['estrela','estrelas','estrelado','estrelada','noite','noites','madrugada','universo','galaxia','firmamento','constelacao','vigilia']},
      {scene:'estrelas_b3', words:['lua','luar']}],
    weak:[] },
  { tema:'Amanhecer', def:'amanhecer_a3',
    groups:[
      {scene:'amanhecer_a3', words:['amanhecer','amanhece','amanheceu','amanhecendo','aurora','alvorada','manha','manhas','sol','raiar','raiou','monte','montes','montanha','montanhas','serra','colina']},
      {scene:'amanhecer_b3', words:['nuvem','nuvens']}],
    weak:['ceu','ceus'] }
];
export function themeTokens(text){
  var out = [];
  String(text || '').toLowerCase().replace(/\*/g,' ').split(/[^a-zà-ÿ]+/).forEach(function(w){
    if(!w) return;
    out.push({orig:w, norm:w.normalize('NFD').replace(/[̀-ͯ]/g,'')});
  });
  return out;
}
function suggestThemeBg(title, lyricsText){
  if(!SceneGL.available()) return null;
  var tTok = themeTokens(title), lTok = themeTokens(lyricsText);
  var res = THEME_RULES.map(function(rule){
    var r = {rule:rule, title:0, lyrics:0, words:[], sceneScore:{}, inTitle:false, inLyrics:false};
    function hit(tok, w, inTitle){
      var group = null;
      for(var g=0; g<rule.groups.length; g++){ if(rule.groups[g].words.indexOf(tok.norm) >= 0){ group = rule.groups[g]; break; } }
      var isWeak = !group && rule.weak.indexOf(tok.norm) >= 0;
      if(!group && !isWeak) return;
      if(isWeak && !inTitle) return;                // palavra ambígua (ex.: "chama"): só vale no título
      if(inTitle){ r.title += 5; r.inTitle = true; } else { r.lyrics += 1; r.inLyrics = true; }
      var sc = group ? group.scene : rule.def;
      r.sceneScore[sc] = (r.sceneScore[sc] || 0) + (inTitle ? 5 : 1);
      if(r.words.indexOf(tok.orig) < 0) r.words.push(tok.orig);
    }
    tTok.forEach(function(t){ hit(t, null, true); });
    lTok.forEach(function(t){ hit(t, null, false); });
    r.total = r.title + r.lyrics;
    return r;
  }).filter(function(r){ return r.total > 0; }).sort(function(a,b){ return b.total - a.total; });
  if(!res.length) return null;
  var top = res[0], second = res[1] ? res[1].total : 0;
  var ok = (top.title > 0 && top.total > second) || (top.lyrics >= 4 && top.total - second >= 2);
  if(!ok) return null;
  var best = top.rule.def, bestScore = -1;
  Object.keys(top.sceneScore).forEach(function(k){ if(top.sceneScore[k] > bestScore){ best = k; bestScore = top.sceneScore[k]; } });
  return { tema: top.rule.tema, total: top.total, scene: best, label: (SCENES_BY_KEY[best] || {}).label || best,
           words: top.words.slice(0,4), where: top.inTitle && top.inLyrics ? 'título e na letra' : (top.inTitle ? 'título' : 'letra') };
}
export function songLyricsText(song){
  var out = [];
  ((song && song.slides) || []).forEach(function(sl){ (sl.lines || []).forEach(function(l){ if(l.text) out.push(l.text); }); });
  return out.join('\n');
}
/* manual=true: botão "Sugerir pelo tema" (sem tema reconhecido, não mexe no fundo atual) */
export function applyThemeToSong(song, title, lyrics, manual){
  var sug = suggestThemeBg(title, lyrics);
  var vsug = suggestFundoVideo(title, lyrics);      /* v49: vídeo da pasta pelo tema (só se a pasta foi escolhida e a opção está ligada) */
  if(vsug && (!sug || vsug.total >= sug.total)){
    song.defaultBg = {type:'pasta', value:vsug.path};
    song.bgNote = 'Fundo em vídeo da sua pasta ("' + vsug.name + '") pelo tema ' + vsug.tema + ': achei ' + vsug.words.map(function(w){ return '"' + w + '"'; }).join(', ') + ' no ' + vsug.where + ' (' + vsug.count + ' vídeo(s) combinam; o app sorteou um). Pode trocar acima ou desligar "usar vídeos da pasta" no cartão 🎬 da aba Músicas.';
    song.bgAuto = !manual;
    return { tema: vsug.tema, scene: null, video: vsug.path, label: 'vídeo "' + vsug.name + '"', words: vsug.words, where: vsug.where };
  }
  if(sug){
    song.defaultBg = {type:'scene', value:sug.scene};
    song.bgNote = 'Fundo sugerido pelo tema ' + sug.tema + ': achei ' + sug.words.map(function(w){ return '"' + w + '"'; }).join(', ') + ' no ' + sug.where + '.';
  } else if(!manual){
    if(!isBlueDefaultBg(song.defaultBg)) song.defaultBg = neutralBg();
    song.bgNote = 'Nenhum tema reconhecido no título nem na letra — usei o fundo padrão azul (' + bgLabelText(song.defaultBg) + ').';
  }
  if(sug || !manual) song.bgAuto = !manual;
  return sug;
}
export function bgLabelText(bg){
  if(!bg) return 'sem fundo';
  if(bg.type === 'scene') return (SCENES_BY_KEY[bg.value] || {}).label || String(bg.value);
  if(bg.type === 'pasta') return 'Vídeo da pasta: ' + (bg.value ? String(bg.value).split('/').pop().replace(FUNDOS_EXT, '') : '(nenhum escolhido)');
  return ({color:'Cor sólida', image:'Imagem', video:'Vídeo', texture:'Textura', colorflow:'Fluxo de cor (neutro)', none:'Preto'})[bg.type] || String(bg.type);
}
