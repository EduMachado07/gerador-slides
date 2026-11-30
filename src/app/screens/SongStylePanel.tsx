/* StylePicker (T03) e "Fonte e animação da música": o estilo vale para todos os slides da música. */
import { Palette, RefreshCw, Shuffle, Sparkles } from 'lucide-react';
import { BOLD_FONTS, SCRIPT_FONTS, boldFontDef, scriptFontDef } from '../../core/fonts';
import { MN_STYLE } from '../../core/straightLayout';
import { ANIM_KEYS } from '../../core/churchTemplate';
import { pickRandom } from '../../core/util';
import { refreshGhost } from '../../core/style';
import { applyThemeToSong, songLyricsText } from '../../ui/theme.js';
import { sceneThumb } from '../../ui/sceneThumbs.js';
import { toast } from '../../ui/dom.js';
import type { Song } from '../../core/types';
import { Button, FOCUS_RING } from '../components/Button';
import { Checkbox, Select, TextField } from '../components/Fields';
import { Card } from '../components/Layout';
import { edit, song } from '../services/editor';
import { getChurchSettings } from '../services/template';
import { ANIM_OPTS, BOLD_OPTS, FX_OPTS, LAYOUT_OPTS, REVEAL_OPTS, SCALE_OPTS, SCRIPT_OPTS, SPEED_OPTS, withCurrent } from '../options';

/* Etapa 5 (D-070): altura do texto em todos os slides da música. O slide pode trocar no painel Avançado. */
const VALIGN_SONG_OPTS = [{ value: 'center', label: 'Centro' }, { value: 'top', label: 'Em cima' }, { value: 'bottom', label: 'Embaixo' }];

function matchesTemplate(s: Song): boolean {
  const t = getChurchSettings().template;
  return s.defaultBoldFont === t.boldFont && s.defaultScriptFont === t.scriptFont && s.defaultTextColor === t.textColor && s.defaultAnim === t.anim &&
    (s.defaultFx || null) === t.fx && (s.defaultReveal || null) === t.reveal && (s.layoutMode || 'reto') === t.layoutMode &&
    JSON.stringify(s.defaultBg) === JSON.stringify(t.defaultBg) && (s.bgSpeed || 'slow') === t.bgSpeed;
}
function matchesMeiaNoite(s: Song): boolean {
  return s.defaultBoldFont === MN_STYLE.bold && s.defaultScriptFont === MN_STYLE.script && s.defaultTextColor === MN_STYLE.color &&
    s.defaultAnim === MN_STYLE.anim && (s.layoutMode || 'reto') === MN_STYLE.layout && !s.defaultFx && !s.defaultReveal;
}

function StyleCard({ title, on, onClick, children, icon }: { title: string; on?: boolean; onClick: () => void; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on === undefined ? undefined : on} onClick={onClick}
      className={'flex flex-col gap-1.5 overflow-hidden rounded-card border-2 bg-elevated p-1.5 text-left ' + FOCUS_RING + ' ' + (on ? 'border-accent' : 'border-transparent hover:border-line')}>
      <span className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-[6px] bg-base">{children}</span>
      <span className="flex items-center gap-1 px-1 text-small font-semibold">{icon}{title}</span>
    </button>
  );
}

export function SongStylePanel() {
  const s = song()!;
  const t = getChurchSettings().template;
  const bold = boldFontDef(s.defaultBoldFont), script = scriptFontDef(s.defaultScriptFont);
  const sample = (b: string, sc: string, color: string) => (
    <span className="flex flex-col items-center leading-none" style={{ color }}>
      <span style={{ fontFamily: boldFontDef(b).css, fontSize: 20 }}>PORQUE</span>
      <span style={{ fontFamily: scriptFontDef(sc).css, fontSize: 18 }}>Ele vive</span>
    </span>
  );
  function applyTemplate() {
    edit((sg) => {
      sg.defaultBoldFont = t.boldFont; sg.defaultScriptFont = t.scriptFont; sg.defaultTextColor = t.textColor; sg.defaultAnim = t.anim;
      sg.layoutMode = t.layoutMode; sg.defaultBg = JSON.parse(JSON.stringify(t.defaultBg)); sg.bgSpeed = t.bgSpeed; sg.bgAuto = false; sg.bgNote = '';
      if (t.fx) sg.defaultFx = t.fx; else delete sg.defaultFx;
      if (t.reveal) sg.defaultReveal = t.reveal; else delete sg.defaultReveal;
      if (t.logo) sg.usaLogo = true;
    });
    toast('Modelo da igreja aplicado.');
  }
  function meiaNoite() {
    edit((sg) => {
      sg.defaultBoldFont = MN_STYLE.bold; sg.defaultScriptFont = MN_STYLE.script; sg.defaultTextColor = MN_STYLE.color; sg.defaultAnim = MN_STYLE.anim; sg.layoutMode = MN_STYLE.layout;
      delete sg.defaultFx; delete sg.defaultReveal;
    });
    toast('Estilo Meia Noite aplicado (fonte, cor, animação e desenho).');
  }
  function suggest() {
    let sug: any = null;
    edit((sg) => { sug = applyThemeToSong(sg, sg.title, songLyricsText(sg), true); });
    toast(sug ? 'Fundo sugerido: ' + sug.label + '.' : 'Nenhum tema reconhecido no título nem na letra — mantive o fundo atual.');
  }
  function reroll() {
    edit((sg) => { sg.defaultAnim = pickRandom(ANIM_KEYS); sg.defaultBoldFont = pickRandom(BOLD_FONTS).key; sg.defaultScriptFont = pickRandom(SCRIPT_FONTS).key; });
    toast('Nova combinação sorteada.');
  }
  const tplBg = t.defaultBg;
  return (
    <Card title="Estilo">
      <div className="grid grid-cols-2 gap-2">
        <StyleCard title="Modelo da igreja" on={matchesTemplate(s)} onClick={applyTemplate}>
          {tplBg.type === 'scene' ? <img src={sceneThumb(tplBg.value)} alt="" className="h-full w-full object-cover" /> : sample(t.boldFont, t.scriptFont, t.textColor)}
        </StyleCard>
        <StyleCard title="Meia Noite" on={matchesMeiaNoite(s)} onClick={meiaNoite}>{sample(MN_STYLE.bold, MN_STYLE.script, MN_STYLE.color)}</StyleCard>
        <StyleCard title="Fundo pelo tema" icon={<Sparkles size={14} aria-hidden />} onClick={suggest}><Palette size={28} aria-hidden className="text-accent" /></StyleCard>
        <StyleCard title="Sortear" icon={<Shuffle size={14} aria-hidden />} onClick={reroll}><span style={{ fontFamily: bold.css, fontSize: 18 }}>Aa</span>&nbsp;<span style={{ fontFamily: script.css, fontSize: 18 }}>Aa</span></StyleCard>
      </div>
      <details className="group">
        <summary className={'cursor-pointer rounded-field text-body font-semibold ' + FOCUS_RING}>Fonte e animação da música</summary>
        <div className="mt-3 flex flex-col gap-3">
          <Select label="Fonte principal" value={s.defaultBoldFont || MN_STYLE.bold} options={BOLD_OPTS} onChange={(e) => edit((sg) => { sg.defaultBoldFont = e.target.value; })} />
          <Select label="Fonte cursiva" value={s.defaultScriptFont || MN_STYLE.script} options={SCRIPT_OPTS} onChange={(e) => edit((sg) => { sg.defaultScriptFont = e.target.value; })} />
          <label className="flex items-center gap-2 text-small text-muted">
            <input type="color" value={s.defaultTextColor || MN_STYLE.color} onChange={(e) => edit((sg) => { sg.defaultTextColor = e.target.value; }, 'color')}
              className={'h-9 w-14 rounded-field border border-line bg-elevated ' + FOCUS_RING} />
            Cor da letra da música
          </label>
          <Select label="Animação da música" value={s.defaultAnim || MN_STYLE.anim} options={ANIM_OPTS} onChange={(e) => edit((sg) => { sg.defaultAnim = e.target.value; })} />
          <Select label="Efeito da letra" value={s.defaultFx || 'nenhum'} options={FX_OPTS} onChange={(e) => edit((sg) => { sg.defaultFx = e.target.value !== 'nenhum' ? e.target.value : null as any; })} />
          <Select label="Como a letra aparece" value={s.defaultReveal || ''} options={REVEAL_OPTS} onChange={(e) => edit((sg) => { sg.defaultReveal = e.target.value || null as any; })} />
          <Select label="Tamanho do texto da música" value={s.defaultScale ? String(s.defaultScale) : ''}
            options={withCurrent(SCALE_OPTS, s.defaultScale ? String(s.defaultScale) : '', (v) => Math.round(parseFloat(v) * 100) + '% (definido pelo Claude)')}
            onChange={(e) => edit((sg) => { sg.defaultScale = e.target.value ? parseFloat(e.target.value) : null as any; })} />
          <Select label="Altura do texto da música" value={s.defaultVAlign || 'center'} options={VALIGN_SONG_OPTS}
            onChange={(e) => edit((sg) => { if (e.target.value === 'top' || e.target.value === 'bottom') sg.defaultVAlign = e.target.value; else delete sg.defaultVAlign; })} />
          <Select label="Desenho da letra" value={s.layoutMode === 'solto' ? 'solto' : 'reto'} options={LAYOUT_OPTS} onChange={(e) => edit((sg) => { sg.layoutMode = e.target.value === 'solto' ? 'solto' : 'reto'; })} />
          <Select label="Velocidade do fundo animado" value={s.bgSpeed || 'slow'} options={SPEED_OPTS} onChange={(e) => edit((sg) => { sg.bgSpeed = e.target.value; })} />
          <Checkbox label="Palavra grande desfocada atrás da letra" checked={!!s.ghostOn}
            onChange={(e) => edit((sg) => { sg.ghostOn = e.target.checked; if (sg.ghostOn && !sg.ghostWord) { sg.ghostAuto = true; refreshGhost(sg); } })} />
          {s.ghostOn && (
            <div className="flex items-end gap-2">
              <div className="flex-1"><TextField label="Palavra desfocada" value={s.ghostWord || ''} onChange={(e) => edit((sg) => { sg.ghostWord = e.target.value.toUpperCase(); sg.ghostAuto = false; }, 'ghost')} /></div>
              <Button variant="ghost" icon={<RefreshCw size={16} aria-hidden />} onClick={() => edit((sg) => { sg.ghostAuto = true; sg.ghostOn = true; refreshGhost(sg); if (!sg.ghostWord) toast('Não achei uma palavra boa no título — escreva a que quiser.'); })}>Sugerir</Button>
            </div>
          )}
        </div>
      </details>
    </Card>
  );
}
