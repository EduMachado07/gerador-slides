/* export/queue.js — Fila: várias músicas de uma vez.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { toast } from '../ui/dom.js';
import { fundosEnsurePerm } from '../storage/fundos.js';
import { confirmDialog } from '../ui/dialogs.js';
import { normKey } from '../core/lyrics.js';
import { buildProgramFromSong } from '../core/program.js';
import { folderNameFromTitle } from '../core/filenames.js';
import { fsKnown } from '../ui/exportMarks.js';
import { ensureJSZipLoaded } from './compat.js';
import { FS_OK, fsRender, saveDir } from './folder.js';
import { clearExportResults, exportResults, setExportProgress } from './results.js';
import { runGenerate } from './generate.js';
import { applySongExportCfg, applySongLineEntry, exportCfg } from './exportCfg.js';
import { emitGen } from './genEvents.js';

/* =========================================================================
   v51 — FILA: GERAR VÁRIAS MÚSICAS DE UMA VEZ
   Lista pra marcar → uma música depois da outra, cada uma na SUA subpasta de Slides prontos, com os ajustes dela (mesmo caminho do
   botão Carregar + ▶ Gerar). Nada trava a fila: música com erro é pulada; música sem progresso por muito tempo (vigia) é pulada;
   sem diálogos no meio (permissões são pedidas UMA vez, no clique). Cancelar para a fila toda; os vídeos já prontos ficam.
   Exige a pasta Slides prontos: sem ela os vídeos ficariam na memória (dezenas de vídeos pesam demais).
   ========================================================================= */
export var queueRun = { active:false };
/* Etapa 4 (D-054): marcas e estado de cada música da fila, lidos pelas 2 interfaces (aviso 'queue'). */
export var queueChecked = {};
export var queueStatus = {};
export function setQueueChecked(id, on){ if(queueRun.active) return; queueChecked[id] = !!on; emitGen('queue'); }
export function setQueueAll(on){ if(queueRun.active) return; queueChecked = {}; if(on) (store.state.songs || []).forEach(function(s){ queueChecked[s.id] = queueSongSlides(s) > 0; }); emitGen('queue'); }
store.queueStop = false;
var QUEUE_STALL_DIRECT = 3 * 60 * 1000;     /* sem nenhum progresso por tanto tempo = travou (a gravação manda progresso a cada ~25 ms). Etapa 3: o modo compatível saiu */
export function queueSongSlides(s){ return (s.slides || []).filter(function(sl){ return !sl.semLetra && (sl.lines || []).some(function(l){ return normKey(l.text); }); }).length; }
export function queueSelected(){ return (store.state.songs || []).filter(function(s){ return queueChecked[s.id] && queueSongSlides(s) > 0; }); }
function songUsesPasta(song){ return !!((song.defaultBg && song.defaultBg.type === 'pasta') || (song.slides || []).some(function(sl){ return sl.bg && sl.bg.type === 'pasta'; })); }
export function renderQueueList(){ emitGen('queue'); }
/* mesmo caminho e MESMA ORDEM do botão Carregar: primeiro o programa da música (e todos os slides marcados), só depois os ajustes dela (Claude) e a entrada das linhas — senão esses ajustes são calculados em cima do programa da música anterior */
export function loadSongForExport(song){
  store.program = buildProgramFromSong(song);
  store.exportSel = {}; store.exportSelBlank = true;
  store.exportSelSong = song.id;
  applySongExportCfg(song);
  applySongLineEntry(song);
  emitGen('loadSong', { song: song });
}
/* roda runGenerate vigiando o progresso: sem nenhum sinal por QUEUE_STALL_* → desiste dela e segue (ela não grava mais nada: genTok) */
function runGenerateGuarded(opts){
  return new Promise(function(resolve){
    var done = false, timer = null;
    function fin(v){ if(done) return; done = true; clearInterval(timer); resolve(v); }
    store.exportBeat = Date.now();
    runGenerate(opts).then(fin, function(err){ fin({error: (err && err.message) ? err.message : String(err)}); });
    timer = setInterval(function(){
      var lim = QUEUE_STALL_DIRECT;
      if(Date.now() - store.exportBeat > lim){ store.exportCancel = true; store.genTok++; fin({stalled:true, stalledMin: Math.max(1, Math.round(lim / 60000))}); }
    }, 1000);
  });
}
function queueSleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }

/* Instruções de topo da v51 (eventos e início), na ordem original. */
/** Fila: gera as músicas `sel` (ou as marcadas), uma depois da outra, cada uma na sua subpasta de "Slides prontos". */
export async function runQueue(sel){
  if(queueRun.active) return;
  sel = sel || queueSelected();
  if(!sel.length){ toast('Marque pelo menos uma música na lista.'); return; }
  if(!FS_OK || !saveDir.handle){ toast('Para gerar várias músicas de uma vez, escolha antes a pasta "Slides prontos" (cartão mais abaixo): assim cada vídeo vai direto pro disco, sem pesar na memória.'); return; }
  var pm = 'denied';
  try{ pm = await saveDir.handle.queryPermission({mode:'readwrite'}); if(pm !== 'granted') pm = await saveDir.handle.requestPermission({mode:'readwrite'}); }catch(e){ pm = 'denied'; }
  saveDir.perm = pm; try{ fsRender(); }catch(e){}
  if(pm !== 'granted'){ toast('Sem permissão para gravar na pasta Slides prontos — a fila não começou. Toque em Permitir quando o Chrome perguntar.'); return; }
  var pastaOk = true;
  if(sel.some(songUsesPasta)){ pastaOk = await fundosEnsurePerm(); }
  if(exportCfg.bgOnly){
    var okB = await confirmDialog('Gerar só os fundos?', 'A opção "Só fundo (sem letra)" está marcada: a fila vai gerar só o fundo de cada música, sem letra. Continuar?');
    if(!okB) return;
  }
  queueRun = { active:true }; queueStatus = {}; store.queueStop = false; store.exportCancel = false;
  sel.forEach(function(s){ queueStatus[s.id] = {text:'⏳ na fila'}; });
  emitGen('busy', { busy: true, cancel: true, queue: true });
  clearExportResults();
  renderQueueList();
  var wl = null; try{ if(navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); }catch(e){}      /* não deixa o PC dormir no meio */
  var okN = 0, probN = 0, stopMsg = '';
  try{
    for(var k = 0; k < sel.length; k++){
      var s = sel[k], st = queueStatus[s.id];
      if(store.queueStop){ for(var r = k; r < sel.length; r++) queueStatus[sel[r].id] = {text:'⏹ não gerada (fila cancelada)'}; break; }
      st.text = '▶ gerando…'; renderQueueList();
      var before = exportResults.length, res;
      try{
        loadSongForExport(s);
        if(songUsesPasta(s) && !pastaOk) res = {skip:'sem permissão para ler a pasta dos fundos em vídeo'};
        else res = await runGenerateGuarded({queue:true, labelPrefix:'Música ' + (k + 1) + ' de ' + sel.length + ' · '});
      }catch(err){ res = {error: (err && err.message) ? err.message : String(err)}; }
      var made = exportResults.length - before;
      var good = false;
      if(res.skip) st.text = '⏭ pulada: ' + res.skip;
      else if(res.stalled) st.text = '⚠ travou (sem progresso há ' + res.stalledMin + ' min) — pulei para a próxima' + (made ? ' · ' + made + ' vídeo(s) já gravado(s)' : '');
      else if(res.error) st.text = '⚠ erro: ' + res.error + ' — pulei para a próxima' + (made ? ' · ' + made + ' vídeo(s) já gravado(s)' : '');
      else if(store.queueStop || res.cancelled) st.text = '⏹ cancelada' + (made ? ' · ' + made + ' vídeo(s) gravado(s)' : '');
      else if(made > 0 && made >= res.total){ st.text = '✓ ' + made + ' vídeo' + (made > 1 ? 's' : '') + ' gravado' + (made > 1 ? 's' : '') + ' em "' + folderNameFromTitle(s.title) + '"'; good = true; }
      else if(made > 0) st.text = '⚠ só ' + made + ' de ' + res.total + ' vídeos ficaram prontos (os outros falharam) — gere essa música de novo';
      else st.text = '⚠ nenhum vídeo ficou pronto';
      if(good) okN++; else if(!store.queueStop) probN++;
      if(res.stalled){ await queueSleep(4000); }      /* dá tempo da geração abandonada perceber e soltar o que estava usando */
      store.exportCancel = false;
      renderQueueList();
      if(exportResults.some(function(r2){ return !r2.saved; })){      /* a pasta parou de aceitar gravação: seguir encheria a memória */
        stopMsg = 'A pasta Slides prontos deixou de aceitar gravação — parei a fila para não encher a memória. Os vídeos que não foram gravados estão na lista abaixo, para baixar.';
        for(var r3 = k + 1; r3 < sel.length; r3++) queueStatus[sel[r3].id] = {text:'⏹ não gerada (fila parada)'};
        break;
      }
    }
  } finally {
    try{ if(wl) await wl.release(); }catch(e){}
    queueRun = { active:false }; store.exportCancel = false;
    emitGen('busy', { busy: false, queue: true });
    setExportProgress(0, 0, '');
    fsKnown.folder = null; emitGen('cuesChanged');
    renderQueueList();
  }
  var nSaved = exportResults.filter(function(r4){ return r4.saved; }).length;
  var msg = stopMsg || (store.queueStop ? 'Fila cancelada. ' : 'Fila terminada. ') + okN + ' de ' + sel.length + ' música(s) completa(s)' + (probN ? ', ' + probN + ' com problema (veja acima)' : '') + ' · ' + nSaved + ' vídeo(s) em "' + saveDir.handle.name + '".';
  emitGen('queueNow', { text: msg, done: true });
  toast(msg);
  return { ok: okN, problems: probN, total: sel.length, saved: nSaved, message: msg };
}
/** Baixa os vídeos que ficaram na memória num ZIP (JSZip do unpkg, depois de uma ação do usuário — regra 8). */
export async function downloadZip(){
  var zres = exportResults.filter(function(r){ return r.blob; });
  if(zres.length === 0) return;
  toast('Compactando…');
  try{
    var JSZip = await ensureJSZipLoaded();
    var zip = new JSZip();
    var oneFolder = zres.every(function(r){ return r.folder === zres[0].folder; });
    zres.forEach(function(r){ zip.file((oneFolder ? '' : (r.folder || 'musica') + '/') + r.name, r.blob); });
    var zipBlob = await zip.generateAsync({type:'blob'});
    var url = URL.createObjectURL(zipBlob);
    var a = document.createElement('a');
    a.href = url; a.download = oneFolder ? ((zres[0].folder || 'slides-exportados') + '.zip') : 'slides-exportados.zip';
    document.body.appendChild(a); a.click(); a.remove();
    toast('Zip pronto para baixar.');
  }catch(err){
    toast('Erro ao compactar: ' + err.message);
  }
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupQueue(){
document.getElementById('btnQueueAll').addEventListener('click', function(){ setQueueAll(true); });
document.getElementById('btnQueueNone').addEventListener('click', function(){ setQueueAll(false); });
document.getElementById('btnQueueRun').addEventListener('click', async function(){ await runQueue(); });
document.getElementById('btnDownloadZip').addEventListener('click', async function(){ await downloadZip(); });
}
