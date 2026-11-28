/* ui/preview.js — Prévia do slide no editor (mesmo desenho da exportação).
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { boldFontDef, scriptFontDef } from '../core/fonts.js';
import { fundosUrl } from '../storage/fundos.js';
import { activeView } from './nav.js';
import { renderSlidesEditor } from './slidesEditor.js';
import { buildProgramFromSong } from '../core/program.js';
import { lineEntryFromControls, lineEntryOfItem } from '../export/jobs.js';
import { hashStr } from '../core/layout.js';
import { LAYOUT_STYLE, computeSlideLayout } from '../core/straightLayout.js';
import { STAGGER_MS, computeLineStartsMs, totalDurationMsV2 } from '../core/timing.js';
import { makeDitherCanvas } from '../render/colorflow.js';
import { drawTexture, fontStringFor } from '../render/background.js';
import { drawFrame } from '../render/drawFrame.js';
import { ensureFontsForItems } from '../render/fontLoader.js';

/* =========================================================================
   v48 — PRÉVIA DO SLIDE no editor. Usa o MESMO desenho da exportação (drawFrame + o mesmo layout),
   só numa tela menor (640 px de largura, na proporção da resolução escolhida). O vídeo final não muda.
   Abre/fecha por slide (👁) ou todos (👁 Prévias); mostra o quadro final e ▶ Reproduzir toca a entrada.
   Qualquer mudança no editor redesenha as prévias abertas — assim dá pra testar, desfazer e testar de novo.
   ========================================================================= */
export var prevOpen = new Set(), prevAnimId = {}, prevMedia = {}, prevTimer = null;
/* Busca de quadro no <video> da prévia (antes em export/record.js, junto do modo compatível da v51). */
function seekVideo(v, t){
  return new Promise(function(res){
    var done = false;
    function fin(){ if(done) return; done = true; v.removeEventListener('seeked', fin); res(); }
    v.addEventListener('seeked', fin);
    try{ v.currentTime = t; }catch(e){ fin(); return; }
    setTimeout(fin, 700);
  });
}
export function prevReset(){ prevStopAll(); prevOpen = new Set(); prevMedia = {}; }
function prevStopAll(){ Object.keys(prevAnimId).forEach(function(k){ cancelAnimationFrame(prevAnimId[k]); }); prevAnimId = {}; }
function prevSize(){
  var rv = (store.editingSong && store.editingSong.exportCfg && store.editingSong.exportCfg.res) || (document.getElementById('exportRes') ? document.getElementById('exportRes').value : '');
  var m = /^(\d+)x(\d+)$/.exec(String(rv || ''));
  var rw = m ? parseInt(m[1], 10) : 1920, rh = m ? parseInt(m[2], 10) : 1200;
  return { w: 640, h: Math.max(180, Math.round(640 * rh / rw)) };
}
export function prevBoxHtml(){
  return '<div class="prevBox"><canvas width="640" height="400"></canvas><div class="prevBar"><button class="btn prev-play" type="button">▶ Reproduzir</button><span class="prevInfo"></span></div></div>';
}
function prevLoadImg(src){
  var k = 'i' + src.length + src.slice(-48);
  if(!prevMedia[k]) prevMedia[k] = new Promise(function(res){ var im = new Image(); im.onload = function(){ res(im); }; im.onerror = function(){ res(null); }; im.src = src; });
  return prevMedia[k];
}
function prevLoadVideo(src){
  var k = 'v' + src.length + src.slice(-48);
  if(!prevMedia[k]) prevMedia[k] = new Promise(function(res){
    var v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
    var done = false; function fin(ok){ if(done) return; done = true; res(ok ? v : null); }
    v.oncanplay = function(){ seekVideo(v, 0.05).then(function(){ fin(true); }); };
    v.onerror = function(){ fin(false); };
    setTimeout(function(){ fin(false); }, 4000);
    v.src = src; v.load();
  });
  return prevMedia[k];
}
export async function prevDraw(row, idx, play, onlyIfChanged){
  var box = row && row.querySelector('.prevBox');
  if(!box || !store.editingSong || !store.editingSong.slides[idx]) return;
  var sl = store.editingSong.slides[idx];
  var canvas = box.querySelector('canvas'), info = box.querySelector('.prevInfo');
  var sz = prevSize();
  /* redesenho automático (depois de editar): só se o slide realmente mudou — assim um "change" atrasado não corta o ▶ que está tocando */
  var item0 = buildProgramFromSong(store.editingSong)[idx];
  var sig = JSON.stringify(item0) + '|' + sz.w + 'x' + sz.h + '|' + JSON.stringify(lineEntryFromControls());
  if(onlyIfChanged && box._sig === sig) return;
  box._sig = sig;
  var token = (box._tok = (box._tok || 0) + 1);
  if(prevAnimId[sl.id]){ cancelAnimationFrame(prevAnimId[sl.id]); delete prevAnimId[sl.id]; }
  try{ await ensureFontsForItems([item0]); }catch(e){}      /* Etapa 3: só as fontes deste slide */
  var item = buildProgramFromSong(store.editingSong)[idx];
  if(!item || token !== box._tok || !box.isConnected) return;
  var bg = item.bg, videoEl = null, imgEl = null, texCanvas = null;
  if(bg && bg.type === 'image' && bg.value) imgEl = await prevLoadImg(bg.value);
  else if(bg && bg.type === 'video' && bg.value) videoEl = await prevLoadVideo(bg.value);
  else if(bg && bg.type === 'pasta' && bg.value){ try{ videoEl = await prevLoadVideo(await fundosUrl(bg.value)); box._pastaErr = ''; }catch(e){ videoEl = null; box._pastaErr = (e && e.message) ? e.message : 'fundo em vídeo indisponível'; } }      /* v49 */
  if(token !== box._tok || !box.isConnected) return;
  canvas.width = sz.w; canvas.height = sz.h;
  var ctx = canvas.getContext('2d');
  if(bg && bg.type === 'texture'){ texCanvas = document.createElement('canvas'); texCanvas.width = sz.w; texCanvas.height = sz.h; drawTexture(texCanvas.getContext('2d'), sz.w, sz.h, bg.value || 'paper', hashStr(item.slideId)); }
  else if(bg && bg.type === 'colorflow'){ texCanvas = makeDitherCanvas(sz.w, sz.h, hashStr(item.slideId)); }
  function measureAt(text, style, size){
    ctx.font = fontStringFor(style === 'script' ? scriptFontDef(item.scriptFont) : boldFontDef(item.boldFont), size);
    return ctx.measureText(text).width;
  }
  var layout = computeSlideLayout(item, sz.w, sz.h, measureAt);
  var speedMult = (item.energy && item.layoutMode !== 'solto') ? LAYOUT_STYLE.energySpeedFactor : 1;
  var le = lineEntryOfItem(item, lineEntryFromControls());
  var lineOpts = { staggerMs: STAGGER_MS, speedMult: speedMult, seq: !!le.seq, pauseMs: Math.round((le.pauseSec || 0) * 1000), reveal: item.reveal || null };
  var lineStarts = computeLineStartsMs(item.anim, layout.lines, lineOpts);
  var plan = item.noText ? [] : layout.lines;
  var animEnd = totalDurationMsV2(item.anim, plan, { holdSec: 0, staggerMs: STAGGER_MS, speedMult: speedMult, seq: lineOpts.seq, pauseMs: lineOpts.pauseMs, reveal: lineOpts.reveal });
  var totalMs = Math.max(9000, animEnd + 2500), endAt = animEnd + 500;
  function paint(el){ drawFrame(ctx, sz.w, sz.h, item, layout, el, videoEl, imgEl, lineStarts, texCanvas, totalMs, speedMult); }
  if(info) info.textContent = item.noText ? 'slide sem letra — só o fundo' : 'prévia reduzida (' + sz.w + '×' + sz.h + '); o vídeo sai na resolução da aba Exportar';
  if(info && bg && bg.type === 'pasta' && box._pastaErr) info.textContent = '⚠ ' + box._pastaErr;
  if(!play){ paint(endAt); return; }
  var t0 = performance.now();
  (function step(now){
    if(token !== box._tok || !box.isConnected) return;
    var el = (now || performance.now()) - t0;
    if(el >= endAt){ paint(endAt); delete prevAnimId[sl.id]; return; }
    paint(el);
    prevAnimId[sl.id] = requestAnimationFrame(step);
  })(t0);
}
export function prevToggle(row, idx){
  var sl = store.editingSong.slides[idx];
  if(!sl) return;
  var box = row.querySelector('.prevBox'), btn = row.querySelector('.sl-prev');
  if(box){
    if(prevAnimId[sl.id]){ cancelAnimationFrame(prevAnimId[sl.id]); delete prevAnimId[sl.id]; }
    box.remove(); prevOpen.delete(sl.id); if(btn) btn.classList.remove('on');
    return;
  }
  prevOpen.add(sl.id); if(btn) btn.classList.add('on');
  row.querySelector('.slideHead').insertAdjacentHTML('afterend', prevBoxHtml());
  row.querySelector('.prev-play').addEventListener('click', function(){ prevDraw(row, idx, true); });
  prevDraw(row, idx, true);                      /* abre já tocando a entrada */
}
export function prevAfterRender(){
  prevStopAll();
  if(!prevOpen.size) return;
  document.querySelectorAll('#slidesEditorList .slideRow').forEach(function(row){
    if(row.querySelector('.prevBox')) prevDraw(row, parseInt(row.dataset.idx, 10), false);
  });
}
export function prevRefreshOpen(delay){
  clearTimeout(prevTimer);
  prevTimer = setTimeout(function(){
    if(!store.editingSong || activeView !== 'songEditor' || !prevOpen.size) return;
    document.querySelectorAll('#slidesEditorList .slideRow').forEach(function(row){
      if(row.querySelector('.prevBox')) prevDraw(row, parseInt(row.dataset.idx, 10), false, true);
    });
  }, delay == null ? 80 : delay);
}

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupPreview(){
(function(){
  var view = document.getElementById('view-songEditor');
  view.addEventListener('input', function(e){ if(!(e.target.closest && e.target.closest('.prevBox'))) prevRefreshOpen(350); });
  view.addEventListener('change', function(e){ if(!(e.target.closest && e.target.closest('.prevBox'))) prevRefreshOpen(120); });
  view.addEventListener('click', function(e){
    if(e.target.closest && e.target.closest('.overrideBox, #songBgControl')) prevRefreshOpen(160);
  });
  document.getElementById('btnPrevAll').addEventListener('click', function(){
    if(!store.editingSong || !store.editingSong.slides.length) return;
    if(store.editingSong.slides.every(function(sl){ return prevOpen.has(sl.id); })) prevOpen = new Set();      /* todas abertas → fecha todas; senão → abre todas */
    else store.editingSong.slides.forEach(function(sl){ prevOpen.add(sl.id); });
    renderSlidesEditor();
  });
})();
}
