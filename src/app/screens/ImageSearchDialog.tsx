/* Busca de imagem no Openverse (v51 integrations/images/openverse.js): a imagem escolhida vira o fundo dos slides marcados. */
import { useEffect, useId, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { buildSuggestedQuery } from '../../integrations/images/query.js';
import { toast } from '../../ui/dom.js';
import { Button, FOCUS_RING } from '../components/Button';
import { edit, slideText, song } from '../services/editor';

interface Result { thumbnail?: string; url: string; creator?: string; license?: string; foreign_landing_url?: string }

export function ImageSearchDialog({ open, onClose, defaultSlides }: { open: boolean; onClose: () => void; defaultSlides: number[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const s = song();
  const [sel, setSel] = useState<number[]>(defaultSlides);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [results, setResults] = useState<Result[]>([]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setSel(defaultSlides); setResults([]); setStatus('');
      try { setQ(buildSuggestedQuery(defaultSlides)); } catch { setQ(''); }
      d.showModal();
    }
    if (!open && d.open) d.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const c = (e: Event) => { e.preventDefault(); onClose(); };
    d.addEventListener('cancel', c);
    return () => d.removeEventListener('cancel', c);
  }, [onClose]);

  async function run() {
    const query = q.trim();
    if (!query) { setStatus('Digite algo para buscar.'); return; }
    setStatus('Buscando…'); setResults([]);
    try {
      const base = 'https://api.openverse.org/v1/images/?q=' + encodeURIComponent(query) + '&page_size=12';
      const r1 = await fetch(base + '&aspect_ratio=wide&category=photograph');
      if (!r1.ok) throw new Error('HTTP ' + r1.status);
      let list: Result[] = (await r1.json()).results || [];
      if (!list.length) { const r2 = await fetch(base); if (r2.ok) list = (await r2.json()).results || []; }
      if (!list.length) { setStatus('Nenhuma imagem encontrada para "' + query + '". Tente outros termos.'); return; }
      setResults(list);
      setStatus(list.length + ' resultado(s) — toque numa imagem para aplicar.');
    } catch (err: any) {
      setStatus('Erro na busca (verifique sua conexão): ' + err.message);
    }
  }
  async function apply(r: Result) {
    if (!sel.length) { setStatus('Marque pelo menos um slide.'); return; }
    setStatus('Baixando a imagem escolhida…');
    try {
      const resp = await fetch(r.thumbnail || r.url);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const blob = await resp.blob();
      const dataUrl: string = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob); });
      const bg = { type: 'image' as const, value: dataUrl, attribution: { creator: r.creator || '', license: r.license || '', source: r.foreign_landing_url || '' } };
      edit((sg) => { sel.forEach((i) => { if (sg.slides[i]) sg.slides[i].bg = JSON.parse(JSON.stringify(bg)); }); });
      toast('Imagem aplicada a ' + sel.length + ' slide(s).');
      onClose();
    } catch (err: any) {
      setStatus('Não foi possível usar esta imagem (' + err.message + '). Tente outra.');
    }
  }

  return (
    <dialog ref={ref} aria-labelledby={id} className="m-auto w-[760px] max-w-[94vw] rounded-modal border border-line bg-elevated p-0 text-ink backdrop:bg-black/60">
      {open && s && (
        <div className="flex max-h-[86vh] flex-col gap-4 overflow-y-auto p-6">
          <div className="flex items-center gap-3">
            <h2 id={id} className="m-0 flex-1 text-h2">Buscar imagem na internet (Openverse)</h2>
            <button type="button" onClick={onClose} aria-label="Fechar" className={'rounded-field p-1 text-muted hover:text-ink ' + FOCUS_RING}><X size={20} aria-hidden /></button>
          </div>
          <fieldset className="m-0 flex flex-wrap gap-3 border-0 p-0">
            <legend className="mb-1 text-small font-semibold text-muted">Aplicar nos slides</legend>
            {s.slides.map((sl, i) => (
              <label key={sl.id} className="flex items-center gap-1 text-small" title={slideText(sl)}>
                <input type="checkbox" className="h-4 w-4 accent-accent" checked={sel.indexOf(i) >= 0}
                  onChange={(e) => setSel(e.target.checked ? [...sel, i].sort((a, b) => a - b) : sel.filter((x) => x !== i))} />
                Slide {i + 1}
              </label>
            ))}
          </fieldset>
          <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); run(); }}>
            <label className="flex flex-1 flex-col gap-1 text-small font-semibold text-muted">Termos da busca
              <input value={q} onChange={(e) => setQ(e.target.value)} className={'h-10 rounded-field border border-line bg-surface px-3 text-body font-normal text-ink ' + FOCUS_RING} />
            </label>
            <Button type="submit" variant="primary" icon={<Search size={18} aria-hidden />}>Buscar</Button>
          </form>
          {status && <p className="m-0 text-small" role="status">{status}</p>}
          <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
            {results.map((r, i) => (
              <li key={i}>
                <button type="button" onClick={() => apply(r)} className={'flex w-full flex-col overflow-hidden rounded-[6px] border border-line bg-surface text-left hover:border-accent ' + FOCUS_RING}>
                  <img src={r.thumbnail || r.url} alt={'Imagem de ' + (r.creator || 'autor desconhecido')} loading="lazy" className="aspect-video w-full object-cover" />
                  <span className="truncate px-2 py-1 text-[12px] text-muted">{(r.creator || 'desconhecido') + (r.license ? ' · ' + r.license : '')}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </dialog>
  );
}
