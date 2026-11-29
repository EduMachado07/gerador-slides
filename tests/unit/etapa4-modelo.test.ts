// Etapa 4, tarefas 5 a 7: Modelo da igreja e Perfil do telão (D-055, D-057).
// Critério 8.2: uma música nova recebe o modelo da igreja na criação.
import { describe, expect, it } from 'vitest';
import { loadV51 } from '../helpers/v51';
import {
  ANIM_KEYS, DEFAULT_PROFILE, DEFAULT_TEMPLATE, LOGO_MAX_BYTES, PROFILE_RES, logoRect, newSongFromTemplate,
  readChurchSettings, safeFracFor, sanitizeChurchSettings,
} from '../../src/core/churchTemplate';
import { MN_STYLE } from '../../src/core/straightLayout';
import { BOLD_FONTS, SCRIPT_FONTS } from '../../src/core/fonts';

const v51 = loadV51<any>(['ANIM_OPTIONS']);

/** Música nova da v51 (openSongEditor(null), commit ea122ef). */
function v51NewSong(id: string, now: number) {
  return {
    id, title: '', createdAt: now, defaultBg: { type: 'color', value: '#0B0C10' }, bgAuto: false, bgNote: '', ghostOn: false, ghostAuto: false, ghostWord: '',
    defaultAnim: MN_STYLE.anim, bgSpeed: 'slow', defaultBoldFont: MN_STYLE.bold, defaultScriptFont: MN_STYLE.script,
    defaultTextColor: MN_STYLE.color, layoutMode: MN_STYLE.layout, slides: [],
  };
}

function pngDataUrl(bytes: number): string {
  return 'data:image/png;base64,' + Buffer.alloc(bytes, 7).toString('base64');
}

describe('modelo da igreja', () => {
  it('sem modelo salvo, a música nova nasce igual à da v51', () => {
    const s = readChurchSettings({ songs: [] });
    expect(newSongFromTemplate(s, 'id1', 123)).toEqual(v51NewSong('id1', 123));
  });

  it('o modelo padrão é o estilo Meia Noite da v51, com perfil 1920×1200 e área segura da v51', () => {
    expect(DEFAULT_TEMPLATE).toMatchObject({ boldFont: MN_STYLE.bold, scriptFont: MN_STYLE.script, textColor: MN_STYLE.color, anim: MN_STYLE.anim, layoutMode: MN_STYLE.layout, bgSpeed: 'slow', fx: null, reveal: null, logo: null });
    expect(DEFAULT_PROFILE).toEqual({ res: '1920x1200', margemSegura: null });
    expect(PROFILE_RES).toEqual(['1920x1200', '1728x1080', '1280x800', '1920x1080', '1280x720']);
  });

  it('as animações do modelo são as da v51', () => {
    expect(ANIM_KEYS).toEqual(v51.ANIM_OPTIONS);
  });

  it('a música nova recebe uma cópia do modelo na criação', () => {
    const state = {
      songs: [],
      modeloIgreja: {
        template: { boldFont: BOLD_FONTS[3].key, scriptFont: SCRIPT_FONTS[2].key, textColor: '#ffeeaa', anim: 'zoom', fx: 'neon', reveal: 'linha', layoutMode: 'solto', defaultBg: { type: 'scene', value: 'agua_mar' }, bgSpeed: 'mid', logo: null },
        profile: { res: '1920x1080', margemSegura: 5 },
      },
    };
    const s = readChurchSettings(state);
    const song = newSongFromTemplate(s, 'id2', 9);
    expect(song).toMatchObject({
      id: 'id2', title: '', createdAt: 9, defaultBoldFont: BOLD_FONTS[3].key, defaultScriptFont: SCRIPT_FONTS[2].key, defaultTextColor: '#ffeeaa',
      defaultAnim: 'zoom', defaultFx: 'neon', defaultReveal: 'linha', layoutMode: 'solto', defaultBg: { type: 'scene', value: 'agua_mar' }, bgSpeed: 'mid', slides: [],
    });
    expect(song.usaLogo).toBeUndefined();
    song.defaultBg!.value = 'outro';
    expect(state.modeloIgreja.template.defaultBg.value).toBe('agua_mar');
  });

  it('com logo no modelo, a música nova marca o uso do logo', () => {
    const s = readChurchSettings({ songs: [], modeloIgreja: { template: { logo: pngDataUrl(100) } } });
    expect(newSongFromTemplate(s, 'id3', 1).usaLogo).toBe(true);
  });

  it('valores inválidos voltam ao padrão', () => {
    const out = sanitizeChurchSettings({
      template: { boldFont: 'nao-existe', anim: 'voar', layoutMode: 'torto', textColor: 'azul', bgSpeed: 'turbo', fx: 'x', reveal: 'y', defaultBg: { type: 'foguete' } },
      profile: { res: '800x600', margemSegura: 40 },
    });
    expect(out.template).toEqual(DEFAULT_TEMPLATE);
    expect(out.profile).toEqual({ res: '1920x1200', margemSegura: 15 });
    expect(sanitizeChurchSettings({ profile: { margemSegura: 0 } }).profile.margemSegura).toBe(2);
    expect(sanitizeChurchSettings(null)).toEqual({ template: DEFAULT_TEMPLATE, profile: DEFAULT_PROFILE });
  });

  it('o logo aceita só imagem de até 512 KB', () => {
    expect(LOGO_MAX_BYTES).toBe(512 * 1024);
    expect(sanitizeChurchSettings({ template: { logo: pngDataUrl(LOGO_MAX_BYTES) } }).template.logo).toBe(pngDataUrl(LOGO_MAX_BYTES));
    expect(sanitizeChurchSettings({ template: { logo: pngDataUrl(LOGO_MAX_BYTES + 1) } }).template.logo).toBeNull();
    expect(sanitizeChurchSettings({ template: { logo: 'data:text/html;base64,PGI+' } }).template.logo).toBeNull();
  });
});

describe('perfil do telão', () => {
  it('área segura: null mantém a v51; N% de cada lado vira a fração da largura', () => {
    expect(safeFracFor(null)).toBeNull();
    expect(safeFracFor(7)).toBeCloseTo(0.86, 10);
    expect(safeFracFor(5)).toBeCloseTo(0.9, 10);
    expect(safeFracFor(30)).toBeCloseTo(0.7, 10);
    expect(safeFracFor(0)).toBeCloseTo(0.96, 10);
  });

  it('o logo fica no canto de baixo à direita, dentro da área segura', () => {
    for (const safe of [null, 0.9, 0.7]) {
      const r = logoRect(1920, 1080, 400, 200, safe);
      const margin = 1920 * (1 - (safe ?? 0.86)) / 2;
      expect(r.h).toBe(Math.round(1080 * 0.08));
      expect(r.w).toBeCloseTo(r.h * 2, 0);
      expect(r.x + r.w).toBeCloseTo(1920 - margin, 0);
      expect(r.y + r.h).toBeLessThanOrEqual(1080 * 0.95 + 0.5);
      expect(r.x).toBeGreaterThan(0);
    }
    const wide = logoRect(1920, 1080, 4000, 100, null);
    expect(wide.w).toBeLessThanOrEqual(1920 * 0.2 + 0.5);
  });
});
