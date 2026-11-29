/* Drawer (painel lateral de 400 px), Modal (confirmação) e Toast — componentes do Figma.
   Drawer e Modal usam o <dialog> do navegador: o foco fica dentro e a tecla Esc fecha. */
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X, CircleCheck, CircleX, Info, Undo2 } from 'lucide-react';
import { Button, FOCUS_RING } from './Button';

function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { try { d.showModal(); } catch { d.setAttribute('open', ''); } }
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onCancel = (e: Event) => { e.preventDefault(); onClose(); };
    d.addEventListener('cancel', onCancel);
    return () => d.removeEventListener('cancel', onCancel);
  }, [onClose]);
  return ref;
}

export function Drawer({ open, title, onClose, children, footer }: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useDialog(open, onClose);
  const id = useId();
  return (
    <dialog ref={ref} aria-labelledby={id}
      className="m-0 ml-auto h-full max-h-none w-[400px] max-w-full border-0 border-l border-line bg-surface p-0 text-ink backdrop:bg-black/50">
      {open && (
        <div className="flex h-full flex-col">
          <header className="flex items-center gap-3 border-b border-line px-5 py-4">
            <h2 id={id} className="m-0 flex-1 text-h2">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Fechar" className={'rounded-field p-1 text-muted hover:text-ink ' + FOCUS_RING}><X size={20} aria-hidden /></button>
          </header>
          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <footer className="border-t border-line px-5 py-4">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

export interface ConfirmRequest { title: string; text: string; resolve: (ok: boolean) => void }

export function ConfirmModal({ req }: { req: ConfirmRequest | null }) {
  const close = (ok: boolean) => { if (req) req.resolve(ok); };
  const ref = useDialog(!!req, () => close(false));
  const id = useId();
  return (
    <dialog ref={ref} aria-labelledby={id} className="m-auto w-[480px] max-w-[92vw] rounded-modal border border-line bg-elevated p-0 text-ink backdrop:bg-black/60">
      {req && (
        <div className="flex flex-col gap-4 p-6">
          <h2 id={id} className="m-0 text-h2">{req.title}</h2>
          <p className="m-0 text-body text-muted">{req.text}</p>
          <div className="flex justify-end gap-2">
            <Button onClick={() => close(false)}>Cancelar</Button>
            <Button variant="primary" autoFocus onClick={() => close(true)}>Confirmar</Button>
          </div>
        </div>
      )}
    </dialog>
  );
}

export interface ToastItem { id: number; text: string; kind: 'sucesso' | 'erro' | 'info'; undo?: () => void }

export function Toasts({ items, onClose }: { items: ToastItem[]; onClose: (id: number) => void }) {
  return (
    <div id="avisos" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex flex-col gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:w-[380px]">
      {items.map((t) => (
        <div key={t.id} role="status" className="pointer-events-auto flex items-start gap-3 rounded-card border border-line bg-elevated px-4 py-3 shadow-lg">
          {t.kind === 'sucesso' ? <CircleCheck size={20} aria-hidden className="text-success" /> : t.kind === 'erro' ? <CircleX size={20} aria-hidden className="text-danger" /> : <Info size={20} aria-hidden className="text-info" />}
          <p className="m-0 flex-1 text-body">{t.text}</p>
          {t.undo && <Button variant="ghost" icon={<Undo2 size={16} aria-hidden />} onClick={() => { t.undo!(); onClose(t.id); }}>Desfazer</Button>}
          <button type="button" aria-label="Fechar aviso" onClick={() => onClose(t.id)} className={'rounded-field text-muted hover:text-ink ' + FOCUS_RING}><X size={16} aria-hidden /></button>
        </div>
      ))}
    </div>
  );
}
