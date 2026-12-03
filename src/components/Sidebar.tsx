import { NavLink } from 'react-router-dom';

export interface ItemMenu {
  to: string;
  label: string;
}

interface SidebarProps {
  itens: ItemMenu[];
  aberto: boolean;
  onNavegar: () => void;
}

export default function Sidebar({ itens, aberto, onNavegar }: SidebarProps) {
  return (
    <aside className={`sidebar bg-white border-end p-3 ${aberto ? '' : 'd-none'} d-md-block`}>
      <ul className="nav nav-pills flex-column gap-1">
        {itens.map((item) => (
          <li className="nav-item" key={item.to + item.label}>
            <NavLink
              to={item.to}
              end
              onClick={onNavegar}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : 'text-dark'}`}
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </aside>
  );
}
