/* Badge — selo de estado do Figma (desatualizado, alterado, pronto, erro, info, neutro). */
import type { ReactNode } from 'react';

export type Tone = 'neutral' | 'warning' | 'info' | 'success' | 'danger';

const TONES: Record<Tone, string> = {
  neutral: 'bg-elevated text-muted border-line',
  warning: 'bg-warning/12 text-warning border-warning/40',
  info: 'bg-info/12 text-info border-info/40',
  success: 'bg-success/12 text-success border-success/40',
  danger: 'bg-danger/12 text-danger border-danger/40',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] font-semibold leading-4 ' + TONES[tone]}>{children}</span>;
}
