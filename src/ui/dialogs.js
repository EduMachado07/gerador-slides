/* ui/dialogs.js — Diálogo de confirmação.
   Etapa 4 (D-054): a interface nova abre o Modal do app (setConfirmSink). Sem destino, o confirm do navegador. */
var confirmSink = null;
export function setConfirmSink(fn){ confirmSink = fn; }
export function confirmDialog(title, text){
  if(confirmSink) return Promise.resolve(confirmSink(title, text));
  return Promise.resolve(window.confirm(title + '\n\n' + text));
}
