import type { ReactNode } from 'react';

interface IndicadorProps {
  titulo: string;
  valor: number | string;
  cor?: 'warning' | 'primary' | 'success' | 'danger' | 'secondary';
  compacto?: boolean;
  rodape?: ReactNode;
}

export default function Indicador({ titulo, valor, cor = 'primary', compacto = false, rodape }: IndicadorProps) {
  return (
    <div className="card h-100">
      <div className="card-body">
        <div className="small texto-suave">{titulo}</div>
        <div className={`indicador ${compacto ? 'indicador-compacto' : ''} text-${cor}`}>{valor}</div>
        {rodape && <div className="small mt-1">{rodape}</div>}
      </div>
    </div>
  );
}
