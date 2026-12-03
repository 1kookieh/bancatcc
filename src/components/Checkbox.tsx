import { useId } from 'react';
import type { ChangeEvent } from 'react';

interface CheckboxProps {
  label: string;
  name: string;
  checked: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
}

export default function Checkbox({ label, name, checked, onChange, disabled }: CheckboxProps) {
  const id = useId();
  return (
    <div className="form-check mb-3">
      <input id={id} type="checkbox" className="form-check-input" name={name} checked={checked} onChange={onChange} disabled={disabled} />
      <label htmlFor={id} className="form-check-label">
        {label}
      </label>
    </div>
  );
}
