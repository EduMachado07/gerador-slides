/* ui/groupFolderUi.js — Cartão de dados: biblioteca do grupo numa pasta e backup da migração (Etapa 2).
   A pasta fica no Google Drive para computador. Cada PC do grupo escolhe a mesma pasta. */
import { store } from '../core/store.js';
import { appDb, appLibrary } from '../storage/appStorage.js';
import { GroupFolder } from '../storage/groupFolder.js';
import { BACKUP_KEY } from '../storage/migrateV51.js';
import { onLibrarySaved, scheduleSave } from '../storage/library.js';
import { renderSongsList } from './songsList.js';
import { refreshExportPickers } from './exportView.js';
import { toast } from './dom.js';

var lastRead = 0;
var lastError = '';
var syncing = false;

function editorOpen(){
  var v = document.getElementById('view-songEditor');
  return !!(v && v.classList.contains('active'));
}

export var groupFolder = new GroupFolder(appDb, appLibrary, {
  songs: function(){ return store.state.songs; },
  editingId: function(){ return (editorOpen() && store.editingSong) ? store.editingSong.id : null; },
  apply: function(ch){
    ch.put.forEach(function(sg){
      var i = store.state.songs.findIndex(function(x){ return x.id === sg.id; });
      if(i >= 0) store.state.songs[i] = sg; else store.state.songs.push(sg);
    });
    if(ch.removed.length) store.state.songs = store.state.songs.filter(function(x){ return ch.removed.indexOf(x.id) < 0; });
    renderSongsList();
    refreshExportPickers();
    scheduleSave();
  },
  notify: function(msg){ toast(msg); lastError = msg; renderGroupStatus(); }
});

function pad(n){ return String(n).padStart(2, '0'); }

export function renderGroupStatus(){
  var el = document.getElementById('grupoStatus');
  if(!el) return;
  var st = groupFolder.status;
  var show = function(id, on){ var b = document.getElementById(id); if(b) b.style.display = on ? '' : 'none'; };
  show('btnGrupoPick', st !== 'conectada');
  show('btnGrupoPerm', st === 'sem-permissao');
  show('btnGrupoSync', st === 'conectada');
  show('btnGrupoForget', st !== 'desligada');
  var txt;
  if(st === 'conectada'){
    txt = '👥 Biblioteca do grupo: pasta “' + groupFolder.name + '” ligada ✓';
    if(lastRead){ var d = new Date(lastRead); txt += ' · lida às ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  } else if(st === 'sem-permissao'){
    txt = '👥 Biblioteca do grupo: a pasta “' + groupFolder.name + '” precisa de permissão. Toque em 🔓 Reconectar pasta.';
  } else {
    txt = '👥 Biblioteca do grupo: desligada. Escolha uma pasta do Google Drive para dividir as músicas com o grupo.';
  }
  if(lastError) txt += ' · ' + lastError;
  el.textContent = txt;
}

function reportText(r){
  var parts = [];
  if(r.recebidas) parts.push(r.recebidas + (r.recebidas === 1 ? ' música recebida' : ' músicas recebidas'));
  if(r.enviadas) parts.push(r.enviadas + (r.enviadas === 1 ? ' música enviada' : ' músicas enviadas'));
  if(r.conflitos) parts.push(r.conflitos + (r.conflitos === 1 ? ' conflito' : ' conflitos'));
  return parts.join(', ');
}

/* Uma leitura por vez (o foco da janela repete). O envio depois de salvar nunca fica de fora: a pasta põe os 2 em fila. */
async function run(job, announce, always){
  if(syncing && !always) return;
  syncing = true;
  lastError = '';
  try{
    var r = await job();
    lastRead = Date.now();
    if(announce){ var t = reportText(r); toast(t ? 'Pasta do grupo: ' + t + '.' : 'Pasta do grupo lida. Nada mudou.'); }
  }catch(e){
    lastError = 'erro ao ler a pasta';
    try{ await groupFolder.restore(); }catch(e2){}
  }finally{
    syncing = false;
    renderGroupStatus();
  }
}

/** Abertura do app, depois da leitura da biblioteca: volta a pasta e lê as mudanças. */
export async function startGroupFolder(){
  try{ await groupFolder.restore(); }catch(e){}
  renderGroupStatus();
  if(groupFolder.status === 'conectada') await run(function(){ return groupFolder.sync(); }, false);
  refreshBackupButton();
}

async function refreshBackupButton(){
  var b = document.getElementById('btnBackupV51');
  if(!b) return;
  try{ b.style.display = (await appDb.settings.get(BACKUP_KEY)) ? '' : 'none'; }catch(e){ b.style.display = 'none'; }
}

async function downloadBackup(){
  var bk = await appDb.settings.get(BACKUP_KEY);
  if(!bk || !bk.blob){ toast('Não há backup da migração neste aparelho.'); return; }
  var d = new Date(bk.em || Date.now());
  var url = URL.createObjectURL(bk.blob);
  var a = document.createElement('a');
  a.href = url; a.download = 'backup-biblioteca-v51-' + d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
}

export function setupGroupFolderUi(){
  document.getElementById('btnGrupoPick').addEventListener('click', async function(){
    if(typeof window.showDirectoryPicker !== 'function'){ toast('Use o Chrome ou o Edge atualizado, no computador.'); return; }
    var h;
    try{ h = await window.showDirectoryPicker({id:'bibliotecagrupo', mode:'readwrite', startIn:'documents'}); }
    catch(e){ return; }   // o usuário fechou a janela
    await run(function(){ return groupFolder.connect(h); }, true);
  });
  document.getElementById('btnGrupoPerm').addEventListener('click', function(){ run(function(){ return groupFolder.reconnect(); }, true); });
  document.getElementById('btnGrupoSync').addEventListener('click', function(){ run(function(){ return groupFolder.sync(); }, true); });
  document.getElementById('btnGrupoForget').addEventListener('click', async function(){
    await groupFolder.forget();
    lastRead = 0; lastError = '';
    renderGroupStatus();
    toast('Pasta do grupo desligada. As músicas continuam neste aparelho e na pasta.');
  });
  document.getElementById('btnBackupV51').addEventListener('click', function(){ downloadBackup(); });
  // Tarefa 8: ler a pasta quando a janela recebe o foco (o Drive pode ter trazido mudanças de outro PC).
  window.addEventListener('focus', function(){
    if(groupFolder.status === 'conectada') run(function(){ return groupFolder.sync(); }, false);
  });
  onLibrarySaved(function(res){
    var ids = res.changed.concat(res.removed);
    if(ids.length && groupFolder.status === 'conectada') run(function(){ return groupFolder.push(ids); }, false, true);
  });
  renderGroupStatus();
}
