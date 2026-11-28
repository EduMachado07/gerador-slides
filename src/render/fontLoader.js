/* render/fontLoader.js — Carga das fontes sob demanda (Etapa 3, tarefa 7).
   Na v51, todas as 32 fontes do catálogo carregavam na abertura do app. Agora carregam só as fontes do slide.
   - Thread principal: document.fonts.load, com as regras do fonts.css (como o ensureFontsReady da v51).
   - Web Worker: FontFace com o arquivo de public/fonts/; o pedido passa pelo service worker (funciona sem internet). */
import FONTS_CSS from './fonts.css?raw';
import { facesForDefs, fontDefsOfItems, parseFontFaces } from '../core/fontFaces.js';

var faces = null;
var loaded = {};
function workerScope(){ return typeof document === 'undefined' && typeof self !== 'undefined' && self.fonts; }

/* base: endereço da pasta das fontes (só no worker), por exemplo https://site/app/fonts/ */
export async function ensureFontsFor(defs, base){
  if(workerScope()){
    faces = faces || parseFontFaces(FONTS_CSS);
    await Promise.all(facesForDefs(defs, faces).map(function(f){
      var key = f.family + '|' + f.weight + '|' + f.style;
      if(!loaded[key]){
        loaded[key] = (async function(){
          var ff = new FontFace(f.family, 'url(' + JSON.stringify(base + f.file) + ')', { style: f.style, weight: f.weight });
          self.fonts.add(ff);
          try{ await ff.load(); }catch(e){ delete loaded[key]; }
        })();
      }
      return loaded[key];
    }));
    return;
  }
  for(var i = 0; i < defs.length; i++){
    var k = defs[i].weight + ' ' + defs[i].css;
    if(!loaded[k]){ loaded[k] = document.fonts.load(defs[i].weight + ' 100px ' + defs[i].css).catch(function(){}); }
    try{ await loaded[k]; }catch(e){}
  }
  try{ await document.fonts.ready; }catch(e){}
}
export function ensureFontsForItems(items, base){
  return ensureFontsFor(fontDefsOfItems(items), base);
}
