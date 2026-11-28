/* render/prepare.js — Fontes e preparação do slide para o desenho.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { BOLD_FONTS, SCRIPT_FONTS, boldFontDef, scriptFontDef } from '../core/fonts.js';
import { SceneGL } from './sceneGL.js';
import { fundosUrl } from '../storage/fundos.js';
import { loadPastaVideo, pastaMakeState } from './pastaVideo.js';
import { hashStr } from '../core/layout.js';
import { LAYOUT_STYLE, computeSlideLayout } from '../core/straightLayout.js';
import { STAGGER_MS, computeLineStartsMs, totalDurationMsV2 } from '../core/timing.js';
import { makeDitherCanvas } from './colorflow.js';
import { drawTexture, fontStringFor } from './background.js';

var fontsReadyPromise = null;
export function ensureFontsReady(){
  if(!fontsReadyPromise){
    fontsReadyPromise = (async function(){
      var all = BOLD_FONTS.concat(SCRIPT_FONTS);
      for(var i=0;i<all.length;i++){
        try{ await document.fonts.load(all[i].weight + ' 100px ' + all[i].css); }catch(e){}
      }
      try{ await document.fonts.ready; }catch(e){}
    })();
  }
  return fontsReadyPromise;
}
/* Prepara tudo que um slide precisa para ser desenhado (canvas, fundo, layout, duração).
   realtime=true: o vídeo de fundo toca sozinho (gravação em tempo real);
   realtime=false: o quadro é escolhido por busca (gravação quadro a quadro). */
export async function prepareSlide(item, opts, realtime){
  await ensureFontsReady();

  var canvas = document.createElement('canvas');
  canvas.width = opts.width; canvas.height = opts.height;
  var previewWrap = document.getElementById('exportPreviewCanvasWrap');
  previewWrap.innerHTML = '';
  previewWrap.appendChild(canvas);
  var ctx = canvas.getContext('2d');

  var videoEl = null, imgEl = null, pastaV2 = null;
  if(item.bg && item.bg.type === 'video' && item.bg.value){
    videoEl = document.createElement('video');
    videoEl.muted = true; videoEl.loop = true; videoEl.playsInline = true;
    await new Promise(function(res, rej){
      videoEl.oncanplay = res;
      videoEl.onerror = function(){ rej(new Error('Não foi possível carregar o vídeo de fundo.')); };
      videoEl.src = item.bg.value;
      videoEl.load();
    });
    if(realtime){ try{ await videoEl.play(); }catch(e){} }
  } else if(item.bg && item.bg.type === 'pasta'){
    /* v49: vídeo da pasta — lido do disco na hora; na gravação quadro a quadro usa 2 leitores (dissolução do loop) */
    if(!item.bg.value) throw new Error('Esta música usa "Vídeos da pasta" como fundo, mas nenhum vídeo foi escolhido. Escolha um em Editar música → Fundo.');
    var purl = await fundosUrl(item.bg.value);
    videoEl = await loadPastaVideo(purl, realtime);
    if(!realtime) pastaV2 = await loadPastaVideo(purl, false);
  } else if(item.bg && item.bg.type === 'image' && item.bg.value){
    imgEl = new Image();
    await new Promise(function(res, rej){
      imgEl.onload = res;
      imgEl.onerror = function(){ rej(new Error('Não foi possível carregar a imagem de fundo.')); };
      imgEl.src = item.bg.value;
    });
  }

  function measureAt(text, style, size){
    var fontDef = style==='script' ? scriptFontDef(item.scriptFont) : boldFontDef(item.boldFont);
    ctx.font = fontStringFor(fontDef, size);
    return ctx.measureText(text).width;
  }
  var layout = computeSlideLayout(item, opts.width, opts.height, measureAt);
  var baseSpeed = opts.speedMult || 1;
  var speedMult = (item.energy && item.layoutMode !== 'solto') ? baseSpeed * LAYOUT_STYLE.energySpeedFactor : baseSpeed;
  var effStagger = STAGGER_MS * baseSpeed;
  var planForTime = item.noText ? [] : layout.lines;      /* v45: slide sem letra não alonga o vídeo */
  var lineOpts = {staggerMs: effStagger, speedMult: speedMult, seq: !!opts.lineSeq, pauseMs: opts.linePauseMs || 0, reveal: item.reveal || null};
  var lineStarts = computeLineStartsMs(item.anim, layout.lines, lineOpts);
  var totalMs;
  if(opts.durationSec){
    var animEnd = totalDurationMsV2(item.anim, planForTime, {holdSec: 0, staggerMs: effStagger, speedMult: speedMult, seq: lineOpts.seq, pauseMs: lineOpts.pauseMs, reveal: lineOpts.reveal});
    totalMs = Math.max(opts.durationSec*1000, animEnd + 1500);
  } else {
    totalMs = totalDurationMsV2(item.anim, planForTime, {holdSec: opts.holdSec, staggerMs: effStagger, speedMult: speedMult, seq: lineOpts.seq, pauseMs: lineOpts.pauseMs, reveal: lineOpts.reveal});
  }
  if(item.loopMs) totalMs = item.loopMs;
  if(item.bg && item.bg.type === 'scene'){ SceneGL.render(item.bg.value, 0, opts.width, opts.height, item.sceneScale || 1); }

  var textureCanvas = null;
  if(item.bg && item.bg.type === 'texture'){
    textureCanvas = document.createElement('canvas');
    textureCanvas.width = opts.width; textureCanvas.height = opts.height;
    drawTexture(textureCanvas.getContext('2d'), opts.width, opts.height, item.bg.value || 'paper', hashStr(item.slideId));
  } else if(item.bg && item.bg.type === 'colorflow'){
    textureCanvas = makeDitherCanvas(opts.width, opts.height, hashStr(item.slideId));
  }
  return { pasta:(pastaV2 ? pastaMakeState(videoEl, pastaV2, opts.width, opts.height, totalMs) : null), canvas:canvas, ctx:ctx, videoEl:videoEl, imgEl:imgEl, layout:layout, speedMult:speedMult, effStagger:effStagger, lineStarts:lineStarts, totalMs:totalMs, textureCanvas:textureCanvas };
}
