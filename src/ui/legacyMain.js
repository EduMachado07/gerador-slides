/* ui/legacyMain.js — Entrada da interface da v51 (antes src/main.js; Etapa 4, D-054).
   Código da v51 (index.html, commit ea122ef), separado em módulos na Etapa 1. */
/* Etapa 4 (D-054): o CSS da v51 carrega com a interface da v51 (antes, um <link> no index.html). */
import './styles.css';
import { store } from '../core/store.js';
import { defaultSeed, migrateState, openLibrary } from '../storage/library.js';
import { renderSongsList } from './songsList.js';
import { refreshExportPickers } from './exportView.js';
import { refreshDataCard } from './dataCard.js';
import { setupFundos } from '../storage/fundos.js';
import { setupFundosUi } from './fundosUi.js';
import { setupNav } from './nav.js';
import { setupSongsList } from './songsList.js';
import { setupSongEditor } from './songEditor.js';
import { setupPreview } from './preview.js';
import { setupLyricsSources } from '../integrations/lyrics/sources.js';
import { setupLyricsSearch } from '../integrations/lyrics/search.js';
import { setupAutoBuild } from './autoBuild.js';
import { setupImagesOpenverse } from '../integrations/images/openverse.js';
import { setupLyricsSplit } from './lyricsSplit.js';
import { setupUndo } from './undo.js';
import { setupExportView } from './exportView.js';
import { setupDiagnostic } from './diagnostic.js';
import { setupExportCues } from './exportCues.js';
import { setupGenView } from './genView.js';
import { setupFolder } from '../export/folder.js';
import { setupResults } from '../export/results.js';
import { setupGenerate } from '../export/generate.js';
import { setupQueue } from '../export/queue.js';
import { setupSuggestions } from './suggestions.js';
import { setupLibraryIO } from './libraryIO.js';
import { setupClaudeUi } from '../integrations/claude/ui.js';
import { setupShare } from './share.js';
import { setupDataCard } from './dataCard.js';
import { setupInstall } from '../pwa/install.js';
import { setupRegister } from '../pwa/register.js';
import { setupGroupFolderUi, startGroupFolder } from './groupFolderUi.js';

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
