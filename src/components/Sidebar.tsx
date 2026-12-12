import { NavLink } from 'react-router-dom';

export interface ItemMenu {
  to: string;
  label: string;
  icone: string;
}

interface SidebarProps {
  itens: ItemMenu[];
  aberto: boolean;
  onNavegar: () => void;
}

export default function Sidebar({ itens, aberto, onNavegar }: SidebarProps) {
  return (
    <aside className={`sidebar ${aberto ? '' : 'd-none'} d-md-flex`}>
      <div className="marca">
        <i className="bi bi-mortarboard-fill" />
        BancaTCC
      </div>
      <ul className="nav flex-column gap-1">
        {itens.map((item) => (
          <li className="nav-item" key={item.to + item.label}>
            <NavLink to={item.to} end onClick={onNavegar} className="nav-link">
              <i className={`bi ${item.icone}`} />
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="versao">v1.0</div>
    </aside>
  );
}
