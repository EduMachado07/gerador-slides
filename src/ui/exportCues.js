/* ui/exportCues.js — Lista de slides a gerar na aba Exportar.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { esc } from '../core/util.js';
import { findSong, scheduleSave } from '../storage/library.js';
import { LINE_PAUSE_DEFAULT, exportSelActive, renderLineEntryUi, saveLineEntryToSong, selBlankRowOn, selCounts, songOfProgram } from '../export/jobs.js';
import { exportMarks, fsKnownEnsure, markTag } from './exportMarks.js';
import { exportEstimateText } from '../export/estimate.js';

function updateSelUi(){
  var c = selCounts();
  var el = document.getElementById('cueSelCount');
  if(el) el.textContent = c.on === c.total ? 'todos (' + c.total + ')' : c.on + ' de ' + c.total + ' marcados';
  var gen = document.getElementById('btnGenerate');
  if(gen) gen.textContent = exportSelActive() ? '▶ Gerar ' + c.on + ' de ' + c.total + ' vídeos' : '▶ Gerar vídeos';
  var es = document.getElementById('exportEstimate');
  if(es){ var t = ''; try{ t = exportEstimateText(); }catch(e){ t = ''; } es.textContent = t; }
}
var ENTRY_PRESETS = [['', 'Entrada: como a música'], ['junto', 'Entrada: junto'], ['seq:0.4', 'Entrada: em seguida · 0,4 s'], ['seq:0.8', 'Entrada: em seguida · 0,8 s'], ['seq:1.5', 'Entrada: em seguida · 1,5 s'], ['seq:3', 'Entrada: em seguida · 3 s']];
function slideEntryValue(item){
  var o = item.lineEntry;
  if(!o || !o.mode) return '';
  return o.mode === 'junto' ? 'junto' : 'seq:' + o.pauseSec;
}
function entrySelectHtml(item, idx){
  var cur = slideEntryValue(item), opts = ENTRY_PRESETS.slice();
  if(!opts.some(function(p){ return p[0] === cur; })) opts.push([cur, 'Entrada: em seguida · ' + String(item.lineEntry.pauseSec).replace('.', ',') + ' s']);
  return '<select class="cueEntry" data-idx="' + idx + '" aria-label="Entrada das linhas deste slide">' +
    opts.map(function(p){ return '<option value="' + p[0] + '"' + (p[0] === cur ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select>';
}
export function renderExportCueList(){
  var wrap = document.getElementById('exportCueList');
  if(store.program.length === 0){
    wrap.innerHTML = '<div class="emptyState">Carregue uma música para ver os slides aqui.</div>';
    updateSelUi(); renderLineEntryUi();
    return;
  }
  if(store.exportSelSong !== store.program[0].songId){ store.exportSelSong = store.program[0].songId; store.exportSel = {}; store.exportSelBlank = true; }
  fsKnownEnsure(songOfProgram());
  var marks = exportMarks();
  var nChanged = marks ? Object.keys(marks).filter(function(k){ return marks[k] !== 'ok' && marks[k] !== 'pasta'; }).length : 0;
  var scrollTop = wrap.scrollTop;
  var tools = '<div class="cueTools"><b style="font-size:.8rem;">Slides a gerar</b>' +
    '<button class="btn" type="button" data-sel="all">Todos</button>' +
    '<button class="btn" type="button" data-sel="none">Nenhum</button>' +
    (marks ? '<button class="btn" type="button" data-sel="changed"' + (nChanged ? '' : ' disabled') + '>' + (nChanged ? '✏ Só os alterados (' + nChanged + ')' : '✓ Nada alterado') + '</button>' : '') +
    '<span class="statusLine" id="cueSelCount" style="margin:0;"></span></div>';
  wrap.innerHTML = tools + store.program.map(function(item, i){
    var header = item.isFirstOfSong ? '<div class="cueSongHeader">' + esc(item.songTitle) + '</div>' : '';
    var blank = (i === 0 && selBlankRowOn()) ?
      '<label class="cueItem' + (store.exportSelBlank ? '' : ' off') + '" data-blank="1"><input type="checkbox" class="cueSel" data-blank="1"' + (store.exportSelBlank ? ' checked' : '') + '>' +
      '<span class="cueNum">00</span><div class="cueMain"><div class="cueTxt">(slide sem letra no início — fundo da 1ª tela)</div>' + (marks ? '<div class="cueMeta">' + markTag(marks.__blank) + '</div>' : '') + '</div></label>' : '';
    var on = store.exportSel[item.slideId] !== false;
    var preview = item.instrumental ? '(slide sem letra)' : item.lines.map(function(l){ return l.text; }).filter(Boolean).join(' · ');
    var canEntry = !item.noText && item.lines.some(function(l){ return l && l.text; });
    var meta = (marks ? markTag(marks[item.slideId]) : '') + (canEntry ? entrySelectHtml(item, i) : '');
    return header + blank +
      '<label class="cueItem' + (on ? '' : ' off') + '" data-idx="' + i + '">' +
        '<input type="checkbox" class="cueSel" data-idx="' + i + '"' + (on ? ' checked' : '') + '>' +
        '<span class="cueNum">Q' + (i+1) + '</span>' +
        '<div class="cueMain"><div class="cueTxt">' + esc(preview) + '</div>' + (meta ? '<div class="cueMeta">' + meta + '</div>' : '') + '</div>' +
      '</label>';
  }).join('');
  wrap.scrollTop = scrollTop;
  updateSelUi(); renderLineEntryUi();
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupExportCues(){
(function(){
  var wrap = document.getElementById('exportCueList');
  wrap.addEventListener('change', function(e){
    var t = e.target;
    if(!t || !t.classList) return;
    if(t.classList.contains('cueSel')){
      if(t.getAttribute('data-blank')) store.exportSelBlank = t.checked;
      else { var it = store.program[parseInt(t.getAttribute('data-idx'), 10)]; if(it){ if(t.checked) delete store.exportSel[it.slideId]; else store.exportSel[it.slideId] = false; } }
      var row = t.closest('.cueItem'); if(row) row.classList.toggle('off', !t.checked);
      updateSelUi();
    } else if(t.classList.contains('cueEntry')){
      var item = store.program[parseInt(t.getAttribute('data-idx'), 10)]; if(!item) return;
      var song = findSong(item.songId), sl = song && song.slides.find(function(x){ return x.id === item.slideId; });
      var v = t.value, parts = v.split(':');
      var entry = !v ? null : (parts[0] === 'junto' ? { mode: 'junto', pauseSec: 0 } : { mode: 'seq', pauseSec: parseFloat(parts[1]) || LINE_PAUSE_DEFAULT });
      item.lineEntry = entry;
      if(sl){ if(entry) sl.lineEntry = entry; else delete sl.lineEntry; scheduleSave(); }
      renderExportCueList();
    }
  });
  wrap.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('[data-sel]') : null;
    if(!b || b.disabled) return;
    var how = b.getAttribute('data-sel');
    store.exportSel = {};
    if(how === 'none'){ store.program.forEach(function(it){ store.exportSel[it.slideId] = false; }); store.exportSelBlank = false; }
    else if(how === 'changed'){
      var mk = exportMarks() || {};
      store.program.forEach(function(it){ if(mk[it.slideId] === 'ok' || mk[it.slideId] === 'pasta') store.exportSel[it.slideId] = false; });
      store.exportSelBlank = mk.__blank !== 'ok' && mk.__blank !== 'pasta';
    } else store.exportSelBlank = true;
    renderExportCueList();
  });
  ['exportLineEntry', 'exportLinePause'].forEach(function(id){ document.getElementById(id).addEventListener('change', saveLineEntryToSong); });
  ['exportRes', 'exportFps', 'exportHold', 'exportSpeed', 'exportLoop', 'exportLoopSec', 'exportBgOnly', 'exportBlankFirst', 'exportDarken', 'exportSceneSpeed', 'exportSceneQuality'].forEach(function(id){
    var el = document.getElementById(id); if(el) el.addEventListener('change', function(){ renderExportCueList(); });
  });
})();
}
