/* integrations/images/query.js — Busca de imagem: palavras-chave e tradução para o inglês.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../../core/store.js';
import { stripAccents } from '../../core/util.js';

var PT_STOPWORDS = new Set([
  'a','o','as','os','de','da','do','das','dos','em','no','na','nos','nas','num','numa','nesta','neste','nessa','nesse',
  'um','uma','uns','umas','e','ou','que','se','sua','seu','suas','seus','me','te','lhe','lhes','vos',
  'com','sem','por','para','pra','pro','sobre','entre','ate','como','mais','menos','muito','muita','muitos','muitas',
  'ja','so','tao','esta','esse','essa','este','isso','isto','aquele','aquela','aquilo',
  'minha','meu','minhas','meus','tua','teu','tuas','teus','nossa','nosso','nossas','nossos',
  'nao','sim','vai','vou','vamos','ser','estar','tem','ter','vem','vim','foi','era','sao','ha','la','ali','aqui',
  'quando','onde','porque','pois','mas','sera','serao','eu','tu','ele','ela','eles','elas','voces','todo','toda','todos','todas',
  'ao','aos','pelo','pela','pelos','pelas'
]);
var PT_EN_WORSHIP_DICT = {
  'deus':'god','senhor':'lord','jesus':'jesus','cristo':'christ','espirito':'spirit','santo':'holy','santa':'holy',
  'ceu':'heaven','ceus':'sky','terra':'earth','monte':'mountain','montanha':'mountain','montanhas':'mountains','montes':'mountains',
  'luz':'light','trevas':'darkness','escuridao':'darkness','sol':'sun','lua':'moon','estrela':'star','estrelas':'stars',
  'amor':'love','gloria':'glory','graca':'grace','misericordia':'mercy',
  'cruz':'cross','sangue':'blood','coracao':'heart','alma':'soul','vida':'life','morte':'death',
  'ressurreicao':'resurrection','rei':'king','reinar':'reign','reinara':'reign','reino':'kingdom','trono':'throne','coroa':'crown',
  'fe':'faith','esperanca':'hope','paz':'peace','alegria':'joy','gozo':'joy',
  'adoracao':'worship','louvor':'praise','louvar':'praise','oracao':'prayer','igreja':'church',
  'agua':'water','fogo':'fire','vento':'wind','mar':'sea','oceano':'ocean','rio':'river','vale':'valley','deserto':'desert',
  'rocha':'rock','fortaleza':'fortress','refugio':'refuge','pastor':'shepherd','ovelha':'sheep','ovelhas':'sheep','cordeiro':'lamb',
  'pomba':'dove','noiva':'bride','noivo':'groom','casamento':'wedding',
  'manha':'morning','noite':'night','meia':'midnight','aurora':'dawn','amanhecer':'dawn',
  'batalha':'battle','vitoria':'victory','liberdade':'freedom','correntes':'chains','lagrimas':'tears',
  'cura':'healing','milagre':'miracle','anjo':'angel','anjos':'angels','filho':'son','homem':'man',
  'nuvem':'cloud','nuvens':'clouds','tempestade':'storm','chuva':'rain',
  'floresta':'forest','arvore':'tree','flor':'flower','flores':'flowers','campo':'field','campos':'fields','jardim':'garden',
  'caminho':'path','porta':'door','templo':'temple','altar':'altar','santuario':'sanctuary',
  'poder':'power','majestade':'majesty','eternidade':'eternity','eterno':'eternal','eterna':'eternal',
  'salvacao':'salvation','redencao':'redemption','perdao':'forgiveness','encontrara':'discovery','oleo':'oil','lampada':'lamp'
};
function extractSearchKeywords(rawText, maxWords){
  maxWords = maxWords || 6;
  var rawWords = String(rawText||'').toLowerCase().split(/[^a-zà-ú]+/i).filter(function(w){ return w.length > 1; });
  var translated = [];
  var seen = {};
  rawWords.forEach(function(w){
    var norm = stripAccents(w);
    if(PT_STOPWORDS.has(norm)) return;
    var en = PT_EN_WORSHIP_DICT[norm];
    if(en && !seen[en]){ translated.push(en); seen[en] = true; }
  });
  if(translated.length === 0){
    var fallback = rawWords.filter(function(w){
      var norm = stripAccents(w);
      return !PT_STOPWORDS.has(norm) && w.length > 3;
    }).sort(function(a,b){ return b.length - a.length; }).slice(0,3);
    translated = fallback;
  }
  return translated.slice(0, maxWords);
}
export function buildSuggestedQuery(indices){
  var texts = indices.slice().sort(function(a,b){return a-b;}).map(function(idx){
    var sl = store.editingSong.slides[idx];
    return sl.lines.map(function(l){ return l.text; }).join(' ');
  }).join(' ');
  var keywords = extractSearchKeywords(texts, 6);
  return keywords.concat(['christian','worship','background']).join(' ');
}
