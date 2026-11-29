/* T06 — Repertório do culto (Etapa 5, função 9.2, D-064): lista por data, repertório aberto e "Gerar repertório".
   Estados: vazio; com músicas; geração em andamento; concluído. */
import { CalendarDays, FolderOpen, Plus, Square, Trash2 } from 'lucide-react';
import { setlistTitle } from '../../core/setlist';
import { Button, FOCUS_RING } from '../components/Button';
import { Card, EmptyState } from '../components/Layout';
import { SetlistEditor } from '../components/SetlistEditor';
import { useVersion } from '../state';
import { FS_OK, cancel, chooseSaveDir, saveDir } from '../services/generation';
import {
  createSetlist, generateSetlist, openSetlist, removeSetlist, saveSetlist, selectSetlist, setlistRun, setlistSongs, shownSetlists,
} from '../services/setlists';
import { allSongs } from '../services/library';

export function SetlistScreen() {
  useVersion();
  const list = shownSetlists();
  const open = openSetlist();
  const run = open ? setlistRun(open) : null;
  const busy = !!run?.active;
  const counts = (id: string) => { const s = list.find((x) => x.id === id)!; return setlistSongs(s).songs.length; };

  return (
    <div className="flex flex-col gap-6 px-4 py-4 md:px-8 md:py-6">
      <header className="flex flex-wrap items-center gap-4">
        <h1 className="m-0 flex-1 text-display">Repertório</h1>
        <Button variant="primary" size="L" icon={<Plus size={20} aria-hidden />} onClick={createSetlist} disabled={busy}>Novo repertório</Button>
      </header>

      {!list.length ? (
        <EmptyState icon={<CalendarDays size={40} aria-hidden />} title="Nenhum repertório ainda"
          text="Monte a lista de músicas de um culto e gere os vídeos de todas de uma vez." />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
          <nav aria-label="Lista de repertórios">
            <ul aria-label="Repertórios" className="m-0 flex list-none flex-col gap-2 p-0">
              {list.map((s) => {
                const on = open?.id === s.id;
                const n = counts(s.id);
                return (
                  <li key={s.id}>
                    <button type="button" aria-current={on ? 'true' : undefined} onClick={() => selectSetlist(s.id)} disabled={busy && !on}
                      className={'flex w-full flex-col items-start rounded-field border px-4 py-3 text-left ' + FOCUS_RING + ' ' +
                        (on ? 'border-accent bg-accent/10' : 'border-line bg-surface hover:bg-elevated')}>
                      <span className="font-semibold">{setlistTitle(s)}</span>
                      <span className="text-small text-muted">{n === 1 ? '1 música' : n + ' músicas'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {!open ? <p className="m-0 text-muted">Escolha um repertório na lista ou crie um novo.</p> : (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 2xl:grid-cols-[minmax(0,1fr)_340px]">
              <Card title={setlistTitle(open)} actions={
                <Button variant="ghost" icon={<Trash2 size={18} aria-hidden className="text-danger" />} disabled={busy} onClick={() => removeSetlist(open)}>Excluir repertório</Button>
              }>
                <SetlistEditor setlist={open} songs={allSongs()} status={run?.status} busy={busy}
                  onChange={saveSetlist} onGenerate={() => generateSetlist(open)} />
                {busy && <Button variant="danger" className="self-start" icon={<Square size={16} aria-hidden />} onClick={cancel}>Cancelar</Button>}
                <p role="status" className="m-0 text-small empty:hidden">{run?.message || ''}</p>
              </Card>
              <Card title="Pasta de destino">
                {!FS_OK ? <p className="m-0 text-muted">Este navegador não grava direto em pasta. Use o Chrome ou o Edge atualizado, no computador.</p>
                  : saveDir.handle ? <p className="m-0 flex items-center gap-2"><FolderOpen size={18} aria-hidden className="text-accent" /> <b>{saveDir.handle.name}</b></p>
                  : <p className="m-0 text-muted">Escolha a pasta “Slides prontos”: cada música do repertório vira uma subpasta.</p>}
                {FS_OK && <Button className="self-start" icon={<FolderOpen size={18} aria-hidden />} onClick={chooseSaveDir} disabled={busy}>{saveDir.handle ? 'Trocar pasta' : 'Escolher pasta'}</Button>}
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
