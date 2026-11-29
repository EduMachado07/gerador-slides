/* BackgroundPicker — seletor de fundo do Figma (abas Cenas, Pasta, Imagem, Cor).
   Os fundos são os da v51: cena, vídeo da pasta, imagem, vídeo enviado, cor, fluxo de cor, textura (papel) e nenhum. */
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { FolderOpen, Image as ImageIcon, Film, Search } from 'lucide-react';
import { SCENES } from '../../core/scenes';
import type { Bg } from '../../core/types';
import { TEXTURE_PRESETS } from '../../render/background.js';
import { sceneThumb } from '../../ui/sceneThumbs.js';
import { Button, FOCUS_RING } from './Button';

export type BgTab = 'cenas' | 'pasta' | 'imagem' | 'cor';
const TABS: { key: BgTab; label: string }[] = [
  { key: 'cenas', label: 'Cenas' }, { key: 'pasta', label: 'Pasta' }, { key: 'imagem', label: 'Imagem' }, { key: 'cor', label: 'Cor' },
];

export interface PastaEntry { path: string; name: string; thumb?: string; tags?: string }
export interface PastaState {
  status: 'sem-suporte' | 'sem-pasta' | 'sem-permissao' | 'carregando' | 'pronta';
  entries: PastaEntry[];
  folderName?: string;
  onAllow?: () => void;
  onChoose?: () => void;
  /** Aviso extra (iPhone, D-068): a pasta vale só nesta sessão. */
  note?: string;
}

export interface BackgroundPickerProps {
  label: string;
  value: Bg | null | undefined;
  onChange: (bg: Bg) => void;
  pasta?: PastaState;
  sceneSupported?: boolean;
  error?: string;
  disabled?: boolean;
  onUploadImage?: (file: File) => void;
  onUploadVideo?: (file: File) => void;
  onSearchImage?: () => void;
  onOpenDiagnostic?: () => void;
  /** Valor "Igual à música" (fundo do slide): mostra a opção e usa null. */
  allowInherit?: boolean;
  onInherit?: () => void;
}

export function tabOf(bg: Bg | null | undefined): BgTab {
  const t = bg && bg.type;
  if (t === 'scene') return 'cenas';
  if (t === 'pasta') return 'pasta';
  if (t === 'image' || t === 'video') return 'imagem';
  return 'cor';
}

const CHIP = 'rounded-field border px-3 py-1.5 text-small font-semibold disabled:opacity-45 ' + FOCUS_RING;
function chip(on: boolean) { return CHIP + ' ' + (on ? 'border-accent bg-accent/15 text-accent' : 'border-line bg-elevated text-ink hover:border-muted'); }

export function BackgroundPicker(p: BackgroundPickerProps) {
  const { label, value, onChange, disabled } = p;
  const bg: Bg = value || { type: 'color', value: '#0B0C10' };
  const [tab, setTab] = useState<BgTab>(tabOf(value));
  const ids = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    let n = -1;
    if (e.key === 'ArrowRight') n = (i + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = TABS.length - 1;
    if (n < 0) return;
    e.preventDefault();
    setTab(TABS[n].key);
    tabRefs.current[n]?.focus();
  }

  let panel: ReactNode = null;
  if (tab === 'cenas') {
    panel = (
      <div className="flex flex-col gap-2">
        {p.sceneSupported === false && (
          <p role="status" className="m-0 rounded-field border border-warning/40 bg-warning/10 p-2 text-small text-ink">
            Este computador não mostra as cenas animadas (WebGL2): o vídeo sairia com um degradê escuro.{' '}
            <a href="#ajuda" className="font-semibold text-accent underline" onClick={(e) => { e.preventDefault(); p.onOpenDiagnostic?.(); }}>Abrir o diagnóstico</a>
          </p>
        )}
        <div className="grid grid-cols-3 gap-2">
          {SCENES.map((sc) => {
            const on = bg.type === 'scene' && bg.value === sc.key;
            return (
              <button key={sc.key} type="button" disabled={disabled} aria-pressed={on} aria-label={String(sc.num).padStart(2, '0') + ' · ' + sc.label}
                title={sc.label} onClick={() => onChange({ type: 'scene', value: sc.key })}
                className={'overflow-hidden rounded-[6px] border-2 disabled:opacity-45 ' + FOCUS_RING + ' ' + (on ? 'border-accent' : 'border-transparent hover:border-line')}>
                <img src={sceneThumb(sc.key)} alt="" className="block aspect-video w-full object-cover" />
              </button>
            );
          })}
        </div>
        <p className="m-0 text-small text-muted">17 cenas animadas · loop sem emenda</p>
      </div>
    );
  } else if (tab === 'pasta') {
    const ps: PastaState = p.pasta || { status: 'sem-pasta', entries: [] };
    panel = (
      <div className="flex flex-col gap-2">
        {ps.status === 'sem-suporte' && <p className="m-0 text-small text-muted">Este navegador não abre pastas do computador. Use o Google Chrome ou o Microsoft Edge atualizado.</p>}
        {ps.status === 'sem-pasta' && <>
          <p className="m-0 text-small text-muted">{ps.note ? 'Escolha a pasta com os vídeos de fundo.' : 'Escolha a pasta com os vídeos de fundo (uma vez só).'}</p>
          <Button icon={<FolderOpen size={18} aria-hidden />} onClick={ps.onChoose} disabled={disabled || !ps.onChoose}>Escolher pasta de fundos</Button>
        </>}
        {ps.status === 'sem-permissao' && <>
          <p className="m-0 text-small text-warning">O Chrome precisa da sua permissão para ler a pasta{ps.folderName ? ' “' + ps.folderName + '”' : ''}.</p>
          <Button variant="primary" onClick={ps.onAllow} disabled={disabled || !ps.onAllow}>Permitir</Button>
        </>}
        {ps.status === 'carregando' && <p className="m-0 text-small text-muted">Lendo a pasta…</p>}
        {ps.status === 'pronta' && (
          ps.entries.length ? (
            <ul className="m-0 grid max-h-64 list-none grid-cols-2 gap-2 overflow-auto p-0" aria-label="Vídeos da pasta">
              {ps.entries.map((e) => {
                const on = bg.type === 'pasta' && bg.value === e.path;
                return (
                  <li key={e.path}>
                    <button type="button" disabled={disabled} aria-pressed={on} title={e.path} onClick={() => onChange({ type: 'pasta', value: e.path })}
                      className={'flex w-full flex-col overflow-hidden rounded-[6px] border-2 bg-elevated text-left disabled:opacity-45 ' + FOCUS_RING + ' ' + (on ? 'border-accent' : 'border-transparent hover:border-line')}>
                      {e.thumb ? <img src={e.thumb} alt="" className="aspect-video w-full object-cover" /> : <span className="flex aspect-video w-full items-center justify-center text-muted"><Film size={20} aria-hidden /></span>}
                      <span className="truncate px-1.5 py-1 text-[12px]">{e.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="m-0 text-small text-muted">A pasta não tem vídeos (.mp4, .m4v, .webm ou .mov).</p>
        )}
        {ps.note && <p className="m-0 text-small text-muted">{ps.note}</p>}
        {ps.note && ps.status === 'pronta' && ps.onChoose && <Button className="self-start" icon={<FolderOpen size={18} aria-hidden />} onClick={ps.onChoose} disabled={disabled}>Escolher outra pasta</Button>}
      </div>
    );
  } else if (tab === 'imagem') {
    panel = (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <FileButton label="Enviar imagem" accept="image/*" icon={<ImageIcon size={18} aria-hidden />} disabled={disabled} onFile={(f) => p.onUploadImage?.(f)} />
          <FileButton label="Enviar vídeo" accept="video/*" icon={<Film size={18} aria-hidden />} disabled={disabled} onFile={(f) => p.onUploadVideo?.(f)} />
          {p.onSearchImage && <Button icon={<Search size={18} aria-hidden />} disabled={disabled} onClick={p.onSearchImage}>Buscar imagem na internet</Button>}
        </div>
        {(bg.type === 'image' || bg.type === 'video') && bg.value && (
          bg.type === 'image'
            ? <img src={bg.value} alt="Imagem de fundo escolhida" className="max-h-28 w-auto self-start rounded-[6px]" />
            : <video src={bg.value} muted className="max-h-28 w-auto self-start rounded-[6px]" aria-label="Vídeo de fundo escolhido" />
        )}
        {bg.type === 'image' && bg.attribution && <p className="m-0 text-small text-muted">Imagem: {bg.attribution.creator} · {bg.attribution.license}</p>}
      </div>
    );
  } else {
    panel = (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={disabled} aria-pressed={bg.type === 'color'} className={chip(bg.type === 'color')}
            onClick={() => onChange({ type: 'color', value: bg.type === 'color' && bg.value ? bg.value : '#0B0C10' })}>Cor sólida</button>
          <button type="button" disabled={disabled} aria-pressed={bg.type === 'colorflow'} className={chip(bg.type === 'colorflow')}
            onClick={() => onChange({ type: 'colorflow', value: bg.type === 'colorflow' && bg.value ? bg.value : 4 })}>Fluxo de cor</button>
          <button type="button" disabled={disabled} aria-pressed={bg.type === 'texture'} className={chip(bg.type === 'texture')}
            onClick={() => onChange({ type: 'texture', value: bg.type === 'texture' && bg.value ? bg.value : 'paper' })}>Papel</button>
          <button type="button" disabled={disabled} aria-pressed={bg.type === 'none'} className={chip(bg.type === 'none')}
            onClick={() => onChange({ type: 'none', value: null })}>Nenhum (preto)</button>
        </div>
        {bg.type === 'color' && (
          <label className="flex items-center gap-2 text-small text-muted">
            <input type="color" disabled={disabled} value={bg.value || '#0B0C10'} onChange={(e) => onChange({ type: 'color', value: e.target.value })}
              className={'h-9 w-14 rounded-field border border-line bg-elevated ' + FOCUS_RING} />
            Cor do fundo
          </label>
        )}
        {bg.type === 'colorflow' && (
          <label className="flex items-center gap-2 text-small text-muted">
            Mudar a cor a cada
            <input type="number" min={1} max={50} disabled={disabled} value={bg.value || 4}
              onChange={(e) => onChange({ type: 'colorflow', value: parseInt(e.target.value, 10) || 4 })}
              className={'h-9 w-16 rounded-field border border-line bg-elevated px-2 text-ink ' + FOCUS_RING} />
            slide(s)
          </label>
        )}
        {bg.type === 'texture' && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Textura">
            {TEXTURE_PRESETS.map((t: { key: string; label: string }) => (
              <button key={t.key} type="button" disabled={disabled} aria-pressed={bg.value === t.key} aria-label={'Textura: ' + t.label} className={chip(bg.value === t.key)}
                onClick={() => onChange({ type: 'texture', value: t.key })}>{t.label}</button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {p.allowInherit && (
        <button type="button" disabled={disabled} aria-pressed={!value} className={chip(!value) + ' self-start'} onClick={() => p.onInherit?.()}>Igual à música</button>
      )}
      <div role="tablist" aria-label={label} className="flex gap-4 border-b border-line">
        {TABS.map((t, i) => {
          const on = tab === t.key;
          return (
            <button key={t.key} ref={(el) => { tabRefs.current[i] = el; }} type="button" role="tab" id={ids + t.key} aria-selected={on}
              aria-controls={ids + 'panel'} tabIndex={on ? 0 : -1} disabled={disabled}
              onClick={() => setTab(t.key)} onKeyDown={(e) => onTabKey(e, i)}
              className={'-mb-px border-b-2 px-0.5 pb-1.5 text-body font-semibold disabled:opacity-45 ' + FOCUS_RING + ' ' + (on ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-ink')}>
              {t.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={ids + 'panel'} aria-labelledby={ids + tab}>{panel}</div>
      {p.error && <p role="alert" className="m-0 text-small text-danger">{p.error}</p>}
    </div>
  );
}

function FileButton({ label, accept, icon, disabled, onFile }: { label: string; accept: string; icon: ReactNode; disabled?: boolean; onFile: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button icon={icon} disabled={disabled} onClick={() => ref.current?.click()}>{label}</Button>
      <input ref={ref} type="file" accept={accept} className="hidden" tabIndex={-1} aria-hidden
        onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) onFile(f); }} />
    </>
  );
}
