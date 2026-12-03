import Button from './Button';

interface NavbarProps {
  nome: string;
  perfil: string;
  onSair: () => void;
  onAlternarMenu: () => void;
}

export default function Navbar({ nome, perfil, onSair, onAlternarMenu }: NavbarProps) {
  return (
    <nav className="navbar navbar-dark bg-primary px-3">
      <div className="d-flex align-items-center gap-2">
        <button type="button" className="navbar-toggler d-md-none" onClick={onAlternarMenu}>
          <span className="navbar-toggler-icon" />
        </button>
        <span className="navbar-brand mb-0 h1">BancaTCC</span>
      </div>
      <div className="d-flex align-items-center gap-3 text-white">
        <span className="d-none d-sm-inline small">
          {nome} ({perfil})
        </span>
        <Button variant="outline-secondary" size="sm" className="text-white border-white" onClick={onSair}>
          Sair
        </Button>
      </div>
    </nav>
  );
}
