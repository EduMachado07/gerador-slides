/* pwa/install.js — Instalar como app.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { toast } from '../ui/dom.js';

/* ---- instalar como app ---- */
var deferredInstall = null;
function isInstalledApp(){
  try{ return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }catch(e){ return false; }
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupInstall(){
window.addEventListener('beforeinstallprompt', function(ev){
  ev.preventDefault();
  deferredInstall = ev;
  var b = document.getElementById('btnInstallApp');
  if(b && !isInstalledApp()) b.style.display = '';
});
window.addEventListener('appinstalled', function(){
  deferredInstall = null;
  var b = document.getElementById('btnInstallApp');
  if(b) b.style.display = 'none';
  toast('App instalado.');
});
document.getElementById('btnInstallApp').addEventListener('click', function(){
  if(!deferredInstall) return;
  deferredInstall.prompt();
  deferredInstall.userChoice.then(function(){ deferredInstall = null; document.getElementById('btnInstallApp').style.display = 'none'; }).catch(function(){});
});
}
