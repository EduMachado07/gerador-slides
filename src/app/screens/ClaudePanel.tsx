/* Ajuda do Claude (T04, D-020): pedido por copiar e colar, como na v51 (integrations/claude/ui.js).
   O app copia o pedido e abre o claude.ai numa aba nova (só depois do clique). A resposta colada é aplicada na música; "Desfazer" volta. */
import { useState } from 'react';
import { ExternalLink, ClipboardPaste, Undo2 } from 'lucide-react';
import { store } from '../../core/store';
import { buildClaudeRequest, extractClaudeJson } from '../../integrations/claude/request.js';
import { applyClaudeResponse } from '../../integrations/claude/apply.js';
import { scheduleSave } from '../../storage/library.js';
import { toast } from '../../ui/dom.js';
import { Button } from '../components/Button';
import { TextArea, TextField } from '../components/Fields';
import { edit, song } from '../services/editor';

const DEFAULT_CLAUDE_URL = 'https://claude.ai/project/01a20ab8-4595-7081-a0bb-320ce4db5430';
function claudeUrl(): string {
  const u = String((store.state && store.state.claudeUrl) || '').trim();
  return /^https:\/\/(claude\.ai|claude\.com)\//i.test(u) ? u : DEFAULT_CLAUDE_URL;
}

interface Report { fatal?: string | null; ok: string[]; skip: string[]; notes?: string | null }

export function ClaudePanel() {
  const s = song()!;
  const [note, setNote] = useState('');
  const [reply, setReply] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [undoSnap, setUndoSnap] = useState<string | null>(null);

  async function copyAndOpen() {
    if (!(s.slides || []).length) { toast('Falta a letra: divida a letra em slides antes — o Claude precisa dela para decidir.'); return; }
    const text = buildClaudeRequest(s, note);
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch { /* sem permissão */ }
    toast(ok ? 'Pedido copiado — cole no chat com o Claude.' : 'Não consegui copiar o pedido. Tente de novo.');
    try { window.open(claudeUrl(), '_blank', 'noopener'); } catch { /* bloqueado */ }
  }
  function apply(txt: string) {
    if (!txt.trim()) { toast('Cole a resposta do Claude primeiro.'); return; }
    const obj = extractClaudeJson(txt);
    if (!obj) { setReport({ fatal: 'Não achei o bloco JSON da resposta. Copie a resposta inteira do Claude (inclusive as chaves { }).', ok: [], skip: [] }); return; }
    const snap = JSON.stringify(s);
    let rep: Report = { ok: [], skip: [] };
    edit((sg) => {
      rep = applyClaudeResponse(sg, obj);
      if (rep.fatal) Object.assign(sg, JSON.parse(snap));
    });
    setReport(rep);
    if (!rep.fatal) { setUndoSnap(snap); toast('Resposta aplicada — confira a prévia.'); }
  }
  async function pasteApply() {
    try { const t = await navigator.clipboard.readText(); setReply(t); apply(t); }
    catch { toast('O navegador não deixou ler a área de transferência. Cole a resposta no campo e toque em Aplicar resposta.'); }
  }
  function undoReply() {
    if (!undoSnap) return;
    const prev = JSON.parse(undoSnap);
    edit((sg) => { Object.keys(sg).forEach((k) => { delete (sg as any)[k]; }); Object.assign(sg, prev); });
    setUndoSnap(null); setReport(null);
    toast('Resposta do Claude desfeita.');
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-small text-muted">O Claude escolhe fundo, velocidade e estilo de acordo com a música. O app copia o pedido; você cola no chat do Claude e traz a resposta de volta.</p>
      <TextArea label="Observação para o Claude (opcional)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      <Button variant="primary" icon={<ExternalLink size={18} aria-hidden />} onClick={copyAndOpen}>Copiar pedido e abrir o Claude</Button>
      <TextArea label="Resposta do Claude" rows={4} value={reply} onChange={(e) => setReply(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => apply(reply)}>Aplicar resposta</Button>
        <Button variant="ghost" icon={<ClipboardPaste size={18} aria-hidden />} onClick={pasteApply}>Colar e aplicar</Button>
        {undoSnap && <Button variant="ghost" icon={<Undo2 size={18} aria-hidden />} onClick={undoReply}>Desfazer resposta</Button>}
      </div>
      {report && (
        <div role="status" className="rounded-field border border-line bg-elevated p-3 text-small">
          {report.fatal ? <p className="m-0 text-danger"><b>Não apliquei nada.</b> {report.fatal}</p> : <>
            <p className="m-0"><b>Aplicado:</b> {report.ok.length} mudança(s).</p>
            {report.ok.length > 0 && <ul className="my-1 pl-5">{report.ok.map((t, i) => <li key={i}>{t}</li>)}</ul>}
            {report.skip.length > 0 && <><p className="m-0"><b>Ignorado:</b></p><ul className="my-1 pl-5">{report.skip.map((t, i) => <li key={i}>{t}</li>)}</ul></>}
            {report.notes && <p className="m-0"><b>Observações do Claude:</b> {report.notes}</p>}
          </>}
        </div>
      )}
      <details className="text-small text-muted">
        <summary className="cursor-pointer">Endereço do projeto no Claude</summary>
        <div className="mt-2">
          <TextField label="Endereço do Claude" defaultValue={store.state.claudeUrl || ''} placeholder={DEFAULT_CLAUDE_URL}
            onBlur={(e) => {
              const u = e.target.value.trim();
              if (u && !/^https:\/\/(claude\.ai|claude\.com)\//i.test(u)) { toast('O endereço precisa começar com https://claude.ai/'); e.target.value = String(store.state.claudeUrl || ''); return; }
              store.state.claudeUrl = u; scheduleSave();
            }} />
        </div>
      </details>
    </div>
  );
}
