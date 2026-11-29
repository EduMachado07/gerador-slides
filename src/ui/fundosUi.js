/* ui/fundosUi.js — Sugestão de vídeo da pasta de fundos pelo tema (título e letra).
   Código da v51 (index.html, commit ea122ef). Etapa 4: o cartão e o seletor da pasta estão na interface nova. */
import { pickRandom } from '../core/util.js';
import { themeTokens } from './theme.js';
import { fundos, fundosLabel, fundosTagsOf } from '../storage/fundos.js';

/* ---- ⚡/🎨: sugestão de vídeo da pasta pelo tema (título 5 pts por palavra; letra 1 pt; mesma regra de aceitação das cenas) ---- */
var FUNDO_THEMES = [
  {tema:'Cruz', tags:['cruz','sexta-santa'], words:['cruz','cruzes','calvario','crucificado','crucificou','crucificacao','crucifixo','golgota'], weak:['sangue']},
  {tema:'Ressurreição', tags:['ressurreicao','pascoa'], words:['ressuscitou','ressurreicao','ressurreto','ressuscitar','tumulo','sepulcro','pascoa'], weak:['vive','vivo']},
  {tema:'Sexta-feira santa', tags:['sexta-santa','coroa-de-espinhos','cruz'], words:['espinhos','espinho','cordeiro','sacrificio','paixao','flagelado'], weak:[]},
  {tema:'Natal', tags:['natal','manjedoura','estrela'], words:['natal','belem','manjedoura','menino','presepio'], weak:['nasceu']},
  {tema:'Espírito Santo', tags:['espirito-santo','pomba'], words:['pomba','consolador','pentecostes'], weak:['espirito']},
  {tema:'Oração', tags:['oracao'], words:['oracao','oracoes','orar','joelhos','clamor','clamo','clamar','intercessao'], weak:[]},
  {tema:'Louvor e adoração', tags:['louvor','adoracao','maos'], words:['adoracao','adorar','adoro','adoramos','adorador','louvor','louvar','louvo','louvamos','aleluia'], weak:[]},
  {tema:'Celebração', tags:['celebracao','fogos','festa'], words:['celebrar','celebracao','festa','vitoria','venceu','vencedor','alegria','pular','danca','dancar'], weak:[]},
  {tema:'Mar', tags:['mar'], words:['mar','mares','oceano','oceanos','onda','ondas','tempestade','barco','navegar','aguas'], weak:[]},
  {tema:'Montanha', tags:['montanha','aereo'], words:['monte','montes','montanha','montanhas','serra','pico'], weak:['vale']},
  {tema:'Lago e rio', tags:['lago'], words:['lago','rio','rios','riacho','fonte','nascente'], weak:['agua']},
  {tema:'Natureza', tags:['natureza','floresta','flores','trigo','arvore'], words:['campo','campos','floresta','arvore','arvores','flor','flores','jardim','vinha','semente','colheita','trigo','pastos','verdes'], weak:[]},
  {tema:'Noite e estrelas', tags:['noite','estrela','estrelas','vagalumes'], words:['noite','noites','estrela','estrelas','lua','madrugada','escuridao'], weak:['ceu']},
  {tema:'Fogo', tags:['fogo'], words:['fogo','fogueira','arde','arder','ardera','ardente','brasa','brasas','chamas','incendeia'], weak:['chama']},
  {tema:'Caminho', tags:['caminho','floresta'], words:['caminho','caminhos','caminhar','caminhada','jornada','estrada','trilha'], weak:[]},
  {tema:'Ceia', tags:['ceia','comunhao'], words:['ceia','comunhao','pao','vinho'], weak:[]},
  {tema:'Luz', tags:['luz'], words:['luz','luzes','brilha','brilhar','brilho','resplandece','clareia','amanhecer','alvorada'], weak:[]},
  {tema:'Jesus', tags:['jesus'], words:[], weak:['jesus','cristo','yeshua','nazareno']},
  {tema:'Palavra', tags:['palavra','biblia'], words:['biblia','escrituras','escritura'], weak:['palavra']},
  {tema:'Entrada em Jerusalém', tags:['domingo-de-ramos','jerusalem'], words:['hosana','jerusalem','ramos','jumentinho'], weak:[]},
  {tema:'Universo', tags:['espaco','estrelas'], words:['universo','galaxia','cosmos','planeta','espaco'], weak:[]}
];
export function suggestFundoVideo(title, lyricsText){
  if(!fundos.auto || !fundos.handle) return null;
  var tagged = fundos.index.filter(function(e){ return fundosTagsOf(e).length > 0; });
  if(!tagged.length) return null;
  var tTok = themeTokens(title), lTok = themeTokens(lyricsText);
  var res = FUNDO_THEMES.map(function(th){
    var r = {th:th, title:0, lyrics:0, words:[], inTitle:false, inLyrics:false};
    function hit(tok, inTitle){
      var isStrong = th.words.indexOf(tok.norm) >= 0, isWeak = th.weak.indexOf(tok.norm) >= 0;
      if(!isStrong && !isWeak) return;
      if(isWeak && !inTitle) return;              /* palavra ambígua: só vale no título */
      if(inTitle){ r.title += 5; r.inTitle = true; } else { r.lyrics += 1; r.inLyrics = true; }
      if(r.words.indexOf(tok.orig) < 0) r.words.push(tok.orig);
    }
    tTok.forEach(function(t){ hit(t, true); });
    lTok.forEach(function(t){ hit(t, false); });
    r.total = r.title + r.lyrics;
    return r;
  }).filter(function(r){ return r.total > 0; }).sort(function(a, b){ return b.total - a.total; });
  if(!res.length) return null;
  var top = res[0], second = res[1] ? res[1].total : 0;
  var ok = (top.title > 0 && top.total > second) || (top.lyrics >= 4 && top.total - second >= 2);
  if(!ok) return null;
  var best = 0, cands = [];
  tagged.forEach(function(e){
    var ov = fundosTagsOf(e).filter(function(t){ return top.th.tags.indexOf(t) >= 0; }).length;
    if(ov > best){ best = ov; cands = [e]; } else if(ov === best && ov > 0){ cands.push(e); }
  });
  if(!cands.length) return null;
  var pick = pickRandom(cands);
  return { tema: top.th.tema, path: pick.p, name: fundosLabel(pick), words: top.words.slice(0, 4), total: top.total, count: cands.length,
           where: top.inTitle && top.inLyrics ? 'título e na letra' : (top.inTitle ? 'título' : 'letra') };
}
