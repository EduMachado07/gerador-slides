/* T04 — Avançado do slide (painel lateral). Os campos começam em "Igual à música": o usuário vê as exceções.
   Campos da caixa ⚙ do slide na v51 (ui/slidesEditor.js) e a entrada das linhas da aba Exportar (ui/exportCues.js). */
import type { ReactNode } from 'react';
import { overlayWordsFromLines } from '../../core/straightLayout';
import { SceneGL } from '../../render/sceneGL.js';
import { autoSizesForSlide } from '../../ui/autoBuild.js';
import { toast } from '../../ui/dom.js';
import type { Slide, VAlign } from '../../core/types';
import { Button, FOCUS_RING } from '../components/Button';
import { SegmentedControl, Select } from '../components/Fields';
import { BackgroundPicker } from '../components/BackgroundPicker';
import { Drawer } from '../components/Overlays';
import { setUi, ui } from '../state';
import { edit, song, toggleLineStyle } from '../services/editor';
import { pastaState } from '../services/system';
import { ANIM_OPTS, FX_OPTS, MOOD_OPTS, REVEAL_OPTS, SCALE_OPTS, SHIFT_OPTS, SPEED_OPTS, inherit, withCurrent } from '../options';
import { uploadBg } from './VisualStep';
import { ClaudePanel } from './ClaudePanel';

export function slideHasOverrides(sl: Slide): boolean {
  return !!(sl.bg || sl.vel || sl.txtScale || sl.mood || typeof sl.txtShift === 'number' || (sl.vAlign && sl.vAlign !== 'center') || sl.sobrepor || sl.anim || sl.fx || sl.reveal || sl.lineEntry);
}

const ENTRY_OPTS = [
  { value: '', label: 'Igual à música' }, { value: 'junto', label: 'Junto' }, { value: 'seq:0.4', label: 'Em seguida · 0,4 s' },
  { value: 'seq:0.8', label: 'Em seguida · 0,8 s' }, { value: 'seq:1.5', label: 'Em seguida · 1,5 s' }, { value: 'seq:3', label: 'Em seguida · 3 s' },
];
const VL = ['A', 'A+', 'A++', 'A+++'];
/* Etapa 5 (D-069): altura do bloco de texto no slide. */
const VALIGN_OPTS: { value: VAlign; label: string }[] = [{ value: 'top', label: 'Em cima' }, { value: 'center', label: 'Centro' }, { value: 'bottom', label: 'Embaixo' }];
function setVAlign(x: Slide, v: VAlign) { if (v === 'center') delete x.vAlign; else x.vAlign = v; }

function Group({ title, children, open = true }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="border-b border-line py-3 last:border-0">
      <summary className={'cursor-pointer rounded-field text-body font-semibold ' + FOCUS_RING}>{title}</summary>
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </details>
  );
}

export function AdvancedDrawer({ index }: { index: number }) {
  const s = song();
  const sl = s && s.slides[index];
  const close = () => setUi({ drawer: false });
  if (!s || !sl) return <Drawer open={false} title="" onClose={close}>{null}</Drawer>;
  const upd = (fn: (x: Slide) => void, key?: string) => edit((sg) => { const x = sg.slides[index]; if (x) fn(x); }, key);
  const sob = sl.sobrepor || null;
  const entryVal = !sl.lineEntry || !sl.lineEntry.mode ? '' : sl.lineEntry.mode === 'junto' ? 'junto' : 'seq:' + sl.lineEntry.pauseSec;
  const sobOk = !!overlayWordsFromLines(sl.lines);
  const scaleCur = sl.txtScale ? String(sl.txtScale) : '';
  const shiftCur = typeof sl.txtShift === 'number' ? String(sl.txtShift) : '';
  function saveSob(p: Record<string, unknown>) {
    upd((x) => {
      const cur: any = Object.assign({ palavra: 'ultima', ordem: 'gigante-primeiro', posicao: 'meio', base: 0.35 }, x.sobrepor || {}, p);
      if (!cur.palavra) { delete x.sobrepor; return; }
      if (cur.estilo !== 'vazado') delete cur.estilo;
      x.sobrepor = cur;
    });
  }
  function reset() {
    upd((x) => { ['bg', 'vel', 'txtScale', 'mood', 'txtShift', 'vAlign', 'sobrepor', 'anim', 'fx', 'reveal', 'lineEntry'].forEach((k) => { delete (x as any)[k]; }); x.bg = null; });
    toast('O slide voltou ao padrão da música.');
  }
  return (
    <Drawer open={ui.drawer} title={'Slide ' + (index + 1) + ' de ' + s.slides.length} onClose={close}
      footer={<Button variant="secondary" className="w-full" disabled={!slideHasOverrides(sl)} onClick={reset}>Voltar ao padrão da música</Button>}>
      {!sl.semLetra && (
        <Group title="Texto">
          {sl.lines.map((l, li) => (
            <div key={li} className="flex items-center gap-1">
              <span className={'min-w-0 flex-1 truncate text-small ' + (l.style === 'script' ? 'italic' : 'uppercase')}>{l.text || '(vazia)'}</span>
              <Button variant="ghost" aria-label={'Linha ' + (li + 1) + ': ' + (l.style === 'script' ? 'cursiva' : 'negrito') + '. Trocar'} onClick={() => toggleLineStyle(index, li)}>{l.style === 'script' ? 'Cursiva' : 'Negrito'}</Button>
              {sl.lines.length > 1 && <Button variant="ghost" aria-label={'Tamanho do verso ' + (li + 1) + ': ' + VL[l.vl || 0] + '. Aumentar'} onClick={() => upd((x) => { const nv = ((x.lines[li].vl || 0) + 1) % 4; if (nv) x.lines[li].vl = nv; else delete x.lines[li].vl; })}>{VL[l.vl || 0]}</Button>}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => { let n = 0; upd((x) => { n = autoSizesForSlide(x); }); toast(n ? 'Palpite aplicado em ' + n + ' linha(s).' : 'Nada a sugerir aqui (linhas com menos de 3 palavras, em cursiva, ou que já têm tamanhos).'); }}>Palpite de tamanhos das palavras</Button>
            <Button variant="ghost" onClick={() => { let had = 0; upd((x) => { x.lines.forEach((l) => { if (l.sz) { delete l.sz; had++; } }); }); toast(had ? 'Tamanhos por palavra limpos.' : 'Este slide não tem tamanhos por palavra.'); }}>Limpar tamanhos</Button>
          </div>
          <Select label="Tamanho do texto neste slide" value={scaleCur} options={withCurrent(inherit(SCALE_OPTS, 'Normal (100%)'), scaleCur, (v) => Math.round(parseFloat(v) * 100) + '% (definido pelo Claude)')}
            onChange={(e) => upd((x) => { x.txtScale = e.target.value ? parseFloat(e.target.value) : undefined; })} />
          <SegmentedControl label="Altura do texto neste slide" value={sl.vAlign || 'center'} options={VALIGN_OPTS} onChange={(v) => upd((x) => setVAlign(x, v))} />
          <Button variant="ghost" onClick={() => { const v = sl.vAlign || 'center'; edit((sg) => { sg.slides.forEach((x) => { if (!x.semLetra) setVAlign(x, v); }); }); toast('Altura "' + VALIGN_OPTS.find((o) => o.value === v)!.label + '" aplicada a todos os slides com letra.'); }}>Aplicar essa altura a todos os slides</Button>
          <Select label="Ajuste fino da posição" value={shiftCur} options={withCurrent(SHIFT_OPTS, shiftCur, (v) => 'Subir ' + Math.round(parseFloat(v) * 100) + '% (definido pelo Claude)')}
            onChange={(e) => upd((x) => { x.txtShift = e.target.value === '' ? undefined : parseFloat(e.target.value); })} />
          <Select label="Estilo da letra neste slide" value={sl.mood || ''} options={MOOD_OPTS} onChange={(e) => upd((x) => { x.mood = (e.target.value || undefined) as any; })} />
        </Group>
      )}
      {!sl.semLetra && (
        <Group title="Animação">
          <Select label="Animação neste slide" value={sl.anim || ''} options={inherit(ANIM_OPTS)} onChange={(e) => upd((x) => { x.anim = e.target.value || null; })} />
          <Select label="Efeito da letra neste slide" value={sl.fx || ''} options={inherit(FX_OPTS)} onChange={(e) => upd((x) => { x.fx = e.target.value || undefined; })} />
          <Select label="Como aparece neste slide" value={sl.reveal || ''} options={inherit(REVEAL_OPTS)} onChange={(e) => upd((x) => { x.reveal = e.target.value || undefined; })} />
          <Select label="Palavra gigante com o resto por cima" value={sob ? String(sob.palavra || 'ultima') : ''}
            options={withCurrent([{ value: '', label: 'Desligado' }, { value: 'ultima', label: 'Ligado — gigante: a última palavra' }, { value: 'primeira', label: 'Ligado — gigante: a primeira palavra' }, { value: 'longa', label: 'Ligado — gigante: a palavra mais longa' }],
              sob && typeof sob.palavra === 'number' ? String(sob.palavra) : '', (v) => 'Ligado — gigante: palavra ' + v + ' (definida pelo Claude)')}
            onChange={(e) => saveSob({ palavra: /^\d+$/.test(e.target.value) ? parseInt(e.target.value, 10) : e.target.value })} />
          {sob && <>
            {!sobOk && <p className="m-0 text-small text-warning">Este efeito precisa de 1 verso só, com 2 palavras ou mais e sem asteriscos. Enquanto isso, o slide sai normal.</p>}
            <Select label="Ordem de entrada" value={sob.ordem || 'gigante-primeiro'} options={[{ value: 'gigante-primeiro', label: 'Gigante primeiro, depois o resto' }, { value: 'gigante-por-ultimo', label: 'O resto primeiro, gigante por último' }]} onChange={(e) => saveSob({ ordem: e.target.value })} />
            <Select label="Onde fica o resto sobre a gigante" value={sob.posicao || 'meio'} options={[{ value: 'acima', label: 'Sobre a borda de cima' }, { value: 'meio', label: 'No meio' }, { value: 'abaixo', label: 'Sobre a borda de baixo' }]} onChange={(e) => saveSob({ posicao: e.target.value })} />
            <Select label="Quanto a gigante aparece" value={String(typeof sob.base === 'number' ? sob.base : 0.35)}
              options={withCurrent([{ value: '0.35', label: 'Suave (35%)' }, { value: '0.5', label: 'Média (50%)' }, { value: '0.7', label: 'Forte (70%)' }], String(sob.base ?? ''), (v) => Math.round(parseFloat(v) * 100) + '% (definido pelo Claude)')}
              onChange={(e) => saveSob({ base: parseFloat(e.target.value) })} />
            <Select label="Desenho da palavra gigante" value={sob.estilo === 'vazado' ? 'vazado' : 'cheio'} options={[{ value: 'cheio', label: 'Cheia (translúcida)' }, { value: 'vazado', label: 'Só o contorno' }]} onChange={(e) => saveSob({ estilo: e.target.value })} />
          </>}
        </Group>
      )}
      <Group title="Fundo do slide" open={!!sl.bg}>
        <BackgroundPicker label="Fundo deste slide" value={sl.bg || null} allowInherit onInherit={() => upd((x) => { x.bg = null; })}
          onChange={(bg) => upd((x) => { x.bg = bg.type === 'none' ? null : bg; })} pasta={pastaState()} sceneSupported={SceneGL.available()}
          onOpenDiagnostic={() => setUi({ route: 'help', drawer: false })}
          onUploadImage={(f) => uploadBg(f, 'image', (bg) => upd((x) => { x.bg = bg; }))} onUploadVideo={(f) => uploadBg(f, 'video', (bg) => upd((x) => { x.bg = bg; }))} />
        <Select label="Velocidade do fundo neste slide" value={sl.vel || ''} options={inherit(SPEED_OPTS)} onChange={(e) => upd((x) => { x.vel = (e.target.value || null) as any; })} />
      </Group>
      {!sl.semLetra && (
        <Group title="Tempo" open={!!sl.lineEntry}>
          <Select label="Entrada das linhas neste slide" value={entryVal}
            options={withCurrent(ENTRY_OPTS, entryVal, () => 'Em seguida · ' + String(sl.lineEntry?.pauseSec).replace('.', ',') + ' s')}
            onChange={(e) => upd((x) => {
              const v = e.target.value, parts = v.split(':');
              if (!v) delete x.lineEntry; else x.lineEntry = parts[0] === 'junto' ? { mode: 'junto', pauseSec: 0 } : { mode: 'seq', pauseSec: parseFloat(parts[1]) || 0.8 };
            })} />
        </Group>
      )}
      <Group title="Ajuda do Claude" open={false}><ClaudePanel /></Group>
    </Drawer>
  );
}
