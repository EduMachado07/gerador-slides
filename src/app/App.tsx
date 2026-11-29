/* App — moldura comum (docs/04, seção 7): menu lateral, banners globais, conteúdo, avisos e confirmação. */
import { useEffect, useRef } from 'react';
import { Button } from './components/Button';
import { Banner, Sidebar } from './components/Layout';
import { ConfirmModal, Toasts } from './components/Overlays';
import { closeToast, setUi, ui, useVersion } from './state';
import { SongsScreen } from './screens/SongsScreen';
import { EditorScreen } from './screens/EditorScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { HelpScreen } from './screens/HelpScreen';
import { CutScreen } from './screens/CutScreen';
import { SetlistScreen } from './screens/SetlistScreen';
import { closeEditor } from './services/editor';
import { sw, updateNow } from './services/system';

export function App() {
  useVersion();
  const mainRef = useRef<HTMLElement>(null);
  const route = ui.route;
  useEffect(() => { mainRef.current?.scrollTo?.(0, 0); }, [route]);

  const navCurrent = route === 'editor' ? 'songs' : route;
  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      <a href="#conteudo" className="sr-only-focusable absolute left-2 top-2 z-50 rounded-field bg-accent px-3 py-2 font-semibold text-on-accent">Pular para o conteúdo</a>
      <Sidebar current={navCurrent} onGo={(r) => { if (ui.route === 'editor') closeEditor(); setUi({ route: r }); }}
        footer={<span>v2.0.0 · <span id="estado-salvamento" aria-live="polite">{ui.saveText}</span> · {sw.controlled ? 'offline pronto' : 'online'}</span>} />
      {/* relative: os rótulos invisíveis (sr-only, position absolute) ficam presos à área de conteúdo e não esticam a página.
          overscroll-contain: a rolagem no fim da área não passa para a página. */}
      <main id="conteudo" ref={mainRef} className="relative flex min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain" tabIndex={-1}>
        <div className="flex flex-col gap-3 px-4 pt-4 md:px-8 md:pt-6 empty:hidden">
          {!ui.online && <Banner kind="offline">Sem internet. A busca de letra e de imagem não funciona; o resto do app continua funcionando.</Banner>}
          {ui.updateReady && (
            <Banner kind="versao" actions={<><Button variant="primary" onClick={updateNow}>Atualizar agora</Button><Button variant="ghost" onClick={() => setUi({ updateReady: false })}>Depois</Button></>}>
              Nova versão disponível.
            </Banner>
          )}
        </div>
        {!ui.ready ? <p className="px-4 py-4 md:px-8 md:py-6 text-muted" role="status">Abrindo a biblioteca…</p>
          : route === 'editor' ? <EditorScreen />
          : route === 'settings' ? <SettingsScreen />
          : route === 'help' ? <HelpScreen />
          : route === 'cortar' ? <CutScreen />
          : route === 'repertorio' ? <SetlistScreen />
          : <SongsScreen />}
      </main>
      <Toasts items={ui.toasts} onClose={closeToast} />
      <ConfirmModal req={ui.confirm} />
    </div>
  );
}
