/* ui/dataCard.js — Cartão "Seus dados neste aparelho".
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { fmtMB } from '../core/filenames.js';

/* ---- cartão "Seus dados neste aparelho": quantas músicas, quanto ocupa, proteção contra limpeza, offline pronto ---- */
export var swState = { controlled: false };
export async function refreshDataCard(){
  var el = document.getElementById('dataStatus');
  if(!el) return;
  var n = (store.state.songs || []).length;
  var parts = [n + (n === 1 ? ' música' : ' músicas')];
  try{
    if(navigator.storage && navigator.storage.estimate){
      var est = await navigator.storage.estimate();
      if(est && est.usage != null) parts.push(fmtMB(est.usage) + ' ocupados');
    }
  }catch(e){}
  try{
    if(navigator.storage && navigator.storage.persisted){
      var per = await navigator.storage.persisted();
      parts.push(per ? 'protegido contra limpeza ✓' : 'sem garantia contra limpeza do navegador — faça backup de vez em quando (⭳ Exportar biblioteca)');
    }
  }catch(e){}
  if(swState.controlled) parts.push('abre sem internet ✓');
  el.textContent = parts.join(' · ');
  var hint = document.getElementById('dataHint');
  if(hint){
    var onlyExample = n === 1 && /^Exemplo — pode apagar/.test(String(store.state.songs[0].title || ''));
    if(onlyExample){
      hint.textContent = 'Lista quase vazia? Se você usava o app antigo, abra-o, toque em ⭳ Exportar biblioteca e, aqui, em ⭱ Importar.';
      hint.style.display = '';
    } else { hint.style.display = 'none'; }
  }
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupDataCard(){
(function(){
  try{
    if(navigator.storage && navigator.storage.persist){
      navigator.storage.persist().then(function(){ refreshDataCard(); }).catch(function(){});
    }
  }catch(e){}
})();
}
