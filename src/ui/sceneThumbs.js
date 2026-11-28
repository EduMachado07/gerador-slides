/* ui/sceneThumbs.js — Miniaturas das cenas animadas.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */

var SCENE_THUMBS = null;
export function sceneThumb(key){
  if(!SCENE_THUMBS){
    try{ SCENE_THUMBS = JSON.parse(document.getElementById('sceneThumbs').textContent); }catch(e){ SCENE_THUMBS = {}; }
  }
  return SCENE_THUMBS[key] || '';
}
