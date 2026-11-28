/* export/engine.js — Motor de gravação dos slides (Etapa 3).
   Prepara a mídia de fundo do slide, o canvas da prévia e a escolha do encoder (placa de vídeo, com o processador como reserva). */
import { store } from '../core/store.js';
import { toast } from '../ui/dom.js';
import { fundosGetFile } from '../storage/fundos.js';
import { renderSlide } from './renderSlide.js';

/* Mídia de fundo do slide como Blob: imagem ou vídeo enviado (data URL) ou vídeo da pasta dos fundos (arquivo do disco). */
export async function slideMedia(item){
  var bg = item.bg, out = {};
  if(!bg || !bg.value) return out;
  try{
    if(bg.type === 'image') out.image = await (await fetch(bg.value)).blob();
    else if(bg.type === 'video') out.video = await (await fetch(bg.value)).blob();
  }catch(e){ throw new Error(bg.type === 'image' ? 'Não foi possível carregar a imagem de fundo.' : 'Não foi possível carregar o vídeo de fundo.'); }
  if(bg.type === 'pasta') out.video = await fundosGetFile(bg.value);
  return out;
}

/* Canvas do slide na área "Aparece aqui durante a geração" (como na v51). */
export function previewCanvas(opts){
  var canvas = document.createElement('canvas');
  canvas.width = opts.width; canvas.height = opts.height;
  var wrap = document.getElementById('exportPreviewCanvasWrap');
  wrap.innerHTML = '';
  wrap.appendChild(canvas);
  return canvas;
}

/* Opções do encoder em ordem: placa de vídeo, depois processador (sem repetir). */
export function encoderTries(encs){
  var out = [];
  [encs.hardware, encs.software].forEach(function(c){ if(c && !out.some(function(o){ return o.codec === c.codec && o.hardwareAcceleration === c.hardwareAcceleration; })) out.push(c); });
  return out;
}

/* Grava 1 slide. Se o encoder da placa de vídeo falha, grava de novo pelo processador (tarefa 6). */
export async function renderSlideMp4(item, opts, encs, onProgress){
  var media = await slideMedia(item);
  var tries = encoderTries(encs);
  for(var i = 0; i < tries.length; i++){
    try{
      var r = await renderSlide({ item: item, opts: opts, enc: tries[i], media: media, canvas: previewCanvas(opts) },
        { isCancelled: function(){ return !!store.exportCancel; }, onProgress: onProgress });
      return new Blob([r.buffer], { type: 'video/mp4' });
    }catch(err){
      if((err && err.cancelled) || i === tries.length - 1) throw err;
      console.warn('Falha no encoder pela placa de vídeo, gravando pelo processador:', err);
      toast('A placa de vídeo não gravou este slide — gravando pelo processador (mais lento).');
    }
  }
  throw new Error('Este navegador não grava vídeo H.264.');
}
