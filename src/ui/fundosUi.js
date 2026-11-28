/* ui/fundosUi.js — Pasta de fundos em vídeo: cartão, seletor e sugestão pelo tema.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { esc, pickRandom } from '../core/util.js';
import { toast } from './dom.js';
import { themeTokens } from './theme.js';
import { FUNDOS_TAGS, fundos, fundosChooseFolder, fundosEnergyOf, fundosEnsurePerm, fundosEntryByPath, fundosFilter, fundosForget, fundosLabel, fundosQueueThumb, fundosRescan, fundosTagsOf } from '../storage/fundos.js';
import { dbSet } from '../storage/db.js';
import { renderBgControl } from './bgControl.js';
import { FS_OK } from '../export/folder.js';

/* ---- cartão na aba Músicas ---- */
export function fundosRenderCard(){
  var box = document.getElementById('fundosCard');
  if(!box) return;
  var st = document.getElementById('fundosStatus'), hint = document.getElementById('fundosHint');
  var bPick = document.getElementById('btnFundosPick'), bPerm = document.getElementById('btnFundosPerm'),
      bScan = document.getElementById('btnFundosRescan'), bForget = document.getElementById('btnFundosForget'),
      auto = document.getElementById('fundosAutoWrap'), chk = document.getElementById('fundosAutoChk');
  var ok = (typeof FS_OK !== 'undefined' && FS_OK);
  [bPerm, bScan, bForget, auto].forEach(function(b){ b.style.display = 'none'; });
  bPick.style.display = ok ? '' : 'none';
  if(!ok){
    st.textContent = 'Usar uma pasta de vídeos só funciona no Chrome ou no Edge, no computador.';
    hint.style.display = 'none';
    return;
  }
  hint.style.display = '';
  if(!fundos.handle){
    st.textContent = 'Nenhuma pasta escolhida.';
    hint.innerHTML = 'Escolha <b>uma vez</b> a pasta onde estão seus vídeos de fundo (por exemplo o pacote que você comprou). O app só guarda o <b>endereço</b> da pasta e miniaturas pequenas — os vídeos ficam no computador e não pesam no app. O Chrome não deixa escolher <i>Downloads</i>, <i>Documentos</i> ou <i>Área de Trabalho</i> direto: coloque os vídeos numa <b>subpasta</b> e escolha ela.';
    bPick.textContent = '📂 Escolher pasta dos fundos';
    return;
  }
  var tagged = fundos.index.filter(function(e){ return !!FUNDOS_TAGS[e.k]; }).length;
  st.innerHTML = fundos.busy ? 'Lendo a pasta <b>' + esc(fundos.handle.name) + '</b>…'
    : '✓ Pasta: <b>' + esc(fundos.handle.name) + '</b> — ' + fundos.index.length + ' vídeo(s)' + (tagged ? ', ' + tagged + ' com tema conhecido' : '') +
      (fundos.perm === 'granted' ? '' : ' <span style="color:var(--gold);">(o Chrome precisa da sua permissão pra ler)</span>');
  hint.innerHTML = 'Em <b>Editar música → Fundo → Vídeos da pasta</b> você escolhe à mão (com filtro por tema). O ⚡ <i>Montar tudo sozinho</i> e o 🎨 <i>Sugerir pelo tema</i> também podem escolher um vídeo da pasta pelo tema do título/da letra — você sempre pode trocar.';
  bPick.textContent = '📂 Trocar pasta';
  bScan.style.display = ''; bForget.style.display = '';
  if(fundos.perm !== 'granted') bPerm.style.display = '';
  auto.style.display = ''; chk.checked = !!fundos.auto;
}
/* ---- seletor (dentro de "Fundo" da música / do slide) ---- */
function fundosFiltered(){
  var q = fundosFilter.q.trim().toLowerCase();
  return fundos.index.filter(function(e){
    var tags = fundosTagsOf(e);
    if(fundosFilter.tag && tags.indexOf(fundosFilter.tag) < 0) return false;
    if(fundosFilter.h && fundosEnergyOf(e) !== fundosFilter.h) return false;
    if(q){
      var hay = (e.n + ' ' + tags.join(' ')).toLowerCase();
      if(hay.indexOf(q) < 0) return false;
    }
    return true;
  });
}
export function fundosRenderPicker(container, bg, onChange){
  var again = function(){ renderBgControl(container, bg, onChange); };
  var box = document.createElement('div');
  box.className = 'stack'; box.style.width = '100%';
  container.appendChild(box);
  if(typeof FS_OK === 'undefined' || !FS_OK){
    box.innerHTML = '<span class="statusLine" style="margin:0;">Usar uma pasta de vídeos só funciona no Chrome ou no Edge, no computador.</span>';
    return;
  }
  if(!fundos.handle){
    var m = document.createElement('span'); m.className = 'statusLine'; m.style.margin = '0';
    m.textContent = 'Você ainda não escolheu a pasta dos seus vídeos de fundo. Escolha uma vez (uma subpasta com os vídeos; o Chrome bloqueia Downloads/Documentos direto).';
    var pb = document.createElement('button'); pb.type = 'button'; pb.className = 'btn btn-primary'; pb.textContent = '📂 Escolher pasta dos fundos';
    pb.addEventListener('click', function(){ fundosChooseFolder().then(again); });
    box.appendChild(m); box.appendChild(pb);
    return;
  }
  var head = document.createElement('div'); head.className = 'statusLine'; head.style.margin = '0';
  var cur = bg.value ? fundosEntryByPath(bg.value) : null;
  head.innerHTML = bg.value
    ? ('Fundo escolhido: <b>' + esc(fundosLabel(cur) || String(bg.value)) + '</b>' + (cur ? '' : ' <span style="color:var(--gold);">— não está na lista da pasta (foi movido? toque em 🔄 Reler pasta na aba Músicas)</span>'))
    : 'Nenhum vídeo escolhido ainda. Toque em um abaixo.';
  box.appendChild(head);
  if(fundos.perm !== 'granted'){
    var pr = document.createElement('button'); pr.type = 'button'; pr.className = 'btn btn-ghost'; pr.textContent = '🔓 Permitir ler a pasta (' + fundos.handle.name + ')';
    pr.addEventListener('click', function(){ fundosEnsurePerm().then(again); });
    box.appendChild(pr);
  }
  if(!fundos.index.length){
    var em = document.createElement('span'); em.className = 'statusLine'; em.style.margin = '0';
    em.textContent = 'A lista de vídeos está vazia. Toque em 🔄 Reler pasta no cartão 🎬 da aba Músicas.';
    box.appendChild(em);
    return;
  }
  /* filtros */
  var frow = document.createElement('div'); frow.className = 'row wrap';
  var qi = document.createElement('input'); qi.type = 'text'; qi.placeholder = 'Filtrar por nome ou tema (cruz, mar, luz…)'; qi.value = fundosFilter.q;
  qi.style.cssText = 'flex:1 1 12rem;min-width:0;';
  var rnd = document.createElement('button'); rnd.type = 'button'; rnd.className = 'btn btn-ghost'; rnd.textContent = '🎲 Sortear destes';
  frow.appendChild(qi); frow.appendChild(rnd);
  box.appendChild(frow);
  var chips = document.createElement('div'); chips.className = 'row wrap';
  box.appendChild(chips);
  var grid = document.createElement('div'); grid.className = 'sceneGrid';
  box.appendChild(grid);
  var count = document.createElement('div'); count.className = 'statusLine'; count.style.margin = '0';
  box.appendChild(count);

  var tagCount = {};
  fundos.index.forEach(function(e){ fundosTagsOf(e).forEach(function(t){ tagCount[t] = (tagCount[t] || 0) + 1; }); });
  var tagList = Object.keys(tagCount).sort(function(a, b){ return tagCount[b] - tagCount[a] || a.localeCompare(b); }).slice(0, 16);
  function chip(label, active, fn){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'segBtn' + (active ? ' active' : ''); b.textContent = label;
    b.addEventListener('click', fn); chips.appendChild(b);
  }
  function drawChips(){
    chips.innerHTML = '';
    chip('Todos', !fundosFilter.tag && !fundosFilter.h, function(){ fundosFilter.tag = ''; fundosFilter.h = ''; paint(); });
    tagList.forEach(function(t){ chip(t + ' (' + tagCount[t] + ')', fundosFilter.tag === t, function(){ fundosFilter.tag = (fundosFilter.tag === t) ? '' : t; paint(); }); });
    [['calmo', 'calmo'], ['medio', 'médio'], ['animado', 'animado']].forEach(function(p){
      chip('⚡ ' + p[1], fundosFilter.h === p[0], function(){ fundosFilter.h = (fundosFilter.h === p[0]) ? '' : p[0]; paint(); });
    });
  }
  function paint(){
    drawChips();
    var list = fundosFiltered();
    grid.innerHTML = '';
    count.textContent = list.length + ' de ' + fundos.index.length + ' vídeo(s). Os vídeos de 30 s entram em loop sem emenda (os 2 primeiros segundos de cada slide fazem uma dissolução suave com o trecho que viria depois do fim).';
    list.forEach(function(e){
      var card = document.createElement('button'); card.type = 'button';
      card.className = 'sceneCard' + (bg.value === e.p ? ' active' : '');
      var tags = fundosTagsOf(e), en = fundosEnergyOf(e);
      card.innerHTML = '<div class="fundoThumb"><span>carregando…</span></div><span>' + esc(fundosLabel(e)) + (tags.length ? '<br><small>' + esc(tags.slice(0, 3).join(' · ')) + (en ? ' · ' + esc(en) : '') + '</small>' : '') + '</span>';
      card.addEventListener('click', function(){ onChange({type:'pasta', value:e.p}); });
      grid.appendChild(card);
      fundosQueueThumb(e, function(){ return card.isConnected; }, function(d){
        var holder = card.querySelector('.fundoThumb');
        if(!holder) return;
        if(d){ holder.innerHTML = '<img alt="" src="' + d + '">'; }
        else { holder.firstChild.textContent = 'sem miniatura'; }
      });
    });
  }
  qi.addEventListener('input', function(){ fundosFilter.q = qi.value; paint(); });
  rnd.addEventListener('click', function(){
    var list = fundosFiltered();
    if(!list.length){ toast('Nenhum vídeo nesse filtro.'); return; }
    onChange({type:'pasta', value:pickRandom(list).p});
  });
  paint();
}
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

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupFundosUi(){
(function(){
  var b = document.getElementById('btnFundosPick');
  if(!b) return;
  b.addEventListener('click', function(){ fundosChooseFolder(); });
  document.getElementById('btnFundosPerm').addEventListener('click', function(){ fundosEnsurePerm(); });
  document.getElementById('btnFundosRescan').addEventListener('click', function(){ fundosRescan(); });
  document.getElementById('btnFundosForget').addEventListener('click', function(){ fundosForget(); });
  document.getElementById('fundosAutoChk').addEventListener('change', function(e){
    fundos.auto = !!e.target.checked;
    dbSet('fundosAuto', fundos.auto).catch(function(){});
  });
})();
}
