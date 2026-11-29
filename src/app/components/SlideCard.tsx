/* SlideCard — cartão de slide do Figma (com letra ou instrumental; normal, selecionado, alterado, em geração, pronto, erro). */
import type { ReactNode } from 'react';
import { FOCUS_RING } from './Button';
import { Badge } from './Badge';

export type SlideStatus = 'normal' | 'alterado' | 'gerando' | 'pronto' | 'erro';

export interface SlideCardProps {
  index: number;
  total: number;
  text: string;
  instrumental?: boolean;
  status?: SlideStatus;
  progress?: number;
  selected?: boolean;
  disabled?: boolean;
  thumb?: ReactNode;
  onSelect?: (index: number) => void;
}

function statusLabel(status: SlideStatus, progress?: number): string {
  if (status === 'gerando') return 'gerando ' + Math.round((progress || 0) * 100) + '%';
  return status === 'normal' ? '' : status;
}

const TONE: Record<SlideStatus, 'neutral' | 'warning' | 'info' | 'success' | 'danger'> = {
  normal: 'neutral', alterado: 'warning', gerando: 'info', pronto: 'success', erro: 'danger',
};

export function SlideCard({ index, total, text, instrumental, status = 'normal', progress, selected = false, disabled, thumb, onSelect }: SlideCardProps) {
  const label = statusLabel(status, progress);
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => onSelect && onSelect(index)}
      className={'group relative flex w-44 shrink-0 flex-col gap-1 rounded-card border bg-surface p-1.5 text-left transition disabled:opacity-50 ' + FOCUS_RING + ' ' +
        (selected ? 'border-accent' : 'border-line hover:border-muted')}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] bg-elevated">
        {thumb}
        {!thumb && (
          <div className="flex h-full items-center justify-center px-2 text-center text-[11px] leading-tight font-semibold uppercase text-ink/90">
            {instrumental ? 'Instrumental' : text}
          </div>
        )}
        {thumb && instrumental && <span className="absolute inset-0 flex items-center justify-center text-small text-muted">Instrumental</span>}
      </div>
      <div className="flex items-center gap-1.5 px-0.5">
        <span className="text-[12px] text-muted">Slide {index + 1}{' '}<span className="sr-only">de {total}</span></span>{' '}
        {label && <Badge tone={TONE[status]}>{label}</Badge>}
      </div>
    </button>
  );
}
