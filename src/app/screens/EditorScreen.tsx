/* Editor da música: título, estado do salvamento e os 3 passos (Letra → Visual → Gerar). */
import { useEffect } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Stepper, type Step } from '../components/Layout';
import { FOCUS_RING } from '../components/Button';
import { setUi, ui, useVersion } from '../state';
import { closeEditor, redo, song, undo } from '../services/editor';
import { LyricsStep } from './LyricsStep';
import { VisualStep } from './VisualStep';
import { GenerateStep } from './GenerateStep';

export function EditorScreen() {
  useVersion();
  const s = song();
  /* Ctrl+Z e Ctrl+Y (ou Ctrl+Shift+Z) fora dos campos de texto, como na v51. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || ui.route !== 'editor') return;
      const k = String(e.key).toLowerCase(), isRedo = (k === 'y' && !e.shiftKey) || (k === 'z' && e.shiftKey);
      if (!isRedo && !(k === 'z' && !e.shiftKey)) return;
      const t = e.target as HTMLElement | null, tag = t && t.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !/^(checkbox|radio|button|range|color|file)$/.test((t as HTMLInputElement).type))) return;
      e.preventDefault();
      if (isRedo) redo(); else undo();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  if (!s) return null;
  const hasSlides = (s.slides || []).length > 0;
  const canGo = (st: Step) => st === 'letra' || hasSlides;
  return (
    <div className="flex flex-col gap-5 px-4 py-4 md:px-8 md:py-6">
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={closeEditor} className={'flex items-center gap-1 rounded-field text-small text-muted hover:text-ink ' + FOCUS_RING}>
          <ChevronLeft size={18} aria-hidden /> Voltar para Músicas
        </button>
      </div>
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="m-0 min-w-0 flex-1 truncate text-display">{String(s.title || '').trim() || 'Nova música'}</h1>
        <span className={'text-small ' + (ui.saveText === 'erro ao salvar' ? 'text-danger' : 'text-success')} aria-live="polite">{ui.saveText}</span>
      </header>
      <Stepper current={ui.step} canGo={canGo} onGo={(st) => setUi({ step: st, drawer: false })} />
      {ui.step === 'letra' ? <LyricsStep /> : ui.step === 'visual' ? <VisualStep /> : <GenerateStep />}
    </div>
  );
}
