/* Stepper, Sidebar, Banner, EmptyState e Card — componentes de estrutura do Figma. */
import { useId, type ReactNode } from 'react';
import { Check, Film, Music, CalendarDays, Scissors, SlidersHorizontal, CircleHelp, WifiOff, RefreshCw, TriangleAlert, Download } from 'lucide-react';
import { FOCUS_RING } from './Button';
import { Badge } from './Badge';

export type Step = 'letra' | 'visual' | 'gerar';
const STEPS: { key: Step; label: string }[] = [{ key: 'letra', label: 'Letra' }, { key: 'visual', label: 'Visual' }, { key: 'gerar', label: 'Gerar' }];

/** Stepper: 3 passos (Letra, Visual, Gerar); passo atual, concluído e futuro. Cada passo concluído ou atual é um botão. */
export function Stepper({ current, onGo, canGo }: { current: Step; onGo?: (s: Step) => void; canGo?: (s: Step) => boolean }) {
  const idx = STEPS.findIndex((s) => s.key === current);
  return (
    <nav aria-label="Passos da música">
      <ol className="m-0 flex list-none flex-wrap items-center gap-2 p-0 sm:gap-3">
        {STEPS.map((s, i) => {
          const done = i < idx, cur = i === idx;
          const enabled = !cur && (canGo ? canGo(s.key) : done);
          const dot = (
            <span className={'flex h-7 w-7 items-center justify-center rounded-full text-small font-semibold ' +
              (done ? 'bg-success text-on-accent' : cur ? 'bg-accent text-on-accent' : 'bg-elevated text-muted border border-line')}>
              {done ? <Check size={16} aria-hidden /> : i + 1}
            </span>
          );
          return (
            <li key={s.key} className="flex items-center gap-2 sm:gap-3">
              {i > 0 && <span aria-hidden className={'h-0.5 w-5 sm:w-12 ' + (i <= idx ? 'bg-accent' : 'bg-line')} />}
              {enabled ? (
                <button type="button" onClick={() => onGo?.(s.key)} className={'flex items-center gap-2 rounded-field text-body ' + FOCUS_RING + (done ? ' text-ink' : ' text-muted')}>
                  {dot}<span>{s.label}</span><span className="sr-only">{done ? ' (concluído)' : ''}</span>
                </button>
              ) : (
                <span aria-current={cur ? 'step' : undefined} className={'flex items-center gap-2 ' + (cur ? 'font-semibold text-ink' : 'text-muted')}>{dot}<span>{s.label}</span></span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export type Route = 'songs' | 'repertorio' | 'cortar' | 'settings' | 'help';
const NAV: { key: Route; label: string; icon: ReactNode; soon?: boolean }[] = [
  { key: 'songs', label: 'Músicas', icon: <Music size={20} aria-hidden /> },
  { key: 'repertorio', label: 'Repertório', icon: <CalendarDays size={20} aria-hidden /> },
  { key: 'cortar', label: 'Cortar vídeo', icon: <Scissors size={20} aria-hidden /> },
  { key: 'settings', label: 'Configurações', icon: <SlidersHorizontal size={20} aria-hidden /> },
  { key: 'help', label: 'Ajuda', icon: <CircleHelp size={20} aria-hidden /> },
];

/** Menu lateral (240 px). Um item ainda sem tela fica desabilitado com o selo "Em breve" (D-056, D-065).
 *  Abaixo de 768 px (iPhone), o menu vira uma barra de abas embaixo da tela, acima da barra de início (D-067). */
export function Sidebar({ current, onGo, footer }: { current: Route; onGo: (r: Route) => void; footer?: ReactNode }) {
  return (
    <aside className="order-last flex shrink-0 flex-col border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:order-none md:w-60 md:border-t-0 md:border-r md:pb-0">
      <div className="hidden items-center gap-2 px-5 py-6 font-semibold md:flex"><Film size={20} aria-hidden className="text-accent" /> Slides Holyrics</div>
      <nav aria-label="Menu principal" className="flex-1 px-1 md:px-3">
        <ul className="m-0 flex list-none gap-1 p-0 md:flex-col">
          {NAV.map((n) => {
            const on = n.key === current;
            return (
              <li key={n.key} className="min-w-0 flex-1 md:flex-none">
                <button type="button" disabled={n.soon} aria-current={on ? 'page' : undefined} onClick={() => onGo(n.key)}
                  className={'flex h-14 w-full flex-col items-center justify-center gap-0.5 rounded-field px-1 text-center text-[11px] leading-tight md:h-10 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-left md:text-body ' + FOCUS_RING + ' ' +
                    (on ? 'bg-accent/15 font-semibold text-accent' : n.soon ? 'cursor-not-allowed text-muted' : 'text-ink hover:bg-elevated')}>
                  {n.icon}<span className="max-w-full md:flex-1 md:whitespace-nowrap">{n.label}</span>
                  {n.soon && <span className="hidden md:inline-flex"><Badge>Em breve</Badge></span>}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="hidden px-5 py-4 text-small text-muted md:block">{footer}</div>
    </aside>
  );
}

export type BannerKind = 'offline' | 'versao' | 'permissao' | 'aviso';
export function Banner({ kind, children, actions }: { kind: BannerKind; children: ReactNode; actions?: ReactNode }) {
  const icon = kind === 'offline' ? <WifiOff size={20} aria-hidden /> : kind === 'versao' ? <RefreshCw size={20} aria-hidden /> : kind === 'permissao' ? <Download size={20} aria-hidden /> : <TriangleAlert size={20} aria-hidden />;
  const tone = kind === 'versao' ? 'border-info/50 bg-info/10' : kind === 'offline' ? 'border-line bg-elevated' : 'border-warning/50 bg-warning/10';
  return (
    <div role={kind === 'versao' ? 'alert' : 'status'} className={'flex flex-wrap items-center gap-3 rounded-card border px-4 py-3 ' + tone}>
      {icon}<div className="min-w-0 flex-1 text-body">{children}</div>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, text, action, icon }: { title: string; text?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line bg-surface px-4 py-8 text-center sm:px-6 sm:py-12">
      <div className="text-accent">{icon || <Music size={40} aria-hidden />}</div>
      <h2 className="m-0 text-h2">{title}</h2>
      {text && <p className="m-0 max-w-md text-muted">{text}</p>}
      {action}
    </div>
  );
}

export function Card({ title, children, className = '', actions, headingLevel = 2 }: { title?: ReactNode; children: ReactNode; className?: string; actions?: ReactNode; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  const id = useId();
  return (
    <section aria-labelledby={title ? id : undefined} className={'flex min-w-0 flex-col gap-3 rounded-card border border-line bg-surface p-4 sm:p-5 ' + className}>
      {(title || actions) && (
        <div className="flex items-center gap-3">
          {title && <H id={id} className="m-0 flex-1 text-h2">{title}</H>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
