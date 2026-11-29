/* T05 — Passo 3: Gerar. Pasta de destino, slides a gerar, opções da geração, progresso e resultado. */
import { useEffect, useRef } from 'react';
import { Download, FolderOpen, Play, RefreshCw, Square, Trash2 } from 'lucide-react';
import { store } from '../../core/store';
import { fmtMB } from '../../core/filenames';
import { exportCfg, exportCfgText, setExportCfg, resetSongExportCfg } from '../../export/exportCfg.js';
import { jobKey } from '../../export/jobs.js';
import { scheduleSave } from '../../storage/library.js';
import { Button, FOCUS_RING } from '../components/Button';
import { Badge, type Tone } from '../components/Badge';
import { Checkbox, Select, TextField } from '../components/Fields';
import { Card } from '../components/Layout';
import { setUi, useVersion } from '../state';
import { song } from '../services/editor';
import { prepareExport } from '../services/template';
import { songFolder } from '../services/library';
import { FS_OK, cancel, chooseSaveDir, deleteStale, downloadZip, estimateText, gen, generateSong, marks, plannedJobs, results, saveDir, selectionCounts, staleList } from '../services/generation';
import { RES_OPTS } from '../options';

const MARK: Record<string, [string, Tone]> = { ok: ['gerado', 'success'], mudou: ['alterado', 'warning'], novo: ['novo', 'info'], pasta: ['já na pasta', 'neutral'] };
const ROW: Record<string, [string, Tone]> = { fila: ['na fila', 'neutral'], gerando: ['gerando', 'info'], pronto: ['pronto', 'success'], erro: ['erro', 'danger'], cancelado: ['cancelado', 'neutral'] };

function setSel(key: string, on: boolean) {
  if (key === '__blank') store.exportSelBlank = on;
  else if (on) delete store.exportSel[key]; else store.exportSel[key] = false;
  setUi({});
}

export function GenerateStep() {
  useVersion();
  const s = song()!;
  const previewRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!gen.busy) prepareExport(s); setUi({}); }, [s.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { gen.previewEl = previewRef.current; return () => { gen.previewEl = null; }; });

  const cfg = exportCfg;
  const ready = store.program.length && store.program[0].songId === s.id;
  const mk = ready ? marks(s) : null;
  const jobs = ready ? plannedJobs() : [];
  const n = jobs.length;
  const counts = ready ? selectionCounts() : { on: 0, total: 0 };
  const nChanged = mk ? Object.keys(mk).filter((k) => mk[k] !== 'ok' && mk[k] !== 'pasta').length : 0;
  const folder = songFolder(s);
  const res = results();
  const inMemory = res.filter((r: any) => !r.saved);
  const stale = staleList();
  const label = n === 1 ? 'Gerar 1 vídeo' : 'Gerar ' + n + ' vídeos';
  const set = (k: string, v: unknown) => setExportCfg({ [k]: v });
  const allRows = ready ? (cfg.blankFirst && !cfg.bgOnly ? [{ key: '__blank', idx: -1 }] : []).concat(store.program.map((it: any, i: number) => ({ key: it.slideId, idx: i }))) : [];

  function selectWhich(how: 'all' | 'none' | 'changed') {
    store.exportSel = {};
    if (how === 'none') { store.program.forEach((it: any) => { store.exportSel[it.slideId] = false; }); store.exportSelBlank = false; }
    else if (how === 'changed') {
      const m = mk || {};
      store.program.forEach((it: any) => { if (m[it.slideId] === 'ok' || m[it.slideId] === 'pasta') store.exportSel[it.slideId] = false; });
      store.exportSelBlank = m.__blank !== 'ok' && m.__blank !== 'pasta';
    } else store.exportSelBlank = true;
    setUi({});
  }
  function retryErrors() {
    const bad = new Set(gen.rows.filter((r) => r.status === 'erro').map((r) => r.key));
    store.exportSel = {};
    store.program.forEach((it: any) => { if (!bad.has(it.slideId)) store.exportSel[it.slideId] = false; });
    store.exportSelBlank = bad.has('__blank');
    generateSong();
  }
  const errors = gen.rows.filter((r) => r.status === 'erro').length;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-4">
        <Card title="Pasta de destino">
          {!FS_OK ? <p className="m-0 text-muted">Este navegador não grava direto em pasta. Sem pasta, os vídeos ficam numa lista para baixar (ou num ZIP).</p>
            : saveDir.handle ? <p className="m-0 flex items-center gap-2"><FolderOpen size={18} aria-hidden className="text-accent" /> <span><b>{saveDir.handle.name}</b> / {folder}</span>{saveDir.perm !== 'granted' && <span className="text-small text-muted">(o Chrome pede permissão ao gerar)</span>}</p>
            : <p className="m-0 text-muted">Nenhuma pasta escolhida: os vídeos ficam numa lista para baixar (ou num ZIP). Crie uma pasta “Slides prontos” dentro de Documentos e escolha-a uma vez.</p>}
          {FS_OK && <Button className="self-start" icon={<FolderOpen size={18} aria-hidden />} onClick={chooseSaveDir} disabled={gen.busy}>{saveDir.handle ? 'Trocar pasta' : 'Escolher pasta'}</Button>}
        </Card>

        <Card title="Slides a gerar" actions={cfg.bgOnly ? undefined : <div className="flex gap-1">
          <Button variant="ghost" onClick={() => selectWhich('all')} disabled={gen.busy}>Todos</Button>
          <Button variant="ghost" onClick={() => selectWhich('none')} disabled={gen.busy}>Nenhum</Button>
          {mk && <Button variant="ghost" onClick={() => selectWhich('changed')} disabled={gen.busy || !nChanged}>{nChanged ? 'Só os alterados (' + nChanged + ')' : 'Nada alterado'}</Button>}
        </div>}>
          {cfg.bgOnly ? <p className="m-0 text-muted">“Só o fundo” ligado: o app gera 1 vídeo por fundo diferente, sem letra.</p> : (
            <ul className="m-0 flex max-h-80 list-none flex-col gap-1 overflow-y-auto p-0">
              {allRows.map((r) => {
                const it: any = r.idx >= 0 ? store.program[r.idx] : null;
                const on = r.key === '__blank' ? store.exportSelBlank : store.exportSel[r.key] !== false;
                const text = it ? (it.instrumental ? '(slide sem letra)' : it.lines.map((l: any) => l.text).filter(Boolean).join(' · ')) : 'só o fundo da 1ª tela, sem letra';
                const m = mk && mk[r.key] ? MARK[mk[r.key]] : null;
                return (
                  <li key={r.key} className="flex items-center gap-2 rounded-field px-2 py-1 hover:bg-elevated">
                    <Checkbox label={(r.idx >= 0 ? 'Slide ' + (r.idx + 1) : 'Slide 00') + ': ' + text} checked={on} disabled={gen.busy} onChange={(e) => setSel(r.key, e.target.checked)} className="min-w-0 flex-1" />
                    {m && <Badge tone={m[1]}>{m[0]}</Badge>}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="m-0 text-small text-muted">{cfg.bgOnly ? n + ' vídeo(s) de fundo' : counts.on + ' de ' + counts.total + ' marcados'}{estimateText() ? ' · ' + estimateText() : ''}</p>
        </Card>

        <details className="rounded-card border border-line bg-surface p-5">
          <summary className={'cursor-pointer rounded-field text-h2 font-semibold ' + FOCUS_RING}>Opções de geração</summary>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {!!s.exportCfg && Object.keys(s.exportCfg as object).length > 0 && (
              <div className="flex flex-col gap-2 rounded-field border border-info/40 bg-info/10 p-3 text-small sm:col-span-2">
                <span><b>Ditado pelo Claude:</b> {exportCfgText(s.exportCfg)}</span>
                <Button variant="ghost" className="self-start" onClick={() => { delete (s as any).exportCfg; scheduleSave(); resetSongExportCfg(); prepareExport(s); setUi({}); }}>Voltar aos padrões</Button>
              </div>
            )}
            <Select label="Resolução" value={String(cfg.res)} options={RES_OPTS} onChange={(e) => set('res', e.target.value)} disabled={gen.busy} />
            <Select label="Quadros por segundo" value={String(cfg.fps)} options={[{ value: '24', label: '24 (mais leve)' }, { value: '30', label: '30' }]} onChange={(e) => set('fps', e.target.value)} disabled={gen.busy} />
            <TextField label="Duração de cada vídeo (s)" type="number" min={6} max={60} step={1} value={String(cfg.hold)} onChange={(e) => set('hold', e.target.value)} disabled={gen.busy}
              help="O Holyrics repete cada vídeo em loop. Padrão: 16 s." />
            <Select label="Velocidade da animação" value={String(cfg.speed)} options={[{ value: '1.5', label: 'Lenta' }, { value: '1.3', label: 'Suave (padrão Meia Noite)' }, { value: '1', label: 'Normal' }, { value: '0.65', label: 'Rápida' }]} onChange={(e) => set('speed', e.target.value)} disabled={gen.busy} />
            <Select label="Entrada das linhas" value={String(cfg.lineEntry)} options={[{ value: 'junto', label: 'Junto (como sempre foi)' }, { value: 'seq', label: 'Em seguida (uma depois da outra)' }]}
              onChange={(e) => { set('lineEntry', e.target.value); s.lineEntry = { mode: e.target.value === 'seq' ? 'seq' : 'junto', pauseSec: parseFloat(String(cfg.linePause)) || 0.8 }; scheduleSave(); }} disabled={gen.busy} />
            {cfg.lineEntry === 'seq' && <TextField label="Pausa entre as linhas (s)" type="number" min={0} max={10} step={0.1} value={String(cfg.linePause)} disabled={gen.busy}
              onChange={(e) => { set('linePause', e.target.value); s.lineEntry = { mode: 'seq', pauseSec: Math.min(10, parseFloat(e.target.value) || 0) }; scheduleSave(); }} />}
            <Select label="Velocidade do fundo" value={String(cfg.sceneSpeed)} options={[{ value: 'auto', label: 'A de cada música/slide (padrão)' }, { value: 'slow', label: 'Forçar Devagar em tudo' }, { value: 'mid', label: 'Forçar Médio em tudo' }, { value: 'fast', label: 'Forçar Rápido em tudo' }]} onChange={(e) => set('sceneSpeed', e.target.value)} disabled={gen.busy} />
            <Select label="Qualidade do fundo animado" value={String(cfg.sceneQuality)} options={[{ value: '1', label: 'Total' }, { value: '0.75', label: 'Média (mais leve)' }, { value: '0.5', label: 'Econômica (PC fraco)' }]} onChange={(e) => set('sceneQuality', e.target.value)} disabled={gen.busy} />
            <div className="flex flex-col gap-2 sm:col-span-2">
              <Checkbox label="Slide sem letra no início" help="Gera o 00 SEM LETRA: o fundo da 1ª tela." checked={!!cfg.blankFirst} onChange={(e) => set('blankFirst', e.target.checked)} disabled={gen.busy} />
              <Checkbox label="Só o fundo (sem letra)" checked={!!cfg.bgOnly} onChange={(e) => set('bgOnly', e.target.checked)} disabled={gen.busy} />
              <Checkbox label="Escurecer o fundo" checked={!!cfg.darken} onChange={(e) => set('darken', e.target.checked)} disabled={gen.busy} />
              <Checkbox label="Loop contínuo (sem animação de entrada)" checked={!!cfg.loop} onChange={(e) => set('loop', e.target.checked)} disabled={gen.busy} />
              {cfg.loop && <TextField label="Duração do loop (s)" type="number" min={4} max={20} step={1} value={String(cfg.loopSec)} onChange={(e) => set('loopSec', e.target.value)} disabled={gen.busy} />}
            </div>
          </div>
        </details>
      </div>

      <div className="flex flex-col gap-4">
        <Card title="Geração">
          {!gen.busy ? (
            <Button variant="primary" size="L" icon={<Play size={20} aria-hidden />} disabled={!n} onClick={generateSong}>{label}</Button>
          ) : (
            <Button id="cancelar-geracao" variant="danger" size="L" icon={<Square size={18} aria-hidden />} disabled={gen.cancelling} onClick={cancel}>Cancelar</Button>
          )}
          <div ref={previewRef} className="overflow-hidden rounded-[6px] bg-black empty:hidden" />
          {(gen.busy || gen.status) && <p id="progresso-geracao" className="m-0 text-small" role="status">{gen.busy ? gen.progress.label || gen.status : gen.status}</p>}
          {gen.rows.length > 0 && (
            <ul aria-label="Progresso por slide" className="m-0 flex list-none flex-col gap-1 p-0">
              {gen.rows.map((r) => (
                <li key={r.key} className="flex items-center gap-2 text-small">
                  <span className="min-w-0 flex-1 truncate">{r.label}</span>
                  <Badge tone={ROW[r.status][1]}>{r.status === 'gerando' ? 'gerando ' + Math.round(r.frac * 100) + '%' : ROW[r.status][0]}</Badge>
                </li>
              ))}
            </ul>
          )}
          {!gen.busy && gen.done && (
            <div role="status" className="flex flex-col gap-2 rounded-field border border-success/40 bg-success/10 p-3">
              <b>{gen.made === 1 ? '1 vídeo pronto' : gen.made + ' vídeos prontos'}{errors ? ' · ' + errors + ' com erro' : ''}</b>
              {res.some((r: any) => r.saved) && saveDir.handle && <span className="text-small">Os vídeos estão em “{saveDir.handle.name} / {folder}”. Use cada MP4 como fundo de 1 slide no Holyrics.</span>}
              {errors > 0 && <Button variant="secondary" icon={<RefreshCw size={16} aria-hidden />} onClick={retryErrors}>Tentar de novo</Button>}
            </div>
          )}
          {res.length > 0 && (
            <div className="flex flex-col gap-2">
              <ul aria-label="Vídeos desta geração" className="m-0 flex list-none flex-col gap-1 p-0">
                {res.map((r: any) => (
                  <li key={r.url || r.folder + '/' + r.name} className="flex items-center gap-2 text-small">
                    {r.saved ? <span className="min-w-0 flex-1 truncate">✓ {r.name} · 📁 {r.folder} · {fmtMB(r.size)}</span> : <>
                      <video src={r.url} muted playsInline aria-hidden className="h-9 w-16 rounded-[4px] bg-black object-cover" />
                      <span className="min-w-0 flex-1 truncate">{r.name} · {fmtMB(r.size)}</span>
                      <a href={r.url} download={r.name} className={'rounded-field px-2 py-1 font-semibold text-accent underline ' + FOCUS_RING}>Baixar</a>
                    </>}
                  </li>
                ))}
              </ul>
              {inMemory.length > 0 && <Button icon={<Download size={18} aria-hidden />} onClick={downloadZip}>Baixar tudo em ZIP</Button>}
            </div>
          )}
          {stale.length > 0 && !gen.busy && (
            <div className="flex flex-col gap-2 rounded-field border border-warning/40 bg-warning/10 p-3 text-small">
              <b>Sobraram vídeos antigos na pasta</b>
              <span>Há {stale.length} vídeo(s) de uma geração anterior ({stale.slice(0, 3).map((x) => x.name).join(', ')}{stale.length > 3 ? '…' : ''}). Se você selecionar tudo no Holyrics, eles entram junto.</span>
              <Button variant="danger" icon={<Trash2 size={16} aria-hidden />} onClick={async () => { await deleteStale(); setUi({}); }}>Apagar antigos ({stale.length})</Button>
            </div>
          )}
        </Card>
        <div className="flex justify-between">
          <Button variant="ghost" onClick={() => setUi({ step: 'visual' })}>Voltar para Visual</Button>
        </div>
      </div>
    </div>
  );
}

export { jobKey };
