/* render/canvas.js — Canvas e tamanho da mídia, com ou sem DOM.
   Etapa 3: o desenho também roda no Web Worker, onde não existe `document`.
   - Na thread principal: <canvas> do documento (como na v51).
   - No worker: OffscreenCanvas. */
export function makeCanvas(w, h){
  if(typeof document !== 'undefined' && document && typeof document.createElement === 'function'){
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}
function isCanvasLike(m){
  if(m.tagName === 'CANVAS') return true;
  if(typeof OffscreenCanvas !== 'undefined' && m instanceof OffscreenCanvas) return true;
  if(typeof ImageBitmap !== 'undefined' && m instanceof ImageBitmap) return true;
  return false;
}
/* Tamanho natural da mídia: vídeo, imagem e canvas (v51); VideoFrame, ImageBitmap e OffscreenCanvas (worker). */
export function mediaSize(m){
  var w = m.videoWidth || m.naturalWidth || m.displayWidth || (isCanvasLike(m) ? m.width : 0) || 0;
  var h = m.videoHeight || m.naturalHeight || m.displayHeight || (isCanvasLike(m) ? m.height : 0) || 0;
  return { w: w, h: h };
}
