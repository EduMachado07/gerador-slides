/* T07 e T08 — Configurações: Modelo da igreja + Perfil do telão, e Pastas e dados. */
import { useRef, useState, type KeyboardEvent } from 'react';
import { buildProgramFromSong } from '../../core/program';
import { safeFracFor, type ChurchSettings } from '../../core/churchTemplate';
import { MN_STYLE } from '../../core/straightLayout';
import { makeExportCfg } from '../../export/exportCfg.js';
import { SceneGL } from '../../render/sceneGL.js';
import { fileToDataUrl, toast } from '../../ui/dom.js';
import { Button, FOCUS_RING } from '../components/Button';
import { Badge } from '../components/Badge';
import { BackgroundPicker } from '../components/BackgroundPicker';
import { Select } from '../components/Fields';
import { Card } from '../components/Layout';
import { ScreenPreview } from '../preview/ScreenPreview';
import { setUi, ui, useVersion } from '../state';
import { getChurchSettings, saveChurchSettings } from '../services/template';
import { pastaState } from '../services/system';
import { ANIM_OPTS, BOLD_OPTS, FX_OPTS, LAYOUT_OPTS, REVEAL_OPTS, RES_OPTS, SCRIPT_OPTS, SPEED_OPTS } from '../options';
import { DataPanel } from './DataPanel';
import { LOGO_MAX_BYTES } from '../../core/churchTemplate';

const SAMPLE = { id: 'exemplo', title: 'Exemplo', slides: [{ id: 'exemplo_s1', lines: [{ text: 'Porque Ele *vive*', style: 'bold' }, { text: 'eu posso crer no amanhã', style: 'script' }], bg: null, anim: null }] };
const SAFE_OPTS = [{ value: '', label: 'Padrão da v51 (7% de cada lado)' }, ...[2, 3, 4, 5, 6, 8, 10, 12, 15].map((n) => ({ value: String(n), label: n + '% de cada lado' }))];

function ChurchTemplateForm() {
  const saved = getChurchSettings();
  const [draft, setDraft] = useState<ChurchSettings>(() => JSON.parse(JSON.stringify(saved)));
  const fileRef = useRef<HTMLInputElement>(null);
  const t = draft.template, p = draft.profile;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const setT = (patch: Partial<ChurchSettings['template']>) => setDraft({ ...draft, template: { ...t, ...patch } });
  const setP = (patch: Partial<ChurchSettings['profile']>) => setDraft({ ...draft, profile: { ...p, ...patch } });
  const song: any = { ...SAMPLE, defaultBoldFont: t.boldFont, defaultScriptFont: t.scriptFont, defaultTextColor: t.textColor, defaultAnim: t.anim, defaultFx: t.fx, defaultReveal: t.reveal, layoutMode: t.layoutMode, defaultBg: t.defaultBg, bgSpeed: t.bgSpeed };
  const item = buildProgramFromSong(song)[0];

  async function pickLogo(f: File) {
    if (f.size > LOGO_MAX_BYTES) { toast('O logo precisa ter até 512 KB. Use uma imagem menor (PNG com fundo transparente fica melhor).'); return; }
    setT({ logo: await fileToDataUrl(f) });
  }
  function save() {
    setDraft(saveChurchSettings(draft));
    toast('Modelo salvo. As músicas novas recebem este visual.');
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
      <div className="flex flex-col gap-4">
        <Card title="Tipografia e cores" actions={dirty ? <Badge tone="warning">alterações sem salvar</Badge> : null}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Fonte principal" value={t.boldFont} options={BOLD_OPTS} onChange={(e) => setT({ boldFont: e.target.value })} />
            <Select label="Fonte cursiva" value={t.scriptFont} options={SCRIPT_OPTS} onChange={(e) => setT({ scriptFont: e.target.value })} />
            <div className="flex flex-col gap-1">
              <label htmlFor="cor-letra" className="text-small font-semibold text-muted">Cor da letra</label>
              <input id="cor-letra" type="color" value={t.textColor} onChange={(e) => setT({ textColor: e.target.value })} className={'h-10 w-20 rounded-field border border-line bg-elevated ' + FOCUS_RING} />
            </div>
            <Select label="Desenho da letra" value={t.layoutMode} options={LAYOUT_OPTS} onChange={(e) => setT({ layoutMode: e.target.value as any })} />
          </div>
        </Card>
        <Card title="Animação">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Animação" value={t.anim} options={ANIM_OPTS} onChange={(e) => setT({ anim: e.target.value })} />
            <Select label="Efeito" value={t.fx || 'nenhum'} options={FX_OPTS} onChange={(e) => setT({ fx: e.target.value === 'nenhum' ? null : e.target.value })} />
            <Select label="Como a letra aparece" value={t.reveal || ''} options={REVEAL_OPTS} onChange={(e) => setT({ reveal: e.target.value || null })} />
            <Select label="Velocidade do fundo" value={t.bgSpeed} options={SPEED_OPTS} onChange={(e) => setT({ bgSpeed: e.target.value })} />
          </div>
        </Card>
        <Card title="Fundo padrão">
          <BackgroundPicker label="Fundo padrão" value={t.defaultBg} onChange={(bg) => setT({ defaultBg: bg })} pasta={pastaState()} sceneSupported={SceneGL.available()}
            onOpenDiagnostic={() => setUi({ route: 'help' })} onUploadImage={(f) => fileToDataUrl(f).then((u: string) => setT({ defaultBg: { type: 'image', value: u } }))} />
        </Card>
        <Card title="Logo (opcional)">
          <p className="m-0 text-small text-muted">O logo aparece no canto de baixo à direita, dentro da área segura, nas músicas criadas com o modelo. Imagem de até 512 KB.</p>
          <div className="flex flex-wrap items-center gap-3">
            {t.logo && <img src={t.logo} alt="Logo da igreja" className="h-12 w-auto rounded-[4px] bg-elevated p-1" />}
            <Button onClick={() => fileRef.current?.click()}>{t.logo ? 'Trocar logo' : 'Escolher logo'}</Button>
            {t.logo && <Button variant="ghost" onClick={() => setT({ logo: null })}>Tirar o logo</Button>}
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" tabIndex={-1} aria-hidden
              onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) pickLogo(f); }} />
          </div>
        </Card>
        <Card title="Telão">
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-1 text-small font-semibold text-muted">Resolução do telão</legend>
            {RES_OPTS.map((o) => (
              <label key={o.value} className="flex items-center gap-2 text-body">
                <input type="radio" name="res-telao" value={o.value} checked={p.res === o.value} onChange={() => setP({ res: o.value })} className={'h-4 w-4 accent-accent ' + FOCUS_RING} />
                {o.label}
              </label>
            ))}
          </fieldset>
          <Select label="Área segura" value={p.margemSegura == null ? '' : String(p.margemSegura)} options={SAFE_OPTS}
            help="Margem interna que o projetor mostra sem corte. A letra fica dentro dela."
            onChange={(e) => setP({ margemSegura: e.target.value ? parseInt(e.target.value, 10) : null })} />
        </Card>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="L" onClick={save} disabled={!dirty}>Salvar modelo</Button>
          <Button variant="ghost" onClick={() => setDraft(JSON.parse(JSON.stringify(saved)))} disabled={!dirty}>Descartar alterações</Button>
          <Button variant="ghost" onClick={() => setDraft({ template: { ...t, boldFont: MN_STYLE.bold, scriptFont: MN_STYLE.script, textColor: MN_STYLE.color, anim: MN_STYLE.anim, fx: null, reveal: null, layoutMode: 'reto', defaultBg: { type: 'color', value: '#0B0C10' }, bgSpeed: 'slow' }, profile: { res: '1920x1200', margemSegura: null } })}>Padrão do app</Button>
        </div>
      </div>
      <div className="xl:sticky xl:top-6 xl:self-start">
        <ScreenPreview item={item} cfg={makeExportCfg({ res: p.res })} safeFrac={safeFracFor(p.margemSegura)} logo={t.logo}
          caption={'Slide de exemplo · ' + p.res.replace('x', '×') + ' · ' + (p.margemSegura == null ? 'área segura padrão' : 'área segura de ' + p.margemSegura + '%')} />
      </div>
    </div>
  );
}

const TABS = [{ key: 'modelo', label: 'Modelo da igreja' }, { key: 'dados', label: 'Pastas e dados' }] as const;

export function SettingsScreen() {
  useVersion();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const cur = ui.settingsTab;
  function onKey(e: KeyboardEvent, i: number) {
    let n = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') n = (i + 1) % 2;
    else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = 1;
    if (n < 0) return;
    e.preventDefault();
    setUi({ settingsTab: TABS[n].key });
    refs.current[n]?.focus();
  }
  return (
    <div className="flex flex-col gap-6 px-4 py-4 md:px-8 md:py-6">
      <h1 className="m-0 text-display">Configurações</h1>
      <div role="tablist" aria-label="Configurações" className="flex gap-6 border-b border-line">
        {TABS.map((t, i) => (
          <button key={t.key} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={'cfg-tab-' + t.key} aria-selected={cur === t.key} aria-controls="cfg-panel"
            tabIndex={cur === t.key ? 0 : -1} onKeyDown={(e) => onKey(e, i)} onClick={() => setUi({ settingsTab: t.key })}
            className={'-mb-px border-b-2 pb-2 text-h2 font-semibold ' + FOCUS_RING + ' ' + (cur === t.key ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink')}>{t.label}</button>
        ))}
      </div>
      <div role="tabpanel" id="cfg-panel" aria-labelledby={'cfg-tab-' + cur}>
        {cur === 'modelo' ? <ChurchTemplateForm key={String(ui.ready)} /> : <DataPanel />}
      </div>
    </div>
  );
}
