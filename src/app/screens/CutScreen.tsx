/* T09 — Cortar vídeo (Etapa 5, função 9.1, D-063): 1 MP4 do Canva vira 1 vídeo por estrofe.
   Estados: vazio; arquivo carregado; corte em andamento; concluído; arquivo sem suporte. */
import { useEffect, useState, type DragEvent } from 'react';
import { Download, FileVideo, FolderOpen, Scissors, Square } from 'lucide-react';
import { formatCutTime } from '../../core/cutPlan';
import { Button } from '../components/Button';
import { Badge, type Tone } from '../components/Badge';
import { SegmentedControl, TextArea, TextField } from '../components/Fields';
import { Card } from '../components/Layout';
import { useVersion } from '../state';
import { FS_OK, chooseSaveDir, saveDir } from '../services/generation';
import {
  currentPlan, cut, cutButtonLabel, downloadZip, loadCutFile, refreshThumbs, resultText, setCut, startCut, stopCut,
  type CutMode, type PartStatus,
} from '../services/cutter';

const STATUS: Record<PartStatus, [string, Tone]> = {
  fila: ['na fila', 'neutral'], cortando: ['cortando', 'info'], pronto: ['pronta', 'success'], erro: ['erro', 'danger'], cancelado: ['cancelada', 'neutral'],
};
const MODES: { value: CutMode; label: string }[] = [{ value: 'iguais', label: 'Partes iguais' }, { value: 'tempos', label: 'Por tempos' }];

function secText(s: number): string { return (Math.round(s * 10) / 10).toString().replace('.', ',') + ' s'; }

export function CutScreen() {
  useVersion();
  const [drag, setDrag] = useState(false);
  const info = cut.info;
  const plan = currentPlan();
  const parts = plan.parts;
  const thumbKey = parts.map((p) => p.trimStart).join(',');
  useEffect(() => {
    const t = setTimeout(() => { refreshThumbs(currentPlan().parts); }, 300);
    return () => clearTimeout(t);
  }, [thumbKey, cut.file]); // eslint-disable-line react-hooks/exhaustive-deps

  function onDrop(e: DragEvent) {
    e.preventDefault(); setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) loadCutFile(f);
  }
  const res = cut.result;
  const running = cut.running;
  const nowIdx = parts.findIndex((p) => cut.rows[p.index]?.status === 'cortando');
  const status = running ? (nowIdx >= 0 ? `Cortando a parte ${nowIdx + 1} de ${parts.length}…` : 'Preparando o corte…') : res ? resultText(res) : '';
  const total = info ? info.duration : 1;

  return (
    <div className="flex flex-col gap-6 px-4 py-4 md:px-8 md:py-6">
      <div>
        <h1 className="m-0 text-display">Cortar vídeo</h1>
        <p className="m-0 mt-1 text-muted">Transforme 1 vídeo do Canva em 1 vídeo por estrofe, para usar como fundo de cada slide no Holyrics.</p>
      </div>

      <label onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={onDrop}
        className={'flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed px-6 py-8 text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ' +
          (drag ? 'border-accent bg-accent/10' : 'border-line bg-surface') + (running ? ' pointer-events-none opacity-60' : '')}>
        <FileVideo size={36} aria-hidden className="text-accent" />
        <span className="font-semibold">{cut.file ? cut.file.name : 'Arraste o MP4 aqui ou clique para escolher'}</span>
        <span className="text-small text-muted">{cut.file ? 'Clique para escolher outro arquivo.' : 'Use o vídeo baixado do Canva, em MP4.'}</span>
        <input type="file" accept="video/mp4,video/*" aria-label="Escolher vídeo" className="sr-only" disabled={running}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) loadCutFile(f); e.target.value = ''; }} />
      </label>

      {cut.loading && <p role="status" className="m-0 text-muted">Lendo o vídeo…</p>}
      {cut.error && <p role="alert" className="m-0 rounded-field border border-danger/40 bg-danger/10 px-4 py-3 text-danger">{cut.error}</p>}

      {info && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-4">
            <Card title="Vídeo">
              <p className="m-0 flex flex-wrap gap-x-6 gap-y-1">
                <span>Duração: {formatCutTime(info.duration)}</span>
                <span>Resolução: {info.width}×{info.height}</span>
                <span>{Math.round(info.fps)} quadros por segundo</span>
              </p>
            </Card>

            <Card title="Como cortar">
              <SegmentedControl label="Como cortar" hideLabel value={cut.mode} options={MODES} disabled={running} onChange={(v) => setCut({ mode: v })} />
              {cut.mode === 'iguais'
                ? <TextField label="Segundos de cada parte" inputMode="decimal" value={cut.partSec} disabled={running} className="max-w-40"
                    help="Exemplo: 30 ou 0:30. A última parte fica com o resto do vídeo." error={plan.error || undefined}
                    onChange={(e) => setCut({ partSec: e.target.value })} />
                : <TextArea label="Tempos de corte" value={cut.timesText} disabled={running} rows={5} className="max-w-60 font-mono"
                    help="1 tempo por linha: o início de cada parte nova. Exemplo: 0:30 ou 1:05,5." error={plan.error || undefined}
                    onChange={(e) => setCut({ timesText: e.target.value })} />}
              <div aria-hidden className="relative mt-2 h-8 rounded-field bg-elevated">
                {parts.map((p) => (
                  <span key={p.index} className="absolute top-0 h-full border-l-2 border-accent" style={{ left: (p.start / total * 100) + '%' }} />
                ))}
              </div>
            </Card>

            <Card title="Partes">
              {!parts.length ? <p className="m-0 text-muted">Ajuste o corte para ver as partes.</p> : (
                <ol aria-label="Partes" className="m-0 flex list-none flex-col gap-2 p-0">
                  {parts.map((p, i) => {
                    const row = cut.rows[p.index];
                    const st = row ? STATUS[row.status] : null;
                    const thumb = cut.thumbs[i];
                    return (
                      <li key={p.index} className="flex items-center gap-3 rounded-field border border-line bg-elevated p-2">
                        <div className="h-[45px] w-20 shrink-0 overflow-hidden rounded-[4px] bg-bg">
                          {thumb && <img src={thumb} alt={`Primeiro quadro da parte ${i + 1}`} className="h-full w-full object-cover" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="m-0 font-semibold">Parte {i + 1}: {formatCutTime(p.start)} a {formatCutTime(p.end)} <span className="font-normal text-muted">({secText(p.end - p.start)})</span></p>
                          <p className="m-0 truncate text-small text-muted">{p.fileName}</p>
                          {row?.status === 'cortando' && (
                            <progress className="mt-1 h-1.5 w-full" max={1} value={row.frac} aria-label={`Progresso da parte ${i + 1}`} />
                          )}
                          {row?.error && <p className="m-0 text-small text-danger">{row.error}</p>}
                        </div>
                        {st && <Badge tone={st[1]}>{st[0]}</Badge>}
                      </li>
                    );
                  })}
                </ol>
              )}
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <Card title="Pasta de destino">
              {!FS_OK ? <p className="m-0 text-muted">Este navegador não grava direto em pasta. As partes vêm num ZIP.</p>
                : saveDir.handle ? <p className="m-0 flex items-center gap-2"><FolderOpen size={18} aria-hidden className="text-accent" /> <span><b>{saveDir.handle.name}</b> / {res?.folder || cut.file?.name.replace(/\.[a-z0-9]{1,5}$/i, '')}</span></p>
                : <p className="m-0 text-muted">Nenhuma pasta escolhida: as partes vêm num ZIP. Escolha a pasta “Slides prontos” para gravar direto nela.</p>}
              {FS_OK && <Button className="self-start" icon={<FolderOpen size={18} aria-hidden />} onClick={chooseSaveDir} disabled={running}>{saveDir.handle ? 'Trocar pasta' : 'Escolher pasta'}</Button>}
            </Card>
            <Card>
              <div className="flex flex-wrap gap-2">
                {running
                  ? <Button variant="danger" icon={<Square size={18} aria-hidden />} onClick={stopCut}>Cancelar</Button>
                  : <Button variant="primary" size="L" icon={<Scissors size={18} aria-hidden />} disabled={!parts.length} onClick={startCut}>{cutButtonLabel(parts.length)}</Button>}
                {!running && res && !res.saved && res.files.length > 0 && <Button icon={<Download size={18} aria-hidden />} onClick={downloadZip}>Baixar ZIP</Button>}
              </div>
              <p role="status" className="m-0 text-small empty:hidden">{status}</p>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
