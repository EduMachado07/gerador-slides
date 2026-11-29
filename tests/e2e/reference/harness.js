/**
 * Página de apoio do T1.06: expõe as funções de desenho do código novo em `window.__refHook`.
 * Só o servidor de desenvolvimento (Vite) serve esta página; o build publicado não tem o gancho.
 */
import { buildProgramFromSong } from '/src/core/program.js';
import { hashStr } from '/src/core/layout.js';
import { boldFontDef, scriptFontDef } from '/src/core/fonts.js';
import { computeSlideLayout, LAYOUT_STYLE } from '/src/core/straightLayout.js';
import { computeLineStartsMs, totalDurationMsV2, STAGGER_MS } from '/src/core/timing.js';
import { drawTexture, fontStringFor } from '/src/render/background.js';
import { makeDitherCanvas } from '/src/render/colorflow.js';
import { drawFrame } from '/src/render/drawFrame.js';
import { ensureFontsForItems } from '/src/render/fontLoader.js';
import { lineEntryOfItem } from '/src/export/jobs.js';
import '/src/render/fonts.css';

window.__refHook = {
  buildProgramFromSong, drawTexture, makeDitherCanvas, hashStr, fontStringFor,
  boldFontDef, scriptFontDef, computeSlideLayout, LAYOUT_STYLE, computeLineStartsMs, totalDurationMsV2,
  STAGGER_MS, drawFrame, lineEntryOfItem,
  ensureFontsReady: (item) => ensureFontsForItems([item]),     /* Etapa 3: só as fontes do slide (sob demanda) */
};

/* T3.07: o mesmo quadro, desenhado dentro de um Web Worker (OffscreenCanvas). */
const refWorker = new Worker(new URL('./ref-worker.js', import.meta.url), { type: 'module' });
const pending = new Map();
let seq = 0;
refWorker.onmessage = (e) => {
  const p = pending.get(e.data.id);
  pending.delete(e.data.id);
  if (e.data.error) p.reject(new Error(e.data.error)); else p.resolve(e.data.url);
};
window.__renderRefWorker = (song, idx, t, w, h) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, { resolve, reject });
  refWorker.postMessage({ id, song, idx, t, w, h });
});
