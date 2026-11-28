/* ui/dialogs.js — Diálogo de confirmação.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */

/* =========================================================================
   CONFIRM MODAL
   ========================================================================= */
/* Etapa 4 (D-054): a interface nova abre a confirmação do seu jeito (setConfirmSink). Sem destino, o diálogo é o da v51. */
var confirmSink = null;
export function setConfirmSink(fn){ confirmSink = fn; }
export function confirmDialog(title, text){
  if(confirmSink) return Promise.resolve(confirmSink(title, text));
  return new Promise(function(resolve){
    var modal = document.getElementById('confirmModal');
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmText').textContent = text;
    modal.classList.add('show');
    function cleanup(result){
      modal.classList.remove('show');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      resolve(result);
    }
    var okBtn = document.getElementById('confirmOk');
    var cancelBtn = document.getElementById('confirmCancel');
    function onOk(){ cleanup(true); }
    function onCancel(){ cleanup(false); }
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
  });
}
