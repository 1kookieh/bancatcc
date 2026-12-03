import { useId } from 'react';
import type { ChangeEvent, InputHTMLAttributes } from 'react';

interface FileInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'type' | 'value'> {
  label: string;
  accept: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  ajuda?: string;
}

export default function FileInput({ label, accept, onChange, error, ajuda, ...props }: FileInputProps) {
  const id = useId();
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept={accept}
        onChange={onChange}
        className={`form-control ${error ? 'is-invalid' : ''}`}
        {...props}
      />
      {error && <div className="invalid-feedback">{error}</div>}
      {ajuda && !error && <div className="form-text">{ajuda}</div>}
    </div>
  );
}
