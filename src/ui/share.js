/* ui/share.js — Enviar e receber músicas.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from '../core/store.js';
import { uid } from '../core/util.js';
import { toast } from './dom.js';
import { fmtMB, folderNameFromTitle } from '../core/filenames.js';

/* =========================================================================
   v44 — ENVIAR / RECEBER UMA MÚSICA · INSTALAR COMO APP · FUNCIONAR SEM INTERNET
   ========================================================================= */
export var SONG_FILE_FORMAT = 'slides-holyrics-musica';
function songFileObject(song){
  /* só a música (nunca a chave do Vagalume nem as outras músicas) */
  var copy = JSON.parse(JSON.stringify(song));
  delete copy.exportSig;   /* v45: "o que já foi gerado" vale só neste aparelho */
  return { formato: SONG_FILE_FORMAT, versao: 1, app: 'v52', exportadoEm: new Date().toISOString(), musica: copy };
}
function songFileBase(song){ return 'musica-' + folderNameFromTitle(song.title || 'Sem título'); }
export function parseSongFile(data){
  if(data && data.formato === SONG_FILE_FORMAT && data.musica && Array.isArray(data.musica.slides)) return data;
  return null;
}
export function addImportedSong(data){
  var sg = JSON.parse(JSON.stringify(data.musica));
  sg.id = uid(); sg.createdAt = Date.now();
  if(!sg.title) sg.title = 'Sem título';
  (sg.slides || []).forEach(function(sl){ sl.id = uid(); });
  store.state.songs.push(sg);
  return sg;
}
export function readFileText(f){
  return new Promise(function(resolve){
    var r = new FileReader();
    r.onload = function(){ resolve(String(r.result || '')); };
    r.onerror = function(){ resolve(''); };
    r.readAsText(f);
  });
}
function downloadTextFile(name, text, mime){
  var blob = new Blob([text], {type: mime || 'application/json'});
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
}
export async function sendSong(song){
  var text = JSON.stringify(songFileObject(song));
  var base = songFileBase(song);
  try{
    /* celular (e Chrome do PC): abre o menu de compartilhar. O Chrome só aceita .txt como arquivo de texto aí. */
    if(navigator.share && navigator.canShare){
      var f = new File([text], base + '.txt', {type:'text/plain'});
      if(navigator.canShare({files:[f]})){
        await navigator.share({files:[f], title: song.title || 'Música'});
        return;
      }
    }
  }catch(err){
    if(err && err.name === 'AbortError') return;   /* fechou o menu: nada a fazer */
  }
  downloadTextFile(base + '.json', text, 'application/json');
  toast('Arquivo da música baixado (' + fmtMB(new Blob([text]).size) + ') — envie por WhatsApp ou e-mail.');
}
/* v52 — vários de uma vez: um arquivo só com as músicas marcadas */
export var PACK_FILE_FORMAT = 'slides-holyrics-musicas';
