/* core/churchTemplate.ts — Modelo da igreja e Perfil do telão (Etapa 4, tarefas 5 a 7; D-055 e D-057).
   O modelo define o visual de toda música nova. O perfil define a resolução e a área segura do telão.
   Os 2 ficam no estado da biblioteca, no campo `modeloIgreja` (registro `meta` da tabela `settings`). */
import { BOLD_FONTS, SCRIPT_FONTS } from './fonts.js';
import { SCENES_BY_KEY, SPEED_LEVELS } from './scenes.js';
import { MN_STYLE } from './straightLayout.js';
import type { Bg, Song } from './types.js';

/** Animações da v51 (ANIM_OPTIONS do editor da música). */
export const ANIM_KEYS = ['fade', 'slideup', 'typewriter', 'word', 'zoom', 'foco', 'impacto', 'esquerda', 'letras'];
export const FX_KEYS = ['contorno', 'neon', 'dourado', 'relevo', 'vazado'];
export const REVEAL_KEYS = ['palavra', 'linha', 'tudo'];
/** Resoluções da aba Exportar da v51. */
export const PROFILE_RES = ['1920x1200', '1728x1080', '1280x800', '1920x1080', '1280x720'];
export const LOGO_MAX_BYTES = 512 * 1024;
export const SAFE_MIN = 2, SAFE_MAX = 15;

export interface ChurchTemplate {
  boldFont: string;
  scriptFont: string;
  textColor: string;
  anim: string;
  fx: string | null;
  reveal: string | null;
  layoutMode: 'reto' | 'solto';
  defaultBg: Bg;
  bgSpeed: string;
  /** Imagem (data URL) desenhada no canto de baixo à direita. */
  logo: string | null;
}
export interface ScreenProfile {
  res: string;
  /** Margem de cada lado, em % da largura. null = área da v51 (86% no desenho reto, 88% no solto). */
  margemSegura: number | null;
}
export interface ChurchSettings { template: ChurchTemplate; profile: ScreenProfile }

/** Modelo padrão = música nova da v51 (estilo Meia Noite, fundo de cor). */
export const DEFAULT_TEMPLATE: ChurchTemplate = {
  boldFont: MN_STYLE.bold, scriptFont: MN_STYLE.script, textColor: MN_STYLE.color, anim: MN_STYLE.anim,
  fx: null, reveal: null, layoutMode: MN_STYLE.layout === 'solto' ? 'solto' : 'reto',
  defaultBg: { type: 'color', value: '#0B0C10' }, bgSpeed: 'slow', logo: null,
};
export const DEFAULT_PROFILE: ScreenProfile = { res: '1920x1200', margemSegura: null };

const BG_TYPES = ['color', 'scene', 'image', 'video', 'pasta', 'texture', 'colorflow', 'none'];

function validBg(bg: any): Bg | null {
  if (!bg || typeof bg !== 'object' || BG_TYPES.indexOf(bg.type) < 0) return null;
  if (bg.type === 'scene' && !SCENES_BY_KEY[bg.value]) return null;
  return JSON.parse(JSON.stringify(bg));
}

/** Tamanho em bytes de uma data URL em base64. */
function dataUrlBytes(url: string): number {
  const b64 = url.slice(url.indexOf(',') + 1);
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor(b64.length * 3 / 4) - pad;
}
function validLogo(v: unknown): string | null {
  if (typeof v !== 'string' || !/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,/.test(v)) return null;
  return dataUrlBytes(v) <= LOGO_MAX_BYTES ? v : null;
}

/** Corrige o que veio do banco ou do formulário: valor inválido volta ao padrão. */
export function sanitizeChurchSettings(raw: any): ChurchSettings {
  const t = (raw && raw.template) || {}, p = (raw && raw.profile) || {};
  const D = DEFAULT_TEMPLATE;
  const template: ChurchTemplate = {
    boldFont: BOLD_FONTS.some((f) => f.key === t.boldFont) ? t.boldFont : D.boldFont,
    scriptFont: SCRIPT_FONTS.some((f) => f.key === t.scriptFont) ? t.scriptFont : D.scriptFont,
    textColor: typeof t.textColor === 'string' && /^#[0-9a-f]{6}$/i.test(t.textColor) ? t.textColor : D.textColor,
    anim: ANIM_KEYS.indexOf(t.anim) >= 0 ? t.anim : D.anim,
    fx: FX_KEYS.indexOf(t.fx) >= 0 ? t.fx : null,
    reveal: REVEAL_KEYS.indexOf(t.reveal) >= 0 ? t.reveal : null,
    layoutMode: t.layoutMode === 'solto' || t.layoutMode === 'reto' ? t.layoutMode : D.layoutMode,
    defaultBg: validBg(t.defaultBg) || JSON.parse(JSON.stringify(D.defaultBg)),
    bgSpeed: SPEED_LEVELS[t.bgSpeed] ? t.bgSpeed : D.bgSpeed,
    logo: validLogo(t.logo),
  };
  let m: number | null = null;
  if (typeof p.margemSegura === 'number' && isFinite(p.margemSegura)) m = Math.min(SAFE_MAX, Math.max(SAFE_MIN, Math.round(p.margemSegura)));
  const profile: ScreenProfile = { res: PROFILE_RES.indexOf(p.res) >= 0 ? p.res : DEFAULT_PROFILE.res, margemSegura: m };
  return { template, profile };
}

/** Modelo e perfil do estado da biblioteca (campo `modeloIgreja`). Sem modelo salvo: os padrões. */
export function readChurchSettings(state: any): ChurchSettings {
  return sanitizeChurchSettings(state && state.modeloIgreja);
}

/** Música nova com uma cópia do modelo. Sem modelo salvo, o resultado é a música nova da v51 (openSongEditor). */
export function newSongFromTemplate(s: ChurchSettings, id: string, now: number): Song {
  const t = s.template;
  const song: Song = {
    id, title: '', createdAt: now, defaultBg: JSON.parse(JSON.stringify(t.defaultBg)), bgAuto: false, bgNote: '', ghostOn: false, ghostAuto: false, ghostWord: '',
    defaultAnim: t.anim, bgSpeed: t.bgSpeed, defaultBoldFont: t.boldFont, defaultScriptFont: t.scriptFont,
    defaultTextColor: t.textColor, layoutMode: t.layoutMode, slides: [],
  };
  if (t.fx) song.defaultFx = t.fx;
  if (t.reveal) song.defaultReveal = t.reveal;
  if (t.logo) song.usaLogo = true;
  return song;
}

/** Área segura: margem de N% de cada lado → fração da largura para o texto. null = a da v51. */
export function safeFracFor(margem: number | null): number | null {
  if (margem == null) return null;
  return 1 - 2 * Math.min(SAFE_MAX, Math.max(SAFE_MIN, margem)) / 100;
}

/** Posição do logo: canto de baixo à direita, dentro da área segura; altura de 8% da tela e largura de até 20%. */
export function logoRect(w: number, h: number, imgW: number, imgH: number, safeFrac: number | null): { x: number; y: number; w: number; h: number } {
  let lh = Math.round(h * 0.08);
  let lw = imgH > 0 ? lh * imgW / imgH : lh;
  if (lw > w * 0.2) { lw = w * 0.2; lh = imgW > 0 ? lw * imgH / imgW : lh; }
  const mx = w * (1 - (safeFrac ?? 0.86)) / 2;
  const my = h * 0.05;
  return { x: w - mx - lw, y: h - my - lh, w: lw, h: lh };
}
