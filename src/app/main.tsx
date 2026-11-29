/* app/main.tsx — Entrada da interface nova (Etapa 4). Abre com `?ui=nova` até o fim da etapa (D-054). */
import { createRoot } from 'react-dom/client';
import './styles.css';
import { setToastSink } from '../ui/dom.js';
import { setConfirmSink } from '../ui/dialogs.js';
import { App } from './App';
import { askConfirm, showToast } from './state';
import { initLibrary } from './services/library';
import { startGenerationEvents } from './services/generation';
import { applyProfile } from './services/template';
import { askPersist, initFolders, refreshDataInfo, registerServiceWorker, startGroup, watchInstall, watchOnline } from './services/system';

/* A página da v51 vem no index.html: a interface nova tira essa marcação e usa a própria. */
for (const el of Array.from(document.body.children)) if (el.tagName !== 'SCRIPT') el.remove();
const root = document.createElement('div');
root.id = 'app';
document.body.appendChild(root);
document.title = 'Slides Animados para o Holyrics';

setToastSink((msg: string) => showToast(msg));
setConfirmSink((title: string, text: string) => askConfirm(title, text));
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
