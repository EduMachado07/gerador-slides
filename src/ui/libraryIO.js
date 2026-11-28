/* ui/libraryIO.js — Exportar e importar a biblioteca.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { toast } from './dom.js';
import { migrateState, scheduleSave } from '../storage/library.js';
import { confirmDialog } from './dialogs.js';
import { renderSongsList } from './songsList.js';
import { PACK_FILE_FORMAT, SONG_FILE_FORMAT, addImportedSong, parseSongFile, readFileText } from './share.js';

/* Instruções de topo da v51 (eventos e início), na ordem original. */
export function setupLibraryIO(){
/* =========================================================================
   EXPORT / IMPORT LIBRARY (JSON backup)
   ========================================================================= */
document.getElementById('btnExport').addEventListener('click', function(){
  var blob = new Blob([JSON.stringify(store.state, null, 2)], {type:'application/json'});
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  var d = new Date();
  var stamp = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  a.href = url; a.download = 'biblioteca-slides-' + stamp + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
});
document.getElementById('btnImportTrigger').addEventListener('click', function(){
  document.getElementById('importFile').click();
});
document.getElementById('importFile').addEventListener('change', async function(e){
  var files = Array.prototype.slice.call(e.target.files || []);
  e.target.value = '';
  if(!files.length) return;
  var songs = [], libs = [], badJson = 0, notValid = 0;
  for(var i = 0; i < files.length; i++){
    var txt = await readFileText(files[i]);
    var data = null;
    try{ data = JSON.parse(txt); }catch(err){ badJson++; continue; }
    var sf = parseSongFile(data);
    if(sf) songs.push(sf);
    else if(data && data.formato === PACK_FILE_FORMAT && Array.isArray(data.musicas)){
      var okPack = 0;
      data.musicas.forEach(function(m){ if(m && Array.isArray(m.slides)){ songs.push({formato: SONG_FILE_FORMAT, musica: m}); okPack++; } });
      if(!okPack) notValid++;
    }
    else if(data && Array.isArray(data.songs)) libs.push(data);
    else notValid++;
  }
  if(libs.length && (songs.length || libs.length > 1)){
    toast('Escolha só a biblioteca inteira OU só arquivos de música — não os dois juntos.');
    return;
  }
  if(libs.length === 1){
    confirmDialog('Importar biblioteca', 'Isso substitui TODAS as músicas e cultos atuais pelos do arquivo importado. Deseja continuar?').then(function(ok){
      if(!ok) return;
      store.state = libs[0];
      scheduleSave();
      renderSongsList();
      toast('Biblioteca importada.');
    });
    return;
  }
  if(!songs.length){
    toast(files.length === 1 && badJson ? 'Arquivo inválido.' : 'Arquivo não parece ser uma biblioteca nem uma música válida.');
    return;
  }
  var added = 0, skipped = 0, lastTitle = '';
  for(var j = 0; j < songs.length; j++){
    var title = String(songs[j].musica.title || 'Sem título');
    var dup = store.state.songs.some(function(sg){ return String(sg.title || '').trim().toLowerCase() === title.trim().toLowerCase(); });
    if(dup){
      var ok2 = await confirmDialog('Música já existe', 'Já existe "' + title + '" na sua lista. Importar mesmo assim? A nova entra como cópia; a que você já tem não muda.');
      if(!ok2){ skipped++; continue; }
      songs[j].musica.title = title + ' (importada)';
    }
    var added1 = addImportedSong(songs[j]);
    lastTitle = added1.title; added++;
  }
  if(added){ migrateState(); scheduleSave(); renderSongsList(); }
  var msg = added === 1 ? 'Música importada: ' + lastTitle : (added ? added + ' músicas importadas.' : 'Nada importado.');
  if(skipped) msg += ' (' + skipped + ' ignorada' + (skipped > 1 ? 's' : '') + ')';
  toast(msg);
});
}
