/* T03 — Passo 2: Visual. Prévia do telão, faixa de slides, estilo pronto e fundo da música. */
import { useState } from 'react';
import { Redo2, SlidersHorizontal, Undo2 } from 'lucide-react';
import { buildProgramFromSong } from '../../core/program';
import { safeFracFor } from '../../core/churchTemplate';
import { sceneIsLight } from '../../core/style';
import { exportCfg } from '../../export/exportCfg.js';
import { SceneGL } from '../../render/sceneGL.js';
import { fileToDataUrl, toast } from '../../ui/dom.js';
import type { Bg } from '../../core/types';
import { Button } from '../components/Button';
import { BackgroundPicker } from '../components/BackgroundPicker';
import { Card } from '../components/Layout';
import { SlideCard } from '../components/SlideCard';
import { ScreenPreview } from '../preview/ScreenPreview';
import { setUi, ui, useVersion } from '../state';
import { canRedo, canUndo, edit, redo, slideText, song, undo } from '../services/editor';
import { getChurchSettings } from '../services/template';
import { pastaState } from '../services/system';
import { AdvancedDrawer, slideHasOverrides } from './AdvancedDrawer';
import { ImageSearchDialog } from './ImageSearchDialog';
import { SongStylePanel } from './SongStylePanel';

const RES_LABEL: Record<string, string> = { '1920x1200': '1920×1200 (16:10)', '1728x1080': '1728×1080 (16:10)', '1280x800': '1280×800 (16:10)', '1920x1080': '1920×1080 (16:9)', '1280x720': '1280×720 (16:9)' };

/** Imagem ou vídeo enviado vira data URL, como na v51 (ui/bgControl.js). */
export function uploadBg(file: File, type: 'image' | 'video', apply: (bg: Bg) => void): void {
  if (type === 'video' && file.size > 20 * 1024 * 1024) toast('Vídeo grande (>20MB) — prefira clipes curtos e comprimidos.');
  fileToDataUrl(file).then((url: string) => apply({ type, value: url }));
}

export function VisualStep() {
  useVersion();
  const s = song()!;
  const [imgOpen, setImgOpen] = useState(false);
  const program = buildProgramFromSong(s);
  const sel = Math.min(ui.selected, Math.max(0, s.slides.length - 1));
  const item = program[sel] || null;
  const settings = getChurchSettings();
  const safeFrac = safeFracFor(settings.profile.margemSegura);
  const logo = s.usaLogo && settings.template.logo ? settings.template.logo : null;
  const total = s.slides.length;
  const res = String(exportCfg.res);
  const caption = 'Prévia do telão · Slide ' + (sel + 1) + ' de ' + total + ' · ' + (RES_LABEL[res] || res) + ' · ' +
    (settings.profile.margemSegura == null ? 'área segura padrão' : 'área segura de ' + settings.profile.margemSegura + '%');
  const setSongBg = (bg: Bg) => edit((sg) => { sg.defaultBg = bg; sg.bgAuto = false; sg.bgNote = ''; });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-4">
        <ScreenPreview item={item} cfg={{ ...exportCfg }} safeFrac={safeFrac} caption={caption} logo={logo} />
        <div className="relative flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Slides da música">
          {program.map((it, i) => (
            <SlideCard key={s.slides[i].id} index={i} total={total} text={slideText(s.slides[i])} instrumental={!!it.instrumental}
              selected={i === sel} status={slideHasOverrides(s.slides[i]) ? 'alterado' : 'normal'} onSelect={(k) => setUi({ selected: k })} />
          ))}
        </div>
        <div>
          <Button variant="ghost" icon={<SlidersHorizontal size={18} aria-hidden />} disabled={!total} onClick={() => setUi({ drawer: true })}>Avançado do slide {sel + 1}</Button>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <SongStylePanel />
        <Card title="Fundo da música" headingLevel={2}>
          <BackgroundPicker label="Fundo da música" value={s.defaultBg} onChange={setSongBg} pasta={pastaState()}
            sceneSupported={SceneGL.available()} onOpenDiagnostic={() => setUi({ route: 'help' })}
            onUploadImage={(f) => uploadBg(f, 'image', setSongBg)} onUploadVideo={(f) => uploadBg(f, 'video', setSongBg)}
            onSearchImage={ui.online ? () => setImgOpen(true) : undefined} />
          {(s.bgNote || sceneIsLight(s.defaultBg)) && (
            <p className="m-0 text-small text-muted">
              {s.bgNote ? s.bgNote + ' ' : ''}{sceneIsLight(s.defaultBg) ? 'Fundo claro: a letra creme troca sozinha para escura.' : ''}
            </p>
          )}
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2 xl:col-span-2">
        <Button variant="ghost" icon={<Undo2 size={18} aria-hidden />} disabled={!canUndo()} onClick={undo}>Desfazer</Button>
        <Button variant="ghost" icon={<Redo2 size={18} aria-hidden />} disabled={!canRedo()} onClick={redo}>Refazer</Button>
        <span className="flex-1" />
        <Button variant="primary" size="L" disabled={!total} onClick={() => setUi({ step: 'gerar', drawer: false })}>Continuar para Gerar</Button>
      </div>

      <AdvancedDrawer index={sel} />
      <ImageSearchDialog open={imgOpen} onClose={() => setImgOpen(false)} defaultSlides={[sel]} />
    </div>
  );
}
