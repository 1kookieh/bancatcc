import { ICONE_NOTIFICACAO } from '../models/Notificacao';
import type { Notificacao } from '../models/Notificacao';
import { formatarDataHora } from '../utils/datas';

interface ListaNotificacoesProps {
  itens: Notificacao[];
  vazio?: string;
  aoMarcarLida?: (n: Notificacao) => void;
}

export default function ListaNotificacoes({ itens, vazio = 'Nenhuma notificação.', aoMarcarLida }: ListaNotificacoesProps) {
  if (itens.length === 0) return <p className="texto-suave mb-0">{vazio}</p>;
  return (
    <ul className="list-group list-group-flush">
      {itens.map((n) => (
        <li className="list-group-item d-flex align-items-start gap-3 px-0" key={n.id}>
          <i className={`bi ${ICONE_NOTIFICACAO[n.tipo]} ${n.lida ? 'texto-suave' : 'text-primary'}`} />
          <div className="flex-grow-1">
            <div className={n.lida ? 'texto-suave' : 'fw-semibold'}>{n.mensagem}</div>
            <div className="small texto-suave">{formatarDataHora(n.enviadaEm)}</div>
          </div>
          {!n.lida && aoMarcarLida && (
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => aoMarcarLida(n)}>
              Marcar como lida
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
