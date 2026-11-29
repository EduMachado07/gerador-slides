/* ScreenPreview — prévia do telão (T03): o mesmo desenho do MP4 (drawFrame) e a mesma linha do tempo (previewPlan, T4.05).
   Mostra a moldura da área segura. O botão ▶ toca a entrada da letra no tempo real do vídeo. */
import { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { boldFontDef, scriptFontDef } from '../../core/fonts';
import { hashStr } from '../../core/layout';
import { drawTexture, fontStringFor } from '../../render/background.js';
import { makeDitherCanvas } from '../../render/colorflow.js';
import { drawFrame } from '../../render/drawFrame.js';
import { ensureFontsForItems } from '../../render/fontLoader.js';
import { fundosUrl } from '../../storage/fundos.js';
import type { ProgramItem } from '../../core/types';
import { FOCUS_RING } from '../components/Button';
import { previewPlan, previewTimeAt, type PreviewPlan } from './previewPlan';

const media: Record<string, Promise<any>> = {};
function loadImg(src: string): Promise<HTMLImageElement | null> {
  const k = 'i' + src.length + src.slice(-48);
  if (!media[k]) media[k] = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  return media[k];
}
function seek(v: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((res) => {
    let done = false;
    const fin = () => { if (done) return; done = true; v.removeEventListener('seeked', fin); res(); };
    v.addEventListener('seeked', fin);
    try { v.currentTime = t; } catch { fin(); return; }
    setTimeout(fin, 700);
  });
}
function loadVideo(src: string): Promise<HTMLVideoElement | null> {
  const k = 'v' + src.length + src.slice(-48);
  if (!media[k]) media[k] = new Promise((res) => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
    let done = false; const fin = (ok: boolean) => { if (done) return; done = true; res(ok ? v : null); };
    v.oncanplay = () => { seek(v, 0.05).then(() => fin(true)); };
    v.onerror = () => fin(false);
    setTimeout(() => fin(false), 4000);
    v.src = src; v.load();
  });
  return media[k];
}

export interface ScreenPreviewProps {
  item: ProgramItem | null;
  cfg: any;
  /** Fração da largura para o texto (área segura). null = a da v51. */
  safeFrac: number | null;
  caption: string;
  logo?: string | null;
}

export function ScreenPreview({ item, cfg, safeFrac, caption, logo }: ScreenPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const anim = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState('');
  const planRef = useRef<{ p: PreviewPlan; paint: (t: number) => void } | null>(null);
  const sig = JSON.stringify(item) + '|' + JSON.stringify(cfg) + '|' + safeFrac + '|' + (logo ? logo.length : 0);

  useEffect(() => {
    let alive = true;
    cancelAnimationFrame(anim.current);
    setPlaying(false);
    (async () => {
      const canvas = canvasRef.current;
      if (!canvas || !item) return;
      const it: ProgramItem = { ...item, cycleBg: true };
      if (safeFrac != null) it.safeFrac = safeFrac;
      if (logo) it.logo = logo;
      try { await ensureFontsForItems([it]); } catch { /* fonte do sistema */ }
      if (!alive) return;
      const ctx = canvas.getContext('2d')!;
      const measureAt = (text: string, style: string, size: number) => {
        ctx.font = fontStringFor(style === 'script' ? scriptFontDef(it.scriptFont) : boldFontDef(it.boldFont), size);
        return ctx.measureText(text).width;
      };
      const p = previewPlan(it, cfg, measureAt);
      const bg = it.bg;
      let imgEl: any = null, videoEl: any = null, tex: any = null, logoImg: any = null, err = '';
      if (bg && bg.type === 'image' && bg.value) imgEl = await loadImg(bg.value);
      else if (bg && bg.type === 'video' && bg.value) videoEl = await loadVideo(bg.value);
      else if (bg && bg.type === 'pasta' && bg.value) {
        try { videoEl = await loadVideo(await fundosUrl(bg.value)); } catch (e: any) { err = (e && e.message) || 'fundo em vídeo indisponível'; }
      }
      if (logo) logoImg = await loadImg(logo);
      if (!alive) return;
      canvas.width = p.size.w; canvas.height = p.size.h;
      if (bg && bg.type === 'texture') { tex = document.createElement('canvas'); tex.width = p.size.w; tex.height = p.size.h; drawTexture(tex.getContext('2d'), p.size.w, p.size.h, bg.value || 'paper', hashStr(it.slideId)); }
      else if (bg && bg.type === 'colorflow') tex = makeDitherCanvas(p.size.w, p.size.h, hashStr(it.slideId));
      const paint = (t: number) => drawFrame(ctx, p.size.w, p.size.h, p.item, p.plan.layout, t, videoEl, imgEl, p.plan.lineStarts, tex, p.plan.totalMs, p.plan.speedMult, logoImg);
      planRef.current = { p, paint };
      setNote(err ? 'Aviso: ' + err : '');
      paint(Math.min(p.plan.totalMs, p.animEndMs + 500));
    })();
    return () => { alive = false; cancelAnimationFrame(anim.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  function toggle() {
    const pr = planRef.current;
    if (!pr) return;
    if (playing) { cancelAnimationFrame(anim.current); setPlaying(false); pr.paint(Math.min(pr.p.plan.totalMs, pr.p.animEndMs + 500)); return; }
    setPlaying(true);
    const endAt = Math.min(pr.p.plan.totalMs, pr.p.animEndMs + 1500);
    const t0 = performance.now();
    const step = (now: number) => {
      const t = previewTimeAt(pr.p, now - t0);
      pr.paint(Math.min(t, endAt));
      if (t >= endAt) { setPlaying(false); return; }
      anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }

  const margin = safeFrac != null ? (1 - safeFrac) / 2 : 0.07;
  return (
    <section aria-label="Prévia do telão" className="flex flex-col gap-2">
      <div className="relative overflow-hidden rounded-card border border-line bg-black">
        <canvas ref={canvasRef} width={640} height={400} className="block h-auto w-full" role="img" aria-label={item ? 'Prévia do slide' : 'Nenhum slide'} />
        <div aria-hidden className="pointer-events-none absolute top-[5%] bottom-[5%] rounded-[4px] border border-dashed border-white/40"
          style={{ left: (margin * 100) + '%', right: (margin * 100) + '%' }} />
        <button type="button" onClick={toggle} disabled={!item} aria-label={playing ? 'Parar prévia' : 'Reproduzir prévia'}
          className={'absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black/90 disabled:opacity-40 ' + FOCUS_RING}>
          {playing ? <Square size={18} aria-hidden /> : <Play size={20} aria-hidden />}
        </button>
      </div>
      <p className="m-0 text-small text-muted">{caption}{note ? ' · ' + note : ''}</p>
    </section>
  );
}
