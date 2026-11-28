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
import { ensureFontsReady } from '/src/render/prepare.js';
import { lineEntryOfItem } from '/src/export/jobs.js';

/* Passo intermediário: enquanto as fontes e os shaders ficam no index.html, a página copia esses elementos. */
async function copyFromIndex() {
  if (document.getElementById('glsl-lib')) return;
  const html = await (await fetch('/index.html')).text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('style#fontesEmbutidas, script[type="text/x-glsl"]').forEach((el) => {
    const copy = document.createElement(el.tagName);
    for (const a of el.attributes) copy.setAttribute(a.name, a.value);
    copy.textContent = el.textContent;
    (el.tagName === 'STYLE' ? document.head : document.body).appendChild(copy);
  });
}

await copyFromIndex();
window.__refHook = {
  buildProgramFromSong, ensureFontsReady, drawTexture, makeDitherCanvas, hashStr, fontStringFor,
  boldFontDef, scriptFontDef, computeSlideLayout, LAYOUT_STYLE, computeLineStartsMs, totalDurationMsV2,
  STAGGER_MS, drawFrame, lineEntryOfItem,
};
