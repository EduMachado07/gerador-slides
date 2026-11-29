/* ui/sceneThumbs.js — Miniaturas das cenas animadas.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1.
   Etapa 1: as miniaturas saíram do JSON em base64 do index.html para public/thumbs/<cena>.jpg. */
import { SCENES_BY_KEY } from '../core/scenes.js';

export function sceneThumb(key){
  return SCENES_BY_KEY[key] ? 'thumbs/' + key + '.jpg' : '';
}
