/* ui/exportMarks.js — Marcas "gerado", "alterado" e "novo" dos slides.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { activeView } from './nav.js';
import { collectExportJobs, exportRenderParams, jobKey, lineEntryFromControls, lineEntryOfItem, songOfProgram } from '../export/jobs.js';
import { exportFileName, folderNameFromTitle } from '../core/filenames.js';
import { jobSignature } from '../core/signature.js';
import { renderExportCueList } from './exportCues.js';
import { FS_OK, saveDir } from '../export/folder.js';

/* v47: arquivos .mp4 que já estão na subpasta da música (lidos 1 vez, sem pedir permissão nova; se o Chrome não deixar, simplesmente não marca nada) */
export var fsKnown = { folder: null, names: null, loading: false };
async function fsListSongFiles(folderName){
  if(!FS_OK || !saveDir.handle) return null;
  try{
    var okPerm = false;
    for(var m of ['readwrite', 'read']){ try{ if(await saveDir.handle.queryPermission({mode: m}) === 'granted'){ okPerm = true; break; } }catch(e){} }
    if(!okPerm) return null;
    var dir = await saveDir.handle.getDirectoryHandle(folderName, {create: false});
    var names = {};
    for await (var pair of dir.entries()){ if(pair[1].kind === 'file' && /\.mp4$/i.test(pair[0])) names[pair[0]] = true; }
    return names;
  }catch(e){ return null; }       /* pasta da música ainda não existe, sem permissão, etc. */
}
export function fsKnownEnsure(song){
  if(!song || !FS_OK || !saveDir.handle || fsKnown.loading) return;
  var fo = folderNameFromTitle(song.title);
  if(fsKnown.folder === fo) return;
  fsKnown.loading = true;
  fsListSongFiles(fo).then(function(names){
    fsKnown.folder = fo; fsKnown.names = names; fsKnown.loading = false;
    if(names && Object.keys(names).length && activeView === 'export'){ try{ renderExportCueList(); }catch(e){} }
  }, function(){ fsKnown.folder = fo; fsKnown.names = null; fsKnown.loading = false; });
}
export function exportMarks(){
  var song = songOfProgram();
  if(!song) return null;
  var known = (fsKnown.folder && fsKnown.folder === folderNameFromTitle(song.title)) ? fsKnown.names : null;
  var hasKnown = !!(known && Object.keys(known).length);
  var hasSig = !!(song.exportSig && song.exportSig.slides);
  if(!hasSig && !hasKnown) return null;
  var cj = collectExportJobs();
  if(cj.bgOnly) return null;
  var rp = exportRenderParams(), le = lineEntryFromControls(), st = hasSig ? song.exportSig.slides : {}, out = {};
  cj.jobs.forEach(function(j){
    var k = jobKey(j), fname = exportFileName(j, 'mp4', cj.numOffset);
    if(st[k] === undefined){ out[k] = (hasKnown && known[fname]) ? 'pasta' : 'novo'; return; }
    out[k] = st[k] === jobSignature(j, rp, lineEntryOfItem(j, le), fname) ? 'ok' : 'mudou';
  });
  return out;
}
export function markTag(m){
  return m === 'ok' ? '<span class="cueTag ok">✓ gerado</span>' : m === 'mudou' ? '<span class="cueTag chg">✏ alterado</span>' : m === 'novo' ? '<span class="cueTag new">🆕 novo</span>' :
    m === 'pasta' ? '<span class="cueTag pst" title="Já existe um arquivo com esse nome na pasta (gerado antes do app guardar o registro de alterações). Se você mexeu nesse slide, marque ele à mão.">📁 já na pasta</span>' : '';
}
