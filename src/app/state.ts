/* app/state.ts — Estado da interface nova e aviso de redesenho.
   Os dados da música ficam nos mesmos objetos da v51 (core/store). A interface redesenha a cada `bump()`. */
import { useSyncExternalStore } from 'react';
import type { Route, Step } from './components/Layout';
import type { ConfirmRequest, ToastItem } from './components/Overlays';

const listeners = new Set<() => void>();
let version = 0;

export function bump(): void {
  version++;
  listeners.forEach((l) => l());
}
function subscribe(cb: () => void) { listeners.add(cb); return () => { listeners.delete(cb); }; }
/** Redesenha o componente a cada `bump()`. */
export function useVersion(): number {
  return useSyncExternalStore(subscribe, () => version);
}

export type AppRoute = Route | 'editor';
export const ui = {
  route: 'songs' as AppRoute,
  step: 'letra' as Step,
  settingsTab: 'modelo' as 'modelo' | 'dados',
  selected: 0,
  drawer: false,
  search: '',
  saveText: 'salvo ✓',
  toasts: [] as ToastItem[],
  confirm: null as ConfirmRequest | null,
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  updateReady: false,
  ready: false,
};

export function setUi(p: Partial<typeof ui>): void {
  Object.assign(ui, p);
  bump();
}

let toastSeq = 0;
const ERR_RE = /^(erro|não consegui|falh|sem permissão|não foi possível)|erro no slide/i;
export function showToast(text: string, kind?: ToastItem['kind'], undo?: () => void): void {
  const id = ++toastSeq;
  const k = kind || (ERR_RE.test(text) ? 'erro' : /conclu|salv|pront|aplicad|importad|gerad/i.test(text) ? 'sucesso' : 'info');
  ui.toasts = [...ui.toasts.slice(-2), { id, text, kind: k, undo }];
  bump();
  setTimeout(() => closeToast(id), undo ? 8000 : 5000);
}
export function closeToast(id: number): void {
  if (!ui.toasts.some((t) => t.id === id)) return;
  ui.toasts = ui.toasts.filter((t) => t.id !== id);
  bump();
}

/** Confirmação com o Modal do app (substitui o diálogo da v51). */
export function askConfirm(title: string, text: string): Promise<boolean> {
  return new Promise((resolve) => {
    setUi({ confirm: { title, text, resolve: (ok) => { setUi({ confirm: null }); resolve(ok); } } });
  });
}
