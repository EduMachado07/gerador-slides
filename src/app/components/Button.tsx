/* Button — componente do Figma (variantes: primário, secundário, fantasma, perigo; tamanhos M e L). */
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'M' | 'L';
  loading?: boolean;
  icon?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent hover:brightness-110 active:brightness-95',
  secondary: 'bg-elevated text-ink border border-line hover:border-muted',
  ghost: 'bg-transparent text-ink hover:bg-elevated',
  danger: 'bg-transparent text-danger border border-danger/70 hover:bg-danger/10',
};

export const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

/** `iconOnly`: botão só com ícone; no iPhone, a largura cai para 40 px (D-067). */
export function buttonClass(variant: ButtonVariant = 'secondary', size: 'M' | 'L' = 'M', extra = '', iconOnly = false): string {
  return [
    'inline-flex items-center justify-center gap-2 rounded-field font-semibold whitespace-nowrap transition',
    size === 'L' ? 'h-12 px-5 text-body' : iconOnly ? 'h-10 px-2.5 sm:px-4 text-body' : 'h-10 px-4 text-body',
    VARIANT[variant],
    'disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:brightness-100',
    FOCUS_RING,
    extra,
  ].join(' ');
}

export function Button({ variant = 'secondary', size = 'M', loading = false, icon, className = '', disabled, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className, !children && !loading)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 aria-hidden size={18} className="animate-spin" /> : icon}
      {children}
    </button>
  );
}
