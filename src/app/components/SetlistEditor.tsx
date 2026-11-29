/* SetlistEditor — repertório aberto (T06, Etapa 5, função 9.2, D-064): data, nome, músicas em ordem e "Gerar repertório".
   Componente sem estado global: cada mudança chega por onChange (a tela salva). A ordem muda pelos botões Subir e Descer,
   que funcionam pelo teclado; o foco fica no mesmo botão depois da mudança. */
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Play, Plus, X } from 'lucide-react';
import {
  addSongToSetlist, moveSong, removeSongAt, renameSetlist, setSetlistDate, type Setlist,
} from '../../core/setlist';
import { Button } from './Button';
import { Select, TextField } from './Fields';

export interface SetlistEditorProps {
  setlist: Setlist;
  songs: { id: string; title?: string }[];
  /** Estado de cada música na geração, pelo id (texto da fila). */
  status?: Record<string, { text: string }>;
  busy?: boolean;
  now?: () => number;
  onChange: (s: Setlist) => void;
  onGenerate: () => void;
}

const MISSING = 'Música excluída da biblioteca';

export function SetlistEditor({ setlist, songs, status, busy = false, now = Date.now, onChange, onGenerate }: SetlistEditorProps) {
  const [nome, setNome] = useState(setlist.nome);
  const [pick, setPick] = useState('');
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const refs = useRef(new Map<string, HTMLButtonElement | null>());
  useEffect(() => { setNome(setlist.nome); }, [setlist.id, setlist.nome]);
  useEffect(() => {
    if (!focusKey) return;
    refs.current.get(focusKey)?.focus();
    setFocusKey(null);
  }, [focusKey, setlist]);

  const byId = new Map(songs.map((s) => [s.id, s]));
  const title = (id: string) => { const s = byId.get(id); return s ? String(s.title || 'Sem título') : MISSING; };
  const available = songs.filter((s) => !setlist.musicas.includes(s.id));
  const pickValue = available.some((s) => s.id === pick) ? pick : (available[0]?.id || '');
  const existing = setlist.musicas.filter((id) => byId.has(id)).length;

  function commitName() { if (nome.trim() !== setlist.nome) onChange(renameSetlist(setlist, nome, now())); }
  function move(i: number, dir: -1 | 1) {
    const id = setlist.musicas[i];
    onChange(moveSong(setlist, i, i + dir, now()));
    const target = i + dir;
    const edge = (dir === -1 && target === 0) || (dir === 1 && target === setlist.musicas.length - 1);
    // Na borda, o botão fica desabilitado: o foco vai para o outro botão da mesma música.
    setFocusKey(id + (edge ? (dir === -1 ? ':down' : ':up') : dir === -1 ? ':up' : ':down'));
  }
  function add() {
    if (!pickValue) return;
    onChange(addSongToSetlist(setlist, pickValue, now()));
    setPick('');
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-4">
        <TextField label="Data do culto" type="date" required value={setlist.data} disabled={busy} className="w-48"
          onChange={(e) => { if (e.target.value) onChange(setSetlistDate(setlist, e.target.value, now())); }} />
        <div className="min-w-60 flex-1">
          <TextField label="Nome (opcional)" value={nome} disabled={busy} placeholder="Exemplo: Santa Ceia"
            onChange={(e) => setNome(e.target.value)} onBlur={commitName}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitName(); } }} />
        </div>
      </div>

      {setlist.musicas.length === 0 ? <p className="m-0 text-muted">Nenhuma música no repertório.</p> : (
        <ol aria-label="Músicas do repertório" className="m-0 flex list-none flex-col gap-2 p-0">
          {setlist.musicas.map((id, i) => {
            const t = title(id);
            const missing = !byId.has(id);
            const st = status?.[id]?.text;
            return (
              <li key={id} data-title={t} className="flex items-center gap-3 rounded-field border border-line bg-elevated px-3 py-2">
                <span className="w-6 text-right font-semibold text-muted">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className={'m-0 truncate ' + (missing ? 'italic text-muted' : 'font-semibold')}>{t}</p>
                  {st && <p className="m-0 text-small text-muted">{st}</p>}
                </div>
                <Button variant="ghost" aria-label={'Subir ' + t} title="Subir" disabled={busy || i === 0} icon={<ArrowUp size={18} aria-hidden />}
                  ref={(el) => { refs.current.set(id + ':up', el); }} onClick={() => move(i, -1)} />
                <Button variant="ghost" aria-label={'Descer ' + t} title="Descer" disabled={busy || i === setlist.musicas.length - 1} icon={<ArrowDown size={18} aria-hidden />}
                  ref={(el) => { refs.current.set(id + ':down', el); }} onClick={() => move(i, 1)} />
                <Button variant="ghost" aria-label={'Tirar ' + t} title="Tirar do repertório" disabled={busy} icon={<X size={18} aria-hidden />}
                  onClick={() => onChange(removeSongAt(setlist, i, now()))} />
              </li>
            );
          })}
        </ol>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-64 flex-1">
          <Select label="Adicionar música" value={pickValue} disabled={busy || !available.length} onChange={(e) => setPick(e.target.value)}
            options={available.length ? available.map((s) => ({ value: s.id, label: String(s.title || 'Sem título') })) : [{ value: '', label: 'Todas as músicas já estão no repertório' }]} />
        </div>
        <Button icon={<Plus size={18} aria-hidden />} disabled={busy || !pickValue} onClick={add}>Adicionar</Button>
      </div>

      <Button variant="primary" size="L" className="self-start" icon={<Play size={18} aria-hidden />} disabled={busy || existing === 0} onClick={onGenerate}>
        Gerar repertório
      </Button>
    </div>
  );
}
