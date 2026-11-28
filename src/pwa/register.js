/* pwa/register.js — Service worker e aviso de nova versão.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { toast } from '../ui/dom.js';
import { refreshDataCard, swState } from '../ui/dataCard.js';

/* ---- offline + aviso de nova versão (service worker: sw.js, na mesma pasta) ---- */
function showUpdateBar(){
  var b = document.getElementById('updateBar');
  if(b) b.classList.add('show');
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupRegister(){
document.getElementById('btnUpdateLater').addEventListener('click', function(){
  document.getElementById('updateBar').classList.remove('show');
});
document.getElementById('btnUpdateNow').addEventListener('click', function(){
  var gen = document.getElementById('btnGenerate');
  if(gen && gen.disabled){ toast('Espere terminar a geração dos vídeos antes de atualizar.'); return; }
  location.reload();
});
(function(){
  if(!('serviceWorker' in navigator)) return;
  if(!(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;   /* arquivo aberto do disco: sem service worker */
  swState.controlled = !!navigator.serviceWorker.controller;
  var hadController = swState.controlled;
  navigator.serviceWorker.addEventListener('controllerchange', function(){
    if(hadController){ showUpdateBar(); }                                  /* chegou versão nova: só avisa, não recarrega */
    else { hadController = true; swState.controlled = true; refreshDataCard(); }   /* primeira instalação: agora abre offline */
  });
  navigator.serviceWorker.register('sw.js').then(function(reg){
    function check(){ try{ reg.update(); }catch(e){} }
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) check(); });
    setInterval(check, 30 * 60 * 1000);
  }).catch(function(){});
})();
}
