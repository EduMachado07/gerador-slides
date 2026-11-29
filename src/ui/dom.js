/* ui/dom.js — Aviso (toast) e leitura de arquivo.
   Etapa 4 (D-054): a interface nova mostra os avisos (setToastSink). Sem destino, o aviso vai para o console. */
var toastSink = null;
export function setToastSink(fn){ toastSink = fn; }
export function toast(msg){
  if(toastSink){ toastSink(msg); return; }
  console.info(msg);
}
export function fileToDataUrl(file){
  return new Promise(function(resolve,reject){
    var r = new FileReader();
    r.onload = function(){ resolve(r.result); };
    r.onerror = function(){ reject(r.error); };
    r.readAsDataURL(file);
  });
}
