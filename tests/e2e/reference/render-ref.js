/**
 * Desenha 1 quadro de 1 slide com as funções do app, como a prévia da v51 (prevDraw), e devolve um PNG em data URL.
 * Roda dentro da página. `H` é o gancho de teste: `window.__refHook`.
 * O mesmo código desenha a v51 e o app novo; assim a comparação usa o mesmo navegador e a mesma placa de vídeo.
 */
export async function renderRef(H, song, idx, elapsedMs, w, h) {
  await H.ensureFontsReady();
  const item = H.buildProgramFromSong(song)[idx];
  const bg = item.bg;
  let imgEl = null, texCanvas = null;
  if (bg && bg.type === 'image' && bg.value) {
    imgEl = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = bg.value; });
  }
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (bg && bg.type === 'texture') {
    texCanvas = document.createElement('canvas'); texCanvas.width = w; texCanvas.height = h;
    H.drawTexture(texCanvas.getContext('2d'), w, h, bg.value || 'paper', H.hashStr(item.slideId));
  } else if (bg && bg.type === 'colorflow') {
    texCanvas = H.makeDitherCanvas(w, h, H.hashStr(item.slideId));
  }
  const measureAt = (text, style, size) => {
    ctx.font = H.fontStringFor(style === 'script' ? H.scriptFontDef(item.scriptFont) : H.boldFontDef(item.boldFont), size);
    return ctx.measureText(text).width;
  };
  const layout = H.computeSlideLayout(item, w, h, measureAt);
  const speedMult = (item.energy && item.layoutMode !== 'solto') ? H.LAYOUT_STYLE.energySpeedFactor : 1;
  const le = H.lineEntryOfItem(item, { seq: false, pauseSec: 0.8 });
  const lineOpts = { staggerMs: H.STAGGER_MS, speedMult, seq: !!le.seq, pauseMs: Math.round((le.pauseSec || 0) * 1000), reveal: item.reveal || null };
  const lineStarts = H.computeLineStartsMs(item.anim, layout.lines, lineOpts);
  const plan = item.noText ? [] : layout.lines;
  const animEnd = H.totalDurationMsV2(item.anim, plan, { holdSec: 0, staggerMs: H.STAGGER_MS, speedMult, seq: lineOpts.seq, pauseMs: lineOpts.pauseMs, reveal: lineOpts.reveal });
  const totalMs = Math.max(9000, animEnd + 2500);
  const job = Object.assign({}, item, { cycleBg: true, sceneLoops: item.sceneLoops || 1, sceneScale: 1 });
  H.drawFrame(ctx, w, h, job, layout, elapsedMs, null, imgEl, lineStarts, texCanvas, totalMs, speedMult);
  return canvas.toDataURL('image/png');
}
