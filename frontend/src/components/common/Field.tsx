import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Icon } from './Icon';
import { cx } from '../../utils/format';

interface Base {
  label?: string;
  error?: string;
  hideLabel?: boolean;
}

export const TextField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Base & { trailing?: ReactNode; variant?: 'pill' | 'outline' }>(
  function TextField({ label, error, hideLabel = true, trailing, variant = 'pill', className, id, ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <div className={cx('field', className)}>
        {label && (
          <label htmlFor={fid} className={hideLabel ? 'sr-only' : 'field__label'}>
            {label}
          </label>
        )}
        <div className="select-wrap">
          <input ref={ref} id={fid} className={cx('input', variant === 'outline' && 'input--outline')} aria-invalid={!!error} aria-describedby={error ? `${fid}-e` : undefined} placeholder={rest.placeholder ?? label} {...rest} />
          {trailing}
        </div>
        {error && (
          <span id={`${fid}-e`} className="field__error">
            {error}
          </span>
        )}
      </div>
    );
  },
);

export function SelectField({ label, error, options, placeholder, className, id, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & Base & { options: { value: string; label: string }[]; placeholder?: string }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cx('field', className)}>
      {label && (
        <label htmlFor={fid} className="sr-only">
          {label}
        </label>
      )}
      <div className="select-wrap">
        <select id={fid} className="select" aria-invalid={!!error} style={{ color: rest.value ? undefined : 'rgba(165,165,165,.6)' }} {...rest}>
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" size={20} stroke={1.3} />
      </div>
      {error && <span className="field__error">{error}</span>}
    </div>
  );
}

export function TextArea({ label, error, className, id, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & Base) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cx('field', className)}>
      {label && (
        <label htmlFor={fid} className="sr-only">
          {label}
        </label>
      )}
      <textarea id={fid} className="textarea" aria-invalid={!!error} placeholder={rest.placeholder ?? label} {...rest} />
      {error && <span className="field__error">{error}</span>}
    </div>
  );
}
