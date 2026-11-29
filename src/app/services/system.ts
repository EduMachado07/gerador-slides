/* app/services/system.ts — Sem internet, nova versão, instalar, dados do aparelho, pasta do grupo e pasta de fundos.
   Mesmo comportamento da v51 (pwa/register.js, pwa/install.js, ui/dataCard.js, ui/groupFolderUi.js, storage/fundos.js). */
import { store } from '../../core/store';
import { fmtMB } from '../../core/filenames';
import { appDb, appLibrary } from '../../storage/appStorage';
import { GroupFolder } from '../../storage/groupFolder';
import { SetlistFolder } from '../../storage/setlistFolder';
import { readSetlists } from '../../core/setlist';
import { onLibrarySaved, scheduleSave } from '../../storage/library.js';
import { FUNDOS_EXT, FUNDOS_SESSION_NOTE, fundos as fundosJs, onFundosChange, fundosChooseFolder, fundosEnsurePerm, fundosForget, fundosInit, fundosLabel, fundosQueueThumb, fundosRescan } from '../../storage/fundos.js';
import { fsInit, FS_OK } from '../../export/folder.js';
import { dbSet } from '../../storage/db.js';
import { toast } from '../../ui/dom.js';
import { runDiagnostic } from '../../ui/diagnostic.js';
import type { PastaState } from '../components/BackgroundPicker';
import { bump, setUi, ui } from '../state';
import { gen } from './generation';

/* ---- sem internet ---- */
export function watchOnline(): void {
  window.addEventListener('online', () => setUi({ online: true }));
  window.addEventListener('offline', () => setUi({ online: false }));
}

/* ---- service worker e aviso de nova versão (pwa/register.js da v51) ---- */
export const sw = { controlled: false };
export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return;
  if (!(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;
  sw.controlled = !!navigator.serviceWorker.controller;
  let hadController = sw.controlled;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) setUi({ updateReady: true });
    else { hadController = true; sw.controlled = true; bump(); }
  });
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const check = () => { try { reg.update(); } catch { /* sem rede */ } };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    setInterval(check, 30 * 60 * 1000);
  }).catch(() => {});
}
export function updateNow(): void {
  if (gen.busy) { toast('Espere terminar a geração dos vídeos antes de atualizar.'); return; }
  location.reload();
}

/* ---- instalar como app (pwa/install.js da v51) ---- */
let deferredInstall: any = null;
export const install = { available: false };
export function watchInstall(): void {
  window.addEventListener('beforeinstallprompt', (ev: any) => {
    ev.preventDefault();
    deferredInstall = ev;
    let standalone = false;
    try { standalone = window.matchMedia('(display-mode: standalone)').matches; } catch { /* sem suporte */ }
    install.available = !standalone;
    bump();
  });
  window.addEventListener('appinstalled', () => { deferredInstall = null; install.available = false; bump(); toast('App instalado.'); });
}
export function installApp(): void {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  deferredInstall.userChoice.then(() => { deferredInstall = null; install.available = false; bump(); }).catch(() => {});
}

/* ---- dados deste aparelho (ui/dataCard.js da v51) ---- */
export const dataInfo = { usage: '', persisted: null as boolean | null };
export async function refreshDataInfo(): Promise<void> {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      if (est && est.usage != null) dataInfo.usage = fmtMB(est.usage);
    }
    if (navigator.storage && navigator.storage.persisted) dataInfo.persisted = await navigator.storage.persisted();
  } catch { /* sem suporte */ }
  bump();
}
export function askPersist(): void {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(refreshDataInfo).catch(() => {}); } catch { /* sem suporte */ }
}

/* ---- biblioteca do grupo numa pasta (Etapa 2, D-042) ---- */
let lastRead = 0, syncing = false;
export const group = { lastError: '', lastRead: 0 };
export const groupFolder = new GroupFolder(appDb, appLibrary, {
  songs: () => store.state.songs,
  editingId: () => (ui.route === 'editor' && store.editingSong) ? store.editingSong.id : null,
  apply: (ch: any) => {
    ch.put.forEach((sg: any) => {
      const i = store.state.songs.findIndex((x: any) => x.id === sg.id);
      if (i >= 0) store.state.songs[i] = sg; else store.state.songs.push(sg);
    });
    if (ch.removed.length) store.state.songs = store.state.songs.filter((x: any) => ch.removed.indexOf(x.id) < 0);
    scheduleSave();
    bump();
  },
  notify: (msg: string) => { toast(msg); group.lastError = msg; bump(); },
});
/* Etapa 5 (D-064): os repertórios vão na subpasta repertorios/ da mesma pasta, depois das músicas. */
export const setlistFolder = new SetlistFolder(appDb, {
  setlists: () => readSetlists(store.state),
  apply: (list) => { store.state.repertorios = list; setlistSent = JSON.stringify(list); scheduleSave(); bump(); },
  notify: (msg: string) => { toast(msg); group.lastError = msg; bump(); },
});
let setlistSent = '';
function withSetlists(job: () => Promise<any>): () => Promise<any> {
  return async () => {
    const r = await job();
    if (groupFolder.status === 'conectada' && groupFolder.handle) {
      r.repertorios = await setlistFolder.sync(groupFolder.handle);
      setlistSent = JSON.stringify(readSetlists(store.state));
    }
    return r;
  };
}
function reportText(r: any): string {
  const parts: string[] = [];
  if (r.recebidas) parts.push(r.recebidas + (r.recebidas === 1 ? ' música recebida' : ' músicas recebidas'));
  if (r.enviadas) parts.push(r.enviadas + (r.enviadas === 1 ? ' música enviada' : ' músicas enviadas'));
  if (r.conflitos) parts.push(r.conflitos + (r.conflitos === 1 ? ' conflito' : ' conflitos'));
  const rp = r.repertorios;
  if (rp && rp.recebidos) parts.push(rp.recebidos + (rp.recebidos === 1 ? ' repertório recebido' : ' repertórios recebidos'));
  if (rp && rp.enviados) parts.push(rp.enviados + (rp.enviados === 1 ? ' repertório enviado' : ' repertórios enviados'));
  if (rp && rp.conflitos) parts.push(rp.conflitos + (rp.conflitos === 1 ? ' conflito de repertório' : ' conflitos de repertório'));
  return parts.join(', ');
}
async function runGroup(job: () => Promise<any>, announce: boolean, always = false): Promise<void> {
  if (syncing && !always) return;
  syncing = true;
  group.lastError = '';
  try {
    const r = await job();
    lastRead = Date.now(); group.lastRead = lastRead;
    if (announce) { const t = reportText(r); toast(t ? 'Pasta do grupo: ' + t + '.' : 'Pasta do grupo lida. Nada mudou.'); }
  } catch {
    group.lastError = 'erro ao ler a pasta';
    try { await groupFolder.restore(); } catch { /* fica desligada */ }
  } finally {
    syncing = false;
    bump();
  }
}
export async function startGroup(): Promise<void> {
  try { await groupFolder.restore(); } catch { /* sem pasta */ }
  bump();
  if (groupFolder.status === 'conectada') await runGroup(withSetlists(() => groupFolder.sync()), false);
  window.addEventListener('focus', () => { if (groupFolder.status === 'conectada') runGroup(withSetlists(() => groupFolder.sync()), false); });
  onLibrarySaved((res: any) => {
    const ids = res.changed.concat(res.removed);
    const setlistsChanged = JSON.stringify(readSetlists(store.state)) !== setlistSent;
    if ((ids.length || setlistsChanged) && groupFolder.status === 'conectada') runGroup(withSetlists(() => groupFolder.push(ids)), false, true);
  });
}
/** Sem showDirectoryPicker (iPhone, D-068): a pasta do grupo não abre. O caminho é o backup da biblioteca. */
export const GROUP_PHONE_MSG = 'A sincronização com a pasta do grupo só funciona no computador. Neste aparelho, use “Exportar backup” e “Importar”, no cartão “Seus dados”.';
export function groupSupported(): boolean { return typeof (window as any).showDirectoryPicker === 'function'; }
export async function groupPick(): Promise<void> {
  if (!groupSupported()) { toast(GROUP_PHONE_MSG); return; }
  let h: any;
  try { h = await (window as any).showDirectoryPicker({ id: 'bibliotecagrupo', mode: 'readwrite', startIn: 'documents' }); } catch { return; }
  await runGroup(withSetlists(() => groupFolder.connect(h)), true);
}
export function groupReconnect(): Promise<void> { return runGroup(withSetlists(() => groupFolder.reconnect()), true); }
export function groupSync(): Promise<void> { return runGroup(withSetlists(() => groupFolder.sync()), true); }
export async function groupForget(): Promise<void> {
  await groupFolder.forget();
  group.lastRead = 0; group.lastError = '';
  bump();
  toast('Pasta do grupo desligada. As músicas continuam neste aparelho e na pasta.');
}

/* ---- pasta de fundos em vídeo (v49) e pasta "Slides prontos" ---- */
const fundos: any = fundosJs;
export async function initFolders(): Promise<void> {
  onFundosChange(bump);
  await Promise.all([fsInit(), fundosInit()]);
  bump();
}
export const thumbs: Record<string, string> = {};
/** Estado da aba Pasta do seletor de fundo. */
export function pastaState(): PastaState {
  if (!FS_OK) return pastaStateFiles();
  if (!fundos.handle) return { status: 'sem-pasta', entries: [], onChoose: () => { fundosChooseFolder().then(bump); } };
  if (fundos.busy) return { status: 'carregando', entries: [], folderName: fundos.handle.name };
  if (fundos.perm !== 'granted') return { status: 'sem-permissao', entries: [], folderName: fundos.handle.name, onAllow: () => { fundosEnsurePerm().then(bump); } };
  return {
    status: 'pronta', folderName: fundos.handle.name,
    entries: pastaEntries(),
  };
}
function pastaEntries(): PastaState['entries'] {
  return fundos.index.map((e: any) => {
    if (thumbs[e.p] === undefined) {
      thumbs[e.p] = '';
      fundosQueueThumb(e, () => true, (d: string) => { if (d) { thumbs[e.p] = d; bump(); } });
    }
    return { path: e.p, name: fundosLabel(e), thumb: thumbs[e.p] || undefined };
  });
}
/** iPhone (D-068): os vídeos vêm de um <input type="file"> e valem só nesta sessão. */
function pastaStateFiles(): PastaState {
  const onChoose = () => { fundosChooseFolder().then(bump); };
  if (!fundos.files) return { status: 'sem-pasta', entries: [], onChoose, note: FUNDOS_SESSION_NOTE };
  return { status: 'pronta', folderName: fundos.handle?.name, entries: pastaEntries(), onChoose, note: FUNDOS_SESSION_NOTE };
}
export function fundosInfo(): { ok: boolean; name: string; count: number; perm: string; auto: boolean; busy: boolean; session: boolean } {
  return { ok: !!FS_OK, name: fundos.handle ? fundos.handle.name : '', count: fundos.index.length, perm: fundos.perm, auto: !!fundos.auto, busy: !!fundos.busy, session: !!fundos.files };
}
export async function fundosChoose(): Promise<void> { await fundosChooseFolder(); bump(); }
export async function fundosAllow(): Promise<void> { await fundosEnsurePerm(); bump(); }
export async function fundosReread(): Promise<void> { await fundosRescan(); bump(); }
export async function fundosDrop(): Promise<void> { await fundosForget(); bump(); }
export async function fundosSetAuto(on: boolean): Promise<void> {
  fundos.auto = on;
  try { await dbSet('fundosAuto', on); } catch { /* sem banco */ }
  bump();
}
export { FUNDOS_EXT };

/* ---- diagnóstico do PC (ui/diagnostic.js da v51) ---- */
export const diag = { running: false, status: '', report: '' };
export async function runPcDiagnostic(): Promise<void> {
  if (diag.running) return;
  if (gen.busy) { toast('Espere a geração terminar para rodar o diagnóstico.'); return; }
  diag.running = true; diag.report = ''; bump();
  const t0 = performance.now();
  try {
    let rpt: string = await runDiagnostic((t: string) => { diag.status = t; bump(); });
    rpt = rpt.replace(/Tempo total do diagnóstico:.*$/m, 'Tempo total do diagnóstico: ' + Math.round((performance.now() - t0) / 1000) + ' s');
    diag.report = rpt;
    diag.status = 'Pronto. Toque em "Copiar relatório" e cole no chat com o Claude.';
  } catch (e: any) {
    diag.report = 'O diagnóstico parou com erro: ' + (e && e.message ? e.message : e);
    diag.status = 'O diagnóstico parou com erro (copie mesmo assim e mande ao Claude).';
  }
  diag.running = false;
  bump();
}
/** Linhas do relatório que mostram um problema (⚠, erro, sem suporte). */
export function diagProblems(report: string): string[] {
  return report.split('\n').filter((l) => /⚠|erro|não suportado|não liberou|indisponível/i.test(l) && !/^Tempo total/.test(l));
}
export async function copyText(text: string, okMsg: string): Promise<void> {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch { /* sem permissão */ }
  toast(ok ? okMsg : 'Não consegui copiar. Selecione o texto e copie com Ctrl+C.');
}
