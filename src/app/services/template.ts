/* app/services/template.ts — Modelo da igreja e Perfil do telão (T07; D-055, D-057). */
import { store } from '../../core/store';
import { readChurchSettings, safeFracFor, sanitizeChurchSettings, type ChurchSettings } from '../../core/churchTemplate';
import { scheduleSave } from '../../storage/library.js';
import { exportCfg, setExportCfg } from '../../export/exportCfg.js';
import { loadSongForExport } from '../../export/queue.js';
import type { Song } from '../../core/types';
import { bump } from '../state';

export function getChurchSettings(): ChurchSettings {
  return readChurchSettings(store.state);
}

export function saveChurchSettings(s: ChurchSettings): ChurchSettings {
  const clean = sanitizeChurchSettings(s);
  store.state.modeloIgreja = clean;
  scheduleSave();
  applyProfile(null);
  bump();
  return clean;
}

/** Perfil do telão na configuração da geração: resolução (se o Claude não ditou outra), área segura e logo. */
export function applyProfile(song: Song | null): void {
  const s = getChurchSettings();
  const patch: Record<string, unknown> = { safeFrac: safeFracFor(s.profile.margemSegura) };
  patch.logo = song && song.usaLogo && s.template.logo ? s.template.logo : null;
  if (!(song && song.exportCfg && (song.exportCfg as any).res)) patch.res = s.profile.res;
  setExportCfg(patch);
}

/** Prepara a geração da música (mesmo caminho da fila da v51: programa, ajustes do Claude, entrada das linhas) + perfil. */
export function prepareExport(song: Song): void {
  loadSongForExport(song);
  applyProfile(song);
}

export function currentRes(): string { return String(exportCfg.res); }
