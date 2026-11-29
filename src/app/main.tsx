/* app/main.tsx — Entrada da interface em 3 passos (Etapa 4). */
import { createRoot } from 'react-dom/client';
import './styles.css';
import { setToastSink } from '../ui/dom.js';
import { setConfirmSink } from '../ui/dialogs.js';
import { App } from './App';
import { askConfirm, showToast } from './state';
import { initLibrary } from './services/library';
import { startGenerationEvents } from './services/generation';
import { applyProfile } from './services/template';
import { setupFundos } from '../storage/fundos.js';
import { askPersist, initFolders, refreshDataInfo, registerServiceWorker, startGroup, watchInstall, watchOnline } from './services/system';

const root = document.getElementById('app')!;

setToastSink((msg: string) => showToast(msg));
setConfirmSink((title: string, text: string) => askConfirm(title, text));
setupFundos();            /* temas dos vídeos de fundo conhecidos (v49) */
startGenerationEvents();
watchOnline();
watchInstall();
registerServiceWorker();
askPersist();

createRoot(root).render(<App />);

initLibrary().then(() => {
  applyProfile(null);
  refreshDataInfo();
  startGroup();
});
initFolders();
