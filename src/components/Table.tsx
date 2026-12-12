import type { ReactNode } from 'react';

export interface Coluna<T> {
  titulo: string;
  render: (linha: T) => ReactNode;
  className?: string;
}

interface TableProps<T extends { id: number }> {
  columns: Coluna<T>[];
  data: T[];
  renderActions?: (linha: T) => ReactNode;
  vazio?: string;
  variant?: string;
  classeLinha?: (linha: T) => string;
}

export default function Table<T extends { id: number }>({
  columns,
  data,
  renderActions,
  vazio = 'Nenhum registro encontrado.',
  variant,
  classeLinha,
}: TableProps<T>) {
  const variante = variant ? `table-${variant}` : '';
  return (
    <div className="table-responsive">
      <table className={`table table-hover align-middle mb-0 ${variante}`.trim()}>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={`${i}-${c.titulo}`} scope="col" className={c.className}>
                {c.titulo}
              </th>
            ))}
            {renderActions && <th scope="col" className="text-end">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length + (renderActions ? 1 : 0)} className="text-center text-muted py-4">
                {vazio}
              </td>
            </tr>
          )}
          {data.map((linha) => (
            <tr key={linha.id} className={classeLinha?.(linha)}>
              {columns.map((c, i) => (
                <td key={`${i}-${c.titulo}`} className={c.className}>
                  {c.render(linha)}
                </td>
              ))}
              {renderActions && <td className="text-end text-nowrap">{renderActions(linha)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
