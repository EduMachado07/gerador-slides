/* ui/nav.js — Troca de abas.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { refreshExportPickers, renderExportBgNote } from './exportView.js';
import { fsKnown } from './exportMarks.js';
import { renderExportCueList } from './exportCues.js';
import { renderQueueList } from '../export/queue.js';

/* =========================================================================
   NAV / VIEW SWITCHING
   ========================================================================= */
export var activeView = 'songs';
export function showView(name){
  activeView = name;
  document.querySelectorAll('.view').forEach(function(v){ v.classList.remove('active'); });
  var target = document.getElementById('view-' + name);
  if(target) target.classList.add('active');
  document.querySelectorAll('nav.tabs button').forEach(function(b){
    b.classList.toggle('active', b.dataset.view === name);
  });
  document.body.classList.toggle('inEditor', name === 'songEditor');     /* v47: sobe o aviso (toast) pra não ficar embaixo do ↶ flutuante */
  if(name === 'export'){ refreshExportPickers(); renderExportBgNote(); fsKnown.folder = null; try{ renderExportCueList(); }catch(e){} try{ renderQueueList(); }catch(e){} }
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupNav(){
document.querySelectorAll('nav.tabs button').forEach(function(b){
  b.addEventListener('click', function(){ showView(b.dataset.view); });
});
}
