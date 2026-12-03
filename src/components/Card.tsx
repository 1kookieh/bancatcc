import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  children: ReactNode;
  acao?: ReactNode;
  className?: string;
}

export default function Card({ title, children, acao, className = '' }: CardProps) {
  return (
    <div className={`card shadow-sm ${className}`.trim()}>
      {title && (
        <div className="card-header bg-white d-flex justify-content-between align-items-center">
          <h2 className="h6 mb-0">{title}</h2>
          {acao}
        </div>
      )}
      <div className="card-body">{children}</div>
    </div>
  );
}
