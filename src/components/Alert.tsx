import type { ReactNode } from 'react';

interface AlertProps {
  variant: 'success' | 'danger' | 'warning' | 'info' | 'secondary';
  children: ReactNode;
  onClose?: () => void;
}

export default function Alert({ variant, children, onClose }: AlertProps) {
  return (
    <div className={`alert alert-${variant} d-flex justify-content-between align-items-start`} role="alert">
      <div>{children}</div>
      {onClose && <button type="button" className="btn-close" aria-label="Fechar" onClick={onClose} />}
    </div>
  );
}

export interface Feedback {
  tipo: 'success' | 'danger' | 'warning' | 'info';
  texto: string;
}
