import { useId } from 'react';
import type { ChangeEvent, SelectHTMLAttributes } from 'react';

export interface OpcaoSelect {
  value: string | number;
  label: string;
  disabled?: boolean;
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> {
  label: string;
  name: string;
  value: string | number;
  onChange: (e: ChangeEvent<HTMLSelectElement>) => void;
  options: OpcaoSelect[];
  placeholder?: string;
  error?: string;
  ajuda?: string;
}

export default function Select({ label, name, value, onChange, options, placeholder, error, ajuda, ...props }: SelectProps) {
  const id = useId();
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <select
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        className={`form-select ${error ? 'is-invalid' : ''}`}
        {...props}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <div className="invalid-feedback">{error}</div>}
      {ajuda && !error && <div className="form-text">{ajuda}</div>}
    </div>
  );
}
