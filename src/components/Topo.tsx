import { Link } from 'react-router-dom';
import Button from './Button';

interface TopoProps {
  nome: string;
  perfil: string;
  periodo?: string;
  naoLidas: number;
  onSair: () => void;
  onAlternarMenu: () => void;
}

export default function Topo({ nome, perfil, periodo, naoLidas, onSair, onAlternarMenu }: TopoProps) {
  return (
    <header className="topo">
      <div className="d-flex align-items-center gap-2 small texto-suave">
        <button type="button" className="btn btn-sm btn-outline-secondary d-md-none" aria-label="Menu" onClick={onAlternarMenu}>
          <i className="bi bi-list" />
        </button>
        <span>Período letivo</span>
        {periodo && <span className="badge text-bg-light border text-dark">{periodo}</span>}
      </div>
      <div className="d-flex align-items-center gap-3">
        <Link to="/notificacoes" className="sino" aria-label={`Notificações, ${naoLidas} não lidas`}>
          <i className="bi bi-bell" />
          {naoLidas > 0 && <span className="contador badge rounded-pill text-bg-danger">{naoLidas}</span>}
        </Link>
        <div className="text-end lh-sm d-none d-sm-block">
          <div className="small fw-semibold">{nome}</div>
          <div className="small texto-suave">{perfil}</div>
        </div>
        <span className="avatar" aria-hidden="true">{nome.charAt(0).toUpperCase()}</span>
        <Button variant="outline-secondary" size="sm" onClick={onSair}>
          Sair
        </Button>
      </div>
    </header>
  );
}
