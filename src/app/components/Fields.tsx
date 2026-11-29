/* TextField, TextArea, Select, Checkbox, NumberField e SegmentedControl — componentes de formulário do Figma. */
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { FOCUS_RING } from './Button';

const FIELD = 'w-full rounded-field bg-elevated border border-line px-3 text-ink placeholder:text-muted disabled:opacity-50 ' + FOCUS_RING + ' focus-visible:border-accent';

interface Labelled { label: string; help?: ReactNode; error?: string; hideLabel?: boolean }

function FieldShell({ id, label, help, error, hideLabel, children }: Labelled & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-small font-semibold text-muted'}>{label}</label>
      {children}
      {help && !error && <p id={id + '-help'} className="text-small text-muted m-0">{help}</p>}
      {error && <p id={id + '-err'} role="alert" className="text-small text-danger m-0">{error}</p>}
    </div>
  );
}

export function TextField({ label, help, error, hideLabel, className = '', ...rest }: Labelled & InputHTMLAttributes<HTMLInputElement>) {
  const gen = useId();
  const id = rest.id || gen;
  return (
    <FieldShell id={id} label={label} help={help} error={error} hideLabel={hideLabel}>
      <input {...rest} id={id} className={FIELD + ' h-10 ' + className} aria-invalid={error ? true : undefined}
        aria-describedby={error ? id + '-err' : help ? id + '-help' : undefined} />
    </FieldShell>
  );
}

export function TextArea({ label, help, error, hideLabel, className = '', ...rest }: Labelled & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const gen = useId();
  const id = rest.id || gen;
  return (
    <FieldShell id={id} label={label} help={help} error={error} hideLabel={hideLabel}>
      <textarea {...rest} id={id} className={FIELD + ' py-2 min-h-32 resize-y ' + className} aria-invalid={error ? true : undefined}
        aria-describedby={error ? id + '-err' : help ? id + '-help' : undefined} />
    </FieldShell>
  );
}

export interface Option { value: string; label: string; style?: React.CSSProperties }

export function Select({ label, help, error, hideLabel, options, className = '', ...rest }: Labelled & SelectHTMLAttributes<HTMLSelectElement> & { options: Option[] }) {
  const gen = useId();
  const id = rest.id || gen;
  return (
    <FieldShell id={id} label={label} help={help} error={error} hideLabel={hideLabel}>
      <select {...rest} id={id} className={FIELD + ' h-10 ' + className} aria-describedby={help ? id + '-help' : undefined}>
        {options.map((o) => <option key={o.value} value={o.value} style={o.style}>{o.label}</option>)}
      </select>
    </FieldShell>
  );
}

export function Checkbox({ label, help, className = '', ...rest }: { label: ReactNode; help?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={'flex items-start gap-2 ' + className}>
      <input id={id} type="checkbox" className={'mt-1 h-4 w-4 accent-accent ' + FOCUS_RING} aria-describedby={help ? id + '-help' : undefined} {...rest} />
      <div>
        <label htmlFor={id} className="text-body">{label}</label>
        {help && <p id={id + '-help'} className="text-small text-muted m-0">{help}</p>}
      </div>
    </div>
  );
}

/** Grupo de opções exclusivas (rádio) com aparência de botões. */
export function SegmentedControl<T extends string>({ label, value, options, onChange, disabled, hideLabel }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; disabled?: boolean; hideLabel?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-1 border-0 p-0 m-0 min-w-0" disabled={disabled}>
      <legend className={hideLabel ? 'sr-only' : 'text-small font-semibold text-muted mb-1'}>{label}</legend>
      <div className="inline-flex flex-wrap rounded-field border border-line bg-elevated p-1 gap-1">
        {options.map((o) => (
          <label key={o.value} className={'relative cursor-pointer rounded-[4px] px-3 py-1.5 text-small font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ' +
            (o.value === value ? 'bg-accent text-on-accent' : 'text-ink hover:bg-surface')}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
