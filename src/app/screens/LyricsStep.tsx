/* T02 — Passo 1: Letra. Buscar ou colar a letra, dividir em slides e revisar a divisão. */
import { useState } from 'react';
import { ArrowDown, ArrowUp, ClipboardPaste, ExternalLink, Merge, Plus, Scissors, Search, Trash2, Wand2, X } from 'lucide-react';
import { store } from '../../core/store';
import { scheduleSave } from '../../storage/library.js';
import { Button, FOCUS_RING } from '../components/Button';
import { Checkbox, SegmentedControl, TextArea, TextField } from '../components/Fields';
import { Card } from '../components/Layout';
import { setUi, ui, useVersion } from '../state';
import { addInstrumentalAfter, addLine, addSlide, deleteLine, deleteSlide, joinNext, moveSlide, setLineText, setTitle, song, splitAt, splitLyrics, toggleLineStyle } from '../services/editor';
import { diagList, googleUrl, lastStage, pickResult, runLyricsSearch, search, searchMore } from '../services/lyrics';
import { autoBuild } from '../services/autoBuild';
import { toast } from '../../ui/dom.js';

/** Letra do campo, por música (fica ao voltar para este passo). */
const rawBySong: Record<string, string> = {};
const opts = { perSlide: '2', dedupe: true };

export function LyricsStep() {
  useVersion();
  const s = song()!;
  const [raw, setRawState] = useState(rawBySong[s.id] || '');
  const [term, setTerm] = useState('');
  const [titleErr, setTitleErr] = useState('');
  const [msg, setMsg] = useState('');
  const setRaw = (v: string) => { rawBySong[s.id] = v; setRawState(v); };
  const perSlide = parseInt(opts.perSlide, 10);
  const slides = s.slides || [];

  function needTitle(): boolean {
    if (String(s.title || '').trim()) return true;
    setTitleErr('Digite o título da música primeiro — ele vira o nome da pasta dos vídeos.');
    document.getElementById('campo-titulo')?.focus();
    return false;
  }
  function doSearch() {
    const t = term.trim() || String(s.title || '').trim();
    if (!t) { setMsg('Digite o nome da música (aqui ou no título) e, se souber, o artista.'); return; }
    if (!term.trim()) setTerm(t);
    setMsg('');
    runLyricsSearch(t);
  }
  function pick(i: number) {
    const it = pickResult(i);
    if (!it) return;
    const clean = String(it.lyrics || '').replace(/\r\n/g, '\n').trim();
    setRaw(clean);
    if (!String(s.title || '').trim() || store.titleAutoFilled) { setTitle(String(it.title || '').trim() || term || 'Sem título'); store.titleAutoFilled = true; }
    setTitleErr('');
    setMsg('Letra de “' + it.title + '” no campo abaixo (' + it.source + '). Revise e toque em Dividir em slides ou em Montar tudo sozinho.');
    toast('Letra carregada, crua.');
  }
  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) { toast('A área de transferência está vazia.'); return; }
      setRaw(text.trim());
      toast(String(s.title || '').trim() ? 'Colado! Revise e toque em "Dividir em slides".' : 'Colado! Agora digite o título da música e toque em "Dividir em slides".');
    } catch {
      toast('Não consegui acessar a área de transferência — clique no campo "Letra da música" e cole com Ctrl+V.');
    }
  }
  function split() {
    if (!raw.trim()) { toast('Cole ou busque a letra primeiro.'); return; }
    if (!needTitle()) return;
    if (splitLyrics(raw, perSlide, opts.dedupe)) setMsg('');
  }
  async function auto(fromScratch: boolean) {
    if (!needTitle()) return;
    const r = await autoBuild(raw, perSlide, opts.dedupe, fromScratch);
    if (r.message) setMsg(r.message);
  }

  const busy = search.running > 0;
  const n = search.items.length;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-5">
        <Card title="Música">
          <div id="campo-titulo-wrap">
            <TextField id="campo-titulo" label="Título da música" value={s.title || ''} error={titleErr} placeholder="Ex.: Porque Ele Vive"
              onChange={(e) => { setTitle(e.target.value); store.titleAutoFilled = false; if (e.target.value.trim()) setTitleErr(''); }} />
          </div>
          <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); doSearch(); }}>
            <div className="min-w-0 flex-1"><TextField label="Buscar letra" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Nome da música e, se souber, o artista" disabled={!ui.online} /></div>
            <Button type="submit" icon={<Search size={18} aria-hidden />} loading={busy} disabled={!ui.online}>Buscar</Button>
          </form>
          {!ui.online && <p className="m-0 text-small text-muted">Sem internet: a busca está desligada. Cole a letra no campo abaixo.</p>}
          {search.started && (
            <div className="flex flex-col gap-2" aria-live="polite">
              <p className="m-0 text-small">
                {n ? <><b>{n} {n > 1 ? 'letras encontradas' : 'letra encontrada'}</b> — toque na música certa.{busy ? ' Ainda procurando…' : ''}</>
                  : busy ? 'Procurando… as letras aparecem aqui assim que forem achadas.'
                  : <span className="text-danger">Ainda não achei nenhuma letra. Cole a letra no campo abaixo.</span>}
              </p>
              {!n && !busy && diagList().length > 0 && <p className="m-0 text-small text-muted">O que cada fonte respondeu: {diagList().join(' · ')}.</p>}
              {n > 0 && (
                <ul className="m-0 flex max-h-72 list-none flex-col gap-1 overflow-y-auto p-0" aria-label="Letras encontradas">
                  {search.items.map((it, i) => (
                    <li key={i}>
                      <button type="button" onClick={() => pick(i)} className={'flex w-full flex-col items-start rounded-field border border-line bg-elevated px-3 py-2 text-left hover:border-accent ' + FOCUS_RING}>
                        <span className="font-semibold">{it.title}</span>
                        <span className="text-small text-muted">{[it.artist, it.album].filter(Boolean).join(' · ')} · {it.source}</span>
                        <span className="text-small text-muted">{it.lyrics.split('\n').filter((l) => l.trim()).slice(0, 2).join(' / ')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-2">
                {search.stage < lastStage() && !busy && <Button variant="ghost" icon={<Search size={18} aria-hidden />} onClick={searchMore}>Continuar pesquisando</Button>}
                {search.stage >= lastStage() && <a href={googleUrl(search.term)} target="_blank" rel="noopener" className={'inline-flex items-center gap-1 rounded-field px-2 text-small font-semibold text-accent underline ' + FOCUS_RING}>Buscar no Google <ExternalLink size={14} aria-hidden /></a>}
              </div>
            </div>
          )}
          {msg && <p className="m-0 text-small text-ink" role="status">{msg}</p>}
          <div className="flex flex-wrap gap-2">
            <Button icon={<ClipboardPaste size={18} aria-hidden />} onClick={paste}>Colar letra</Button>
          </div>
          <TextArea label="Letra da música" value={raw} onChange={(e) => setRaw(e.target.value)} rows={10}
            help="Uma estrofe por bloco, com uma linha vazia entre as estrofes. Use * ao redor de uma palavra para destacá-la em cursiva." />
          <SegmentedControl label="Versos por slide" value={opts.perSlide} onChange={(v) => { opts.perSlide = v; setUi({}); }}
            options={['1', '2', '3', '4'].map((v) => ({ value: v, label: v }))} />
          <Checkbox label="Repetições (refrão) entram só uma vez" checked={opts.dedupe} onChange={(e) => { opts.dedupe = e.target.checked; setUi({}); }} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={split} icon={<Scissors size={18} aria-hidden />}>Dividir em slides</Button>
            <Button onClick={() => auto(false)} icon={<Wand2 size={18} aria-hidden />}>Montar tudo sozinho</Button>
            {slides.length > 0 && <Button variant="ghost" onClick={() => auto(true)}>Refazer do zero</Button>}
          </div>
          <details className="text-small text-muted">
            <summary className={'cursor-pointer rounded-field ' + FOCUS_RING}>Chave da Vagalume (opcional)</summary>
            <div className="mt-2">
              <TextField label="Chave da API da Vagalume" type="password" autoComplete="off" defaultValue={store.state.vagalumeApiKey || ''}
                help="Com a chave, a busca tenta também a Vagalume (3ª rodada). A chave fica só neste computador."
                onChange={(e) => { store.state.vagalumeApiKey = e.target.value.trim(); scheduleSave(); }} />
            </div>
          </details>
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        <Card title={'Slides (' + slides.length + ')'} actions={<Button variant="ghost" icon={<Plus size={18} aria-hidden />} onClick={addSlide}>Slide</Button>}>
          {slides.length === 0 ? (
            <p className="m-0 text-muted">Nenhum slide ainda. Cole a letra e toque em “Dividir em slides”.</p>
          ) : (
            <ol aria-label="Slides" className="m-0 flex list-none flex-col gap-3 p-0">
              {slides.map((sl, i) => (
                <li key={sl.id} className="flex flex-col gap-2 rounded-card border border-line bg-elevated p-3">
                  <div className="flex items-center gap-1">
                    <span className="flex-1 text-small font-semibold text-muted">Slide {i + 1}{sl.semLetra ? ' · instrumental' : ''}</span>
                    <Button variant="ghost" aria-label={'Subir o slide ' + (i + 1)} disabled={i === 0} onClick={() => moveSlide(i, -1)} icon={<ArrowUp size={16} aria-hidden />} />
                    <Button variant="ghost" aria-label={'Descer o slide ' + (i + 1)} disabled={i === slides.length - 1} onClick={() => moveSlide(i, 1)} icon={<ArrowDown size={16} aria-hidden />} />
                    {i < slides.length - 1 && !sl.semLetra && !slides[i + 1].semLetra && <Button variant="ghost" aria-label={'Juntar o slide ' + (i + 1) + ' com o próximo'} title="Juntar com o próximo" onClick={() => joinNext(i)} icon={<Merge size={16} aria-hidden />} />}
                    <Button variant="ghost" aria-label={'Inserir slide instrumental depois do slide ' + (i + 1)} title="Inserir slide sem letra depois" onClick={() => addInstrumentalAfter(i)} icon={<Plus size={16} aria-hidden />} />
                    <Button variant="ghost" aria-label={'Excluir o slide ' + (i + 1)} onClick={() => deleteSlide(i)} icon={<Trash2 size={16} aria-hidden className="text-danger" />} />
                  </div>
                  {sl.semLetra ? <p className="m-0 text-small text-muted">Sem letra: mantém o fundo do slide anterior.</p> : (
                    <div className="flex flex-col gap-1">
                      {sl.lines.map((l, li) => (
                        <div key={li} className="flex items-center gap-1">
                          <label className="sr-only" htmlFor={'l-' + sl.id + '-' + li}>Slide {i + 1}, linha {li + 1}</label>
                          <input id={'l-' + sl.id + '-' + li} value={l.text} onChange={(e) => setLineText(i, li, e.target.value)}
                            className={'h-9 min-w-0 flex-1 rounded-field border border-line bg-surface px-2 ' + (l.style === 'script' ? 'italic ' : 'uppercase ') + FOCUS_RING} />
                          <Button variant="ghost" aria-label={'Linha ' + (li + 1) + ' do slide ' + (i + 1) + ': ' + (l.style === 'script' ? 'cursiva' : 'negrito') + '. Trocar'} onClick={() => toggleLineStyle(i, li)}>{l.style === 'script' ? 'Cursiva' : 'Negrito'}</Button>
                          {li > 0 && <Button variant="ghost" aria-label={'Separar: começar um slide novo na linha ' + (li + 1) + ' do slide ' + (i + 1)} title="Separar aqui" onClick={() => splitAt(i, li)} icon={<Scissors size={16} aria-hidden />} />}
                          <Button variant="ghost" aria-label={'Apagar a linha ' + (li + 1) + ' do slide ' + (i + 1)} onClick={() => deleteLine(i, li)} icon={<X size={16} aria-hidden />} />
                        </div>
                      ))}
                      <Button variant="ghost" className="self-start" icon={<Plus size={16} aria-hidden />} onClick={() => addLine(i)}>Linha</Button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </Card>
        <div className="flex justify-end">
          <Button variant="primary" size="L" disabled={!slides.length} onClick={() => setUi({ step: 'visual', selected: 0 })}>Continuar para Visual</Button>
        </div>
      </div>
    </div>
  );
}
