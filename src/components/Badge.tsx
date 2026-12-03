import type { ReactNode } from 'react';
import type { VarianteCor } from '../utils/status';

interface BadgeProps {
  variant?: VarianteCor;
  children: ReactNode;
}

export default function Badge({ variant = 'secondary', children }: BadgeProps) {
  const texto = variant === 'warning' || variant === 'info' ? 'text-dark' : '';
  return <span className={`badge text-bg-${variant} ${texto}`.trim()}>{children}</span>;
}
