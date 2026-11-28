/* ui/genView.js — Aba Exportar da v51: desenha os avisos da geração (Etapa 4, D-054).
   Este código ficava dentro de export/generate.js, results.js, folder.js e queue.js. O comportamento na tela é o mesmo da v51. */
import { store } from '../core/store.js';
import { esc } from '../core/util.js';
import { fmtMB } from '../core/filenames.js';
import { onGen, setGenPreviewHost } from '../export/genEvents.js';
import { exportResults } from '../export/results.js';
import { FS_OK, deleteStale, saveDir } from '../export/folder.js';
import { queueChecked, queueRun, queueSelected, queueSongSlides, queueStatus } from '../export/queue.js';
import { renderExportCueList } from './exportCues.js';
import { renderExportBgNote } from './exportView.js';

function el(id){ return document.getElementById(id); }

function renderResults(){
  var wrap = el('exportResults');
  if(exportResults.length === 0){
    wrap.innerHTML = '<div class="emptyState">Nenhum vídeo gerado ainda.</div>';
    el('btnDownloadZip').disabled = true;
    return;
  }
  wrap.innerHTML = exportResults.map(function(r){
    if(r.saved){
      return '<div class="resultItem">' +
        '<div class="meta grow"><b>✓ '+esc(r.name)+'</b><span>📁 '+esc(r.folder)+' · '+fmtMB(r.size)+'</span></div>' +
      '</div>';
    }
    return '<div class="resultItem">' +
      '<video src="'+r.url+'" muted loop autoplay playsinline></video>' +
      '<div class="meta grow"><b>'+esc(r.name)+'</b><span>'+esc(r.songTitle||'')+'</span></div>' +
      '<a class="btn btn-primary" href="'+r.url+'" download="'+esc(r.name)+'">Baixar</a>' +
    '</div>';
  }).join('');
  el('btnDownloadZip').disabled = !exportResults.some(function(r){ return r.blob; });
}
function renderProgress(d){
  try{ if(d.queue && d.label) el('queueNow').textContent = d.label; }catch(e){}
  var bar = el('exportProgressBar');
  var txt = el('exportProgressText');
  if(d.total <= 0){ bar.style.width = '0%'; txt.textContent = 'Nenhuma exportação em andamento.'; return; }
  bar.style.width = Math.round((d.current/d.total)*100) + '%';
  txt.textContent = d.label;
}
function renderFolder(){
  var st = el('exportFolderStatus'), hint = el('exportFolderHint'), btn = el('btnPickExportFolder');
  if(!st) return;
  if(!FS_OK){
    st.textContent = 'Este navegador não grava direto em pasta — os vídeos ficam na lista abaixo, pra baixar.';
    hint.innerHTML = 'Pra salvar direto numa pasta (uma subpasta por música), use o <b>Chrome ou o Edge no computador</b>.';
    btn.style.display = 'none';
    return;
  }
  btn.style.display = '';
  if(!saveDir.handle){
    st.textContent = 'Nenhuma pasta escolhida — os vídeos ficam na lista abaixo, pra baixar.';
    hint.innerHTML = 'Crie uma pasta chamada <b>Slides prontos</b> (dentro de Documentos, por exemplo) e escolha ela aqui, uma vez só. O Chrome não deixa escolher Documentos, Downloads ou Área de Trabalho direto — tem que ser uma pasta dentro deles. Cada música vira uma subpasta.';
    btn.textContent = '📁 Escolher pasta';
    return;
  }
  st.innerHTML = '✓ Salvando em: <b>' + esc(saveDir.handle.name) + '</b>' + (saveDir.perm === 'granted' ? '' : ' <span style="color:var(--muted);">(o Chrome vai pedir permissão ao tocar em Gerar)</span>');
  hint.innerHTML = 'Cada música vira uma subpasta com o nome que você deu a ela, e cada vídeo é gravado ali assim que fica pronto — sem zip e sem gastar memória.';
  btn.textContent = '📁 Trocar pasta';
}
function renderStale(){
  var box = el('exportStaleBox');
  if(!store.fsStale.length){ box.style.display = 'none'; box.innerHTML = ''; return; }
  var ex = store.fsStale.slice(0,3).map(function(x){ return esc(x.name); }).join(', ') + (store.fsStale.length > 3 ? '…' : '');
  var pastas = {}; store.fsStale.forEach(function(x){ pastas[x.folder] = 1; });
  box.innerHTML = '<b>⚠ Sobraram vídeos antigos na pasta</b>' +
    '<div class="statusLine" style="margin:.35rem 0;">Em <b>' + esc(Object.keys(pastas).join(', ')) + '</b> há ' + store.fsStale.length + ' vídeo(s) de uma geração anterior (' + ex + '). Se você selecionar tudo no Holyrics, eles entram junto.</div>' +
    '<button class="btn btn-danger" id="btnDeleteStale" type="button">🗑 Apagar antigos (' + store.fsStale.length + ')</button>';
  box.style.display = '';
  el('btnDeleteStale').addEventListener('click', deleteStale);
}
function updateQueueCount(){
  var b = el('btnQueueRun'); if(!b) return;
  var n = queueSelected().length;
  b.textContent = '▶ Gerar as marcadas' + (n ? ' (' + n + ')' : '');
  b.disabled = queueRun.active || n === 0;
}
function renderQueue(){
  var wrap = el('queueList'); if(!wrap) return;
  var songs = store.state.songs || [];
  if(!songs.length){ wrap.innerHTML = '<div class="emptyState">Nenhuma música criada ainda.</div>'; updateQueueCount(); return; }
  wrap.innerHTML = songs.map(function(s){
    var n = queueSongSlides(s), st = queueStatus[s.id];
    return '<label style="display:flex;align-items:flex-start;gap:.55rem;padding:.45rem .2rem;border-bottom:1px solid var(--line);' + (n ? '' : 'opacity:.55;') + '">' +
      '<input type="checkbox" data-qid="' + esc(s.id) + '"' + (queueChecked[s.id] && n ? ' checked' : '') + (n && !queueRun.active ? '' : ' disabled') + ' style="margin-top:.2rem;">' +
      '<span style="flex:1;min-width:0;"><b>' + esc(s.title || '(sem título)') + '</b> <span style="color:var(--muted);font-size:.76rem;">· ' + (n ? n + ' slide' + (n > 1 ? 's' : '') : 'sem slides') + '</span>' +
      (st ? '<br><span style="font-size:.78rem;">' + esc(st.text) + '</span>' : '') + '</span></label>';
  }).join('');
  wrap.querySelectorAll('input[data-qid]').forEach(function(cb){
    cb.addEventListener('change', function(){ queueChecked[cb.getAttribute('data-qid')] = cb.checked; updateQueueCount(); });
  });
  updateQueueCount();
}

/* Instruções de topo (Etapa 4): liga os avisos da geração à aba Exportar da v51. */
export function setupGenView(){
setGenPreviewHost(function(opts){
  var canvas = document.createElement('canvas');
  canvas.width = opts.width; canvas.height = opts.height;
  var wrap = el('exportPreviewCanvasWrap');
  wrap.innerHTML = '';
  wrap.appendChild(canvas);
  return canvas;
});
onGen(function(type, d){
  if(type === 'busy'){
    el('btnGenerate').disabled = !!d.busy;
    var cancelBtn = el('btnCancelExport');
    cancelBtn.style.display = d.busy ? '' : 'none';
    if(d.busy) cancelBtn.disabled = false;
    if(d.queue){ el('btnLoadProgram').disabled = !!d.busy; el('exportSourcePick').disabled = !!d.busy; }
  } else if(type === 'cancelling'){
    el('btnCancelExport').disabled = true;
    el('exportProgressText').textContent = d.text;
  } else if(type === 'status'){
    el('exportProgressText').textContent = d.text;
  } else if(type === 'progress') renderProgress(d);
  else if(type === 'previewClear') el('exportPreviewCanvasWrap').innerHTML = '<span style="color:var(--muted);font-size:.85rem;">Aparece aqui durante a geração</span>';
  else if(type === 'cuesChanged'){ try{ renderExportCueList(); }catch(e){} }
  else if(type === 'results') renderResults();
  else if(type === 'folder') renderFolder();
  else if(type === 'stale') renderStale();
  else if(type === 'queue') renderQueue();
  else if(type === 'queueNow') el('queueNow').textContent = d.text;
  else if(type === 'loadSong'){ el('exportSourcePick').value = d.song.id; renderExportCueList(); renderExportBgNote(); }
});
}
