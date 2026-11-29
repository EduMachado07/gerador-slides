/* app/services/autoBuild.ts — "Montar tudo sozinho" na interface nova.
   Mesmas regras da v51 (ui/autoBuild.js, completeAutomaticSong): slides pela letra, refrão, palavra desfocada,
   fundo pelo tema e tamanhos das palavras do refrão. Com slides já montados que combinam com a letra, o app usa os slides. */
import { store } from '../../core/store';
import { refreshGhost } from '../../core/style';
import { buildSlidesFromLyrics } from '../../core/lyrics';
import { adoptAutoOnSlides, autoSizesForSong, bgIsUntouched, slidesHaveWork, slidesMatchLyrics } from '../../ui/autoBuild.js';
import { applyThemeToSong, songLyricsText } from '../../ui/theme.js';
import { currentPreset } from '../../ui/suggestions.js';
import { confirmDialog } from '../../ui/dialogs.js';
import { toast } from '../../ui/dom.js';
import { edit, song } from './editor';
import { setUi } from '../state';

export interface AutoResult { ok: boolean; message: string }

/** Opções de divisão (v51 getSplitOptions, sem ler a tela). */
export function splitOptions(perSlide: number, dedupe: boolean) {
  const pr = currentPreset();
  return { perSlide, dedupe, chorusBg: pr && pr.sceneB ? { type: 'scene' as const, value: pr.sceneB } : null };
}

/** `fromScratch`: "Refazer do zero" (v51 btnAutoRebuild). */
export async function autoBuild(raw: string, perSlide: number, dedupe: boolean, fromScratch = false): Promise<AutoResult> {
  const s = song();
  if (!s) return { ok: false, message: '' };
  if (!String(s.title || '').trim()) { toast('Digite o título da música primeiro — ele vira o nome da pasta dos vídeos.'); return { ok: false, message: '' }; }
  const work = slidesHaveWork(s);
  if (fromScratch) {
    if (!raw.trim()) { toast('Falta a letra no campo: cole ou busque a letra para refazer do zero.'); return { ok: false, message: '' }; }
    if (work && !(await confirmDialog('Refazer do zero?', 'Os slides atuais são jogados fora e refeitos a partir da letra do campo; o que você apagou volta e o que você ajustou à mão (divisão, estilos, tamanhos, fundos) é substituído pela escolha do app. O botão Desfazer volta.'))) return { ok: false, message: '' };
  } else if (!work && !raw.trim()) {
    toast('Falta a letra: busque a música ou cole a letra primeiro.');
    return { ok: false, message: '' };
  }
  const keep = !fromScratch && work && (!raw.trim() || slidesMatchLyrics(s, raw));
  if (!fromScratch && work && !keep) {
    const ok = await confirmDialog('Montar tudo sozinho de novo?', 'Os slides que estão na música não parecem ser desta letra do campo. Se continuar, eles são refeitos a partir da letra e o que você ajustou à mão (divisão, estilos, tamanhos, fundos) é substituído pela escolha do app. O botão Desfazer volta.');
    if (!ok) return { ok: false, message: '' };
  }
  const clean = String(raw || '').replace(/\r\n/g, '\n').trim();
  const nLines = clean.split('\n').map((l) => l.trim()).filter((l) => l.length > 0).length;
  if (!keep && nLines < 3) return { ok: false, message: 'A letra parece incompleta. Não montei os slides.' };
  store.autoSavedIds.add(s.id);
  let nRef = 0, nSized = 0;
  const title = String(s.title).trim();
  edit((sg) => {
    if (keep) {
      nRef = adoptAutoOnSlides(sg, raw);
      if (!sg.ghostOn && !sg.ghostWord) { sg.ghostOn = true; sg.ghostAuto = true; }
      if (sg.ghostOn && sg.ghostAuto !== false) refreshGhost(sg);
      if (bgIsUntouched(sg)) applyThemeToSong(sg, title, songLyricsText(sg) || clean, false);
      else sg.bgNote = 'Mantive o fundo que você já tinha escolhido.';
    } else {
      sg.bgAuto = true; sg.ghostOn = true; sg.ghostAuto = true;
      refreshGhost(sg);
      sg.slides = buildSlidesFromLyrics(clean, splitOptions(perSlide, dedupe));
      applyThemeToSong(sg, title, clean, false);
    }
    nSized = autoSizesForSong(sg);
  });
  setUi({ selected: 0 });
  const n = s.slides.length;
  const message = keep
    ? 'Pronto! Usei os seus ' + n + ' slides — nada foi refeito. Por cima: ' + (nRef ? 'refrão marcado em ' + nRef + ' slide(s)' : 'nenhum refrão novo achado') + (nSized ? ', tamanhos das palavras do refrão' : '') + '. ' + (s.bgNote || '')
    : 'Pronto! "' + title + '" montada com ' + n + ' slides e salva. ' + (s.bgNote || '') + (nSized ? ' Tamanhos das palavras do refrão: palpite do app.' : '');
  toast(keep ? 'Usei os seus slides e apliquei o resto por cima — Desfazer volta.' : 'Música montada e salva — Desfazer volta.');
  return { ok: true, message };
}
