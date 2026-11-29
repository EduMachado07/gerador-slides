/* T06 — Repertório do culto (Etapa 5, função 9.2, D-064): lista por data, repertório aberto e "Gerar repertório".
   Estados: vazio; com músicas; geração em andamento; concluído. */
import { CalendarDays, FolderOpen, Play, Plus, Share, Square, Trash2 } from 'lucide-react';
import { setlistTitle, type Setlist } from '../../core/setlist';
import { Button, FOCUS_RING } from '../components/Button';
import { Card, EmptyState } from '../components/Layout';
import { SetlistEditor } from '../components/SetlistEditor';
import { useVersion } from '../state';
import { FS_OK, cancel, chooseSaveDir, gen, saveDir } from '../services/generation';
import {
  createSetlist, generateSetlist, generateSetlistSong, openSetlist, phoneRun, removeSetlist, saveSetlist, saveSetlistSong, selectSetlist,
  setlistRun, setlistSongs, shownSetlists,
} from '../services/setlists';
import { allSongs } from '../services/library';

export function SetlistScreen() {
  useVersion();
  const list = shownSetlists();
  const open = openSetlist();
  const run = open ? setlistRun(open) : null;
  const busy = !!run?.active || (!FS_OK && gen.busy);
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
                <SetlistEditor setlist={open} songs={allSongs()} status={FS_OK ? run?.status : phoneRun.state} busy={busy}
                  onChange={saveSetlist} onGenerate={() => generateSetlist(open)} />
                {busy && <Button variant="danger" className="self-start" icon={<Square size={16} aria-hidden />} onClick={cancel}>Cancelar</Button>}
                <p role="status" className="m-0 text-small empty:hidden">{run?.message || ''}</p>
              </Card>
              {FS_OK ? (
                <Card title="Pasta de destino">
                  {saveDir.handle ? <p className="m-0 flex items-center gap-2"><FolderOpen size={18} aria-hidden className="text-accent" /> <b>{saveDir.handle.name}</b></p>
                    : <p className="m-0 text-muted">Escolha a pasta “Slides prontos”: cada música do repertório vira uma subpasta.</p>}
                  <Button className="self-start" icon={<FolderOpen size={18} aria-hidden />} onClick={chooseSaveDir} disabled={busy}>{saveDir.handle ? 'Trocar pasta' : 'Escolher pasta'}</Button>
                </Card>
              ) : <PhoneSaveCard setlist={open} busy={busy} />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** iPhone e navegadores sem pasta (D-068): cada música é gerada e salva em Arquivos, uma por vez. */
function PhoneSaveCard({ setlist, busy }: { setlist: Setlist; busy: boolean }) {
  const { songs } = setlistSongs(setlist);
  return (
    <Card title="Salvar no aparelho">
      <p className="m-0 text-small text-muted">Este navegador não grava direto em pasta. Gere uma música por vez e toque em “Salvar em Arquivos”.</p>
      {!songs.length ? <p className="m-0 text-muted">Adicione músicas ao repertório.</p> : (
        <ul aria-label="Salvar músicas no aparelho" className="m-0 flex list-none flex-col gap-3 p-0">
          {songs.map((sg) => {
            const st = phoneRun.state[sg.id]?.status;
            const title = sg.title || 'Sem título';
            return (
              <li key={sg.id} className="flex flex-col gap-2">
                <span className="font-semibold">{title}</span>
                <div className="flex flex-wrap gap-2">
                  <Button icon={<Play size={16} aria-hidden />} aria-label={'Gerar ' + title} disabled={busy} onClick={() => generateSetlistSong(setlist, sg)}>Gerar</Button>
                  {st === 'pronto' && <Button variant="primary" icon={<Share size={16} aria-hidden />} aria-label={'Salvar em Arquivos ' + title} disabled={busy} onClick={() => saveSetlistSong(sg)}>Salvar em Arquivos</Button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
