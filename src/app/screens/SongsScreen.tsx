/* T01 — Músicas (biblioteca): buscar, abrir, criar e marcar músicas para gerar pela fila ou enviar. */
import { useState } from 'react';
import { Copy, Plus, Search, Share2, Trash2, Play, Square, Users } from 'lucide-react';
import { SCENES_BY_KEY } from '../../core/scenes';
import type { Song } from '../../core/types';
import { sceneThumb } from '../../ui/sceneThumbs.js';
import { queueSongSlides } from '../../export/queue.js';
import { Button, FOCUS_RING } from '../components/Button';
import { Badge } from '../components/Badge';
import { EmptyState } from '../components/Layout';
import { Select } from '../components/Fields';
import { setUi, ui, useVersion } from '../state';
import { allSongs, deleteSong, duplicateSong, listSongs, sendMany, sendOne } from '../services/library';
import { newSong, openSong } from '../services/editor';
import { cancel, gen, queueSongs, queueState, saveDir, songOutdated } from '../services/generation';
import { groupFolder } from '../services/system';
import { toast } from '../../ui/dom.js';

function Thumb({ song }: { song: Song }) {
  const bg = song.defaultBg;
  if (bg && bg.type === 'scene' && SCENES_BY_KEY[bg.value]) return <img src={sceneThumb(bg.value)} alt="" className="h-12 w-20 rounded-[6px] object-cover" />;
  if (bg && bg.type === 'image' && bg.value) return <img src={bg.value} alt="" className="h-12 w-20 rounded-[6px] object-cover" />;
  const color = bg && bg.type === 'color' ? bg.value : '#1E2129';
  return <span aria-hidden className="block h-12 w-20 rounded-[6px] border border-line" style={{ background: color }} />;
}

export function SongsScreen() {
  useVersion();
  const [order, setOrder] = useState<'newest' | 'oldest'>('newest');
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const songs = listSongs(ui.search, order);
  const total = allSongs().length;
  const ids = Object.keys(picked).filter((k) => picked[k] && allSongs().some((s) => s.id === k));
  const q = queueState();
  const onlyExample = total === 1 && /^Exemplo — pode apagar/.test(String(allSongs()[0].title || ''));

  async function runQueue() {
    const sel = allSongs().filter((s) => ids.indexOf(s.id) >= 0 && queueSongSlides(s) > 0);
    if (!sel.length) { toast('Marque pelo menos uma música com slides.'); return; }
    if (!saveDir.handle) { toast('Para gerar várias músicas de uma vez, escolha antes a pasta "Slides prontos" em Configurações → Pastas e dados.'); return; }
    await queueSongs(sel);
  }

  return (
    <div className="flex shrink-0 grow flex-col">
      <div className="flex flex-col gap-6 px-4 py-4 md:px-8 md:py-6">
        <header className="flex flex-wrap items-center gap-4">
          <h1 className="m-0 flex-1 text-display">Músicas</h1>
          <div className="relative order-last w-full sm:order-none sm:w-72">
            <Search aria-hidden size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <label htmlFor="busca-musica" className="sr-only">Buscar música</label>
            <input id="busca-musica" type="search" value={ui.search} onChange={(e) => setUi({ search: e.target.value })} placeholder="Buscar pelo título ou pela letra"
              className={'h-10 w-full rounded-field border border-line bg-elevated pr-3 pl-9 text-ink placeholder:text-muted ' + FOCUS_RING} />
          </div>
          <div className="order-last w-full sm:order-none sm:w-44"><Select label="Ordem" hideLabel value={order} onChange={(e) => setOrder(e.target.value as any)} options={[{ value: 'newest', label: 'Mais novas primeiro' }, { value: 'oldest', label: 'Mais antigas primeiro' }]} /></div>
          <Button variant="primary" size="L" icon={<Plus size={20} aria-hidden />} onClick={newSong}>Nova música</Button>
        </header>

        {groupFolder.status === 'conectada' && (
          <p className="m-0 flex items-center gap-2 text-small text-muted"><Users size={16} aria-hidden /> Biblioteca do grupo ligada: “{groupFolder.name}”. As músicas novas vão para a pasta sozinhas.</p>
        )}
        {onlyExample && <p className="m-0 rounded-card border border-info/40 bg-info/10 px-4 py-3 text-body">Lista quase vazia? Se você usava o app antigo, abra o app antigo, toque em “Exportar biblioteca” e, aqui, em Configurações → Pastas e dados → Importar.</p>}

        {total === 0 ? (
          <EmptyState title="Nenhuma música ainda" text="Crie a primeira música: digite o título, busque a letra e gere os vídeos em 3 passos."
            action={<Button variant="primary" size="L" icon={<Plus size={20} aria-hidden />} onClick={newSong}>Criar primeira música</Button>} />
        ) : songs.length === 0 ? (
          <EmptyState icon={<Search size={40} aria-hidden />} title="Nenhuma música encontrada" text={'Nenhuma música combina com “' + ui.search.trim() + '”. Apague a busca para ver todas.'}
            action={<Button onClick={() => setUi({ search: '' })}>Limpar a busca</Button>} />
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="Lista de músicas">
            {songs.map((s) => {
              const n = (s.slides || []).length;
              const title = s.title || '(sem título)';
              const st = q.status[s.id];
              return (
                <li key={s.id} className={'flex flex-wrap items-center gap-3 rounded-card border bg-surface px-3 py-3 sm:flex-nowrap sm:gap-4 sm:px-4 ' + (picked[s.id] ? 'border-accent' : 'border-line hover:border-muted')}>
                  <input type="checkbox" checked={!!picked[s.id]} disabled={q.active} onChange={(e) => setPicked({ ...picked, [s.id]: e.target.checked })}
                    aria-label={'Marcar ' + title} className={'h-5 w-5 accent-accent ' + FOCUS_RING} />
                  <span className="hidden sm:block"><Thumb song={s} /></span>
                  <button type="button" onClick={() => openSong(s.id)} className={'flex min-w-0 flex-1 flex-col items-start rounded-field text-left ' + FOCUS_RING}>
                    <span className="truncate text-h2 font-semibold">{title}</span>
                    <span className="text-small text-muted">{n} {n === 1 ? 'slide' : 'slides'}{s.createdAt ? ' · criada em ' + new Date(s.createdAt).toLocaleDateString('pt-BR') : ''}</span>
                    {st && <span className="text-small text-ink">{st.text}</span>}
                  </button>
                  {songOutdated(s) && <span className="order-last basis-full pl-8 sm:order-none sm:basis-auto sm:pl-0"><Badge tone="warning">vídeos desatualizados</Badge></span>}
                  <div className="flex shrink-0 gap-1">
                    <Button variant="ghost" aria-label={'Duplicar ' + title} title="Duplicar" onClick={() => duplicateSong(s.id)} icon={<Copy size={18} aria-hidden />} />
                    <Button variant="ghost" aria-label={'Enviar ' + title} title="Enviar (arquivo pequeno para WhatsApp ou e-mail)" onClick={() => sendOne(s.id)} icon={<Share2 size={18} aria-hidden />} />
                    <Button variant="ghost" aria-label={'Excluir ' + title} title="Excluir" onClick={() => deleteSong(s.id)} icon={<Trash2 size={18} aria-hidden className="text-danger" />} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* A barra fica presa no rodapé da área de conteúdo e só existe com música marcada: a lista não ganha folga vazia. */}
      {(ids.length > 0 || q.active || gen.queueMsg) && (
        <div className="sticky bottom-0 z-40 mt-auto flex flex-wrap items-center gap-2 border-t border-line bg-elevated px-4 py-3 sm:gap-3 md:px-8">
          <p className="m-0 min-w-0 flex-1 basis-full text-body sm:basis-0" role="status">
            {q.active ? (gen.progress.label || 'Gerando a fila…') : gen.queueMsg || (ids.length + (ids.length === 1 ? ' música marcada' : ' músicas marcadas'))}
          </p>
          {q.active ? (
            <Button variant="danger" icon={<Square size={16} aria-hidden />} onClick={cancel} disabled={gen.cancelling}>Cancelar</Button>
          ) : (
            <>
              {ids.length > 0 && <Button variant="secondary" icon={<Share2 size={18} aria-hidden />} onClick={() => sendMany(ids)}>Enviar ({ids.length})</Button>}
              {ids.length > 0 && <Button variant="primary" icon={<Play size={18} aria-hidden />} onClick={runQueue}>Gerar marcadas ({ids.length})</Button>}
              {ids.length > 0 && <Button variant="ghost" onClick={() => setPicked({})}>Desmarcar</Button>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
