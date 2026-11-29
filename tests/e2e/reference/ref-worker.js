/* global FileReaderSync */
/**
 * Worker de apoio do T3.07: desenha o quadro de referência dentro de um Web Worker, com OffscreenCanvas.
 * Usa as mesmas funções do app (drawFrame, cenas WebGL2, fontes sob demanda) e o mesmo `renderRef` do T1.06.
 * Só o servidor de desenvolvimento (Vite) serve este arquivo.
 */
import { renderRef } from './render-ref.js';
import { buildProgramFromSong } from '/src/core/program.js';
import { hashStr } from '/src/core/layout.js';
import { boldFontDef, scriptFontDef } from '/src/core/fonts.js';
import { computeSlideLayout, LAYOUT_STYLE } from '/src/core/straightLayout.js';
import { computeLineStartsMs, totalDurationMsV2, STAGGER_MS } from '/src/core/timing.js';
import { drawTexture, fontStringFor } from '/src/render/background.js';
import { makeDitherCanvas } from '/src/render/colorflow.js';
import { drawFrame } from '/src/render/drawFrame.js';
import { ensureFontsForItems } from '/src/render/fontLoader.js';

/* Cópia de lineEntryOfItem (export/jobs.js): jobs.js importa módulos da interface (DOM) e não carrega no worker.
   No app, a thread principal calcula a entrada das linhas e manda pronta para o worker. */
function lineEntryOfItem(item, base) {
  const o = item && item.lineEntry;
  if (o && (o.mode === 'seq' || o.mode === 'junto')) {
    const p = (typeof o.pauseSec === 'number' && o.pauseSec >= 0) ? o.pauseSec : base.pauseSec;
    return { seq: o.mode === 'seq', pauseSec: Math.min(10, p) };
  }
  return base;
}

const H = {
  buildProgramFromSong, drawTexture, makeDitherCanvas, hashStr, fontStringFor,
  boldFontDef, scriptFontDef, computeSlideLayout, LAYOUT_STYLE, computeLineStartsMs, totalDurationMsV2,
  STAGGER_MS, drawFrame, lineEntryOfItem,
  ensureFontsReady: (item) => ensureFontsForItems([item], self.location.origin + '/fonts/'),
};
const E = {
  makeCanvas: (w, h) => new OffscreenCanvas(w, h),
  loadImage: async (src) => { try { return await createImageBitmap(await (await fetch(src)).blob()); } catch { return null; } },
  toPng: async (c) => new FileReaderSync().readAsDataURL(await c.convertToBlob({ type: 'image/png' })),
};

self.onmessage = async (e) => {
  const { id, song, idx, t, w, h } = e.data;
  try {
    postMessage({ id, url: await renderRef(H, song, idx, t, w, h, E) });
  } catch (err) {
    postMessage({ id, error: String((err && err.stack) || err) });
  }
};
