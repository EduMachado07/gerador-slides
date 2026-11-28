/* ui/dom.js — Aviso (toast) e leitura de arquivo.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */

/* Etapa 4 (D-054): a interface nova mostra os avisos do seu jeito (setToastSink). Sem destino, o aviso é o da v51. */
var toastSink = null;
export function setToastSink(fn){ toastSink = fn; }
export function toast(msg){
  if(toastSink){ toastSink(msg); return; }
  var t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._h);
  toast._h = setTimeout(function(){ t.classList.remove('show'); }, 3200);
}
export function fileToDataUrl(file){
  return new Promise(function(resolve,reject){
    var r = new FileReader();
    r.onload = function(){ resolve(r.result); };
    r.onerror = function(){ reject(r.error); };
    r.readAsDataURL(file);
  });
}
