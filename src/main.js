/* main.js — Entrada do app.
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
import { store } from './core/store.js';
import { defaultSeed, migrateState, openLibrary } from './storage/library.js';
import { renderSongsList } from './ui/songsList.js';
import { refreshExportPickers } from './ui/exportView.js';
import { refreshDataCard } from './ui/dataCard.js';
import { setupFundos } from './storage/fundos.js';
import { setupFundosUi } from './ui/fundosUi.js';
import { setupNav } from './ui/nav.js';
import { setupSongsList } from './ui/songsList.js';
import { setupSongEditor } from './ui/songEditor.js';
import { setupPreview } from './ui/preview.js';
import { setupLyricsSources } from './integrations/lyrics/sources.js';
import { setupLyricsSearch } from './integrations/lyrics/search.js';
import { setupAutoBuild } from './ui/autoBuild.js';
import { setupImagesOpenverse } from './integrations/images/openverse.js';
import { setupLyricsSplit } from './ui/lyricsSplit.js';
import { setupUndo } from './ui/undo.js';
import { setupExportView } from './ui/exportView.js';
import { setupDiagnostic } from './ui/diagnostic.js';
import { setupExportCues } from './ui/exportCues.js';
import { setupGenView } from './ui/genView.js';
import { setupFolder } from './export/folder.js';
import { setupResults } from './export/results.js';
import { setupGenerate } from './export/generate.js';
import { setupQueue } from './export/queue.js';
import { setupSuggestions } from './ui/suggestions.js';
import { setupLibraryIO } from './ui/libraryIO.js';
import { setupClaudeUi } from './integrations/claude/ui.js';
import { setupShare } from './ui/share.js';
import { setupDataCard } from './ui/dataCard.js';
import { setupInstall } from './pwa/install.js';
import { setupRegister } from './pwa/register.js';
import { setupGroupFolderUi, startGroupFolder } from './ui/groupFolderUi.js';

function init(){
  openLibrary().then(function(saved){
    store.state = (saved && Array.isArray(saved.songs)) ? saved : defaultSeed();
    migrateState();
    renderSongsList();
    refreshExportPickers();
    try{ refreshDataCard(); }catch(e){}
    startGroupFolder();
  }).catch(function(){
    store.state = defaultSeed();
    renderSongsList();
    refreshExportPickers();
    try{ refreshDataCard(); }catch(e){}
  });
}

/* Instruções de topo da v51, na ordem original. */
setupFundos();
setupFundosUi();
setupNav();
setupSongsList();
setupSongEditor();
setupPreview();
setupLyricsSources();
setupLyricsSearch();
setupAutoBuild();
setupImagesOpenverse();
setupLyricsSplit();
setupUndo();
setupExportView();
setupDiagnostic();
setupExportCues();
setupGenView();
setupFolder();
setupResults();
setupGenerate();
setupQueue();
setupSuggestions();
setupLibraryIO();
setupClaudeUi();
setupShare();
setupDataCard();
setupInstall();
setupRegister();
setupGroupFolderUi();

init();

/* Etapa 3: as fontes carregam sob demanda, só as do slide desenhado (render/fontLoader.js).
   O service worker guarda todas no cache na primeira visita: o app continua funcionando sem internet. */
