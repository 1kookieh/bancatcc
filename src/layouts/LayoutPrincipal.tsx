import { useState } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../hooks/useAuth';
import { ROTULO_PERFIL } from '../models/Usuario';
import { MENUS } from '../utils/menus';

export default function LayoutPrincipal() {
  const { sessao, sair } = useAuth();
  const navegar = useNavigate();
  const [menuAberto, setMenuAberto] = useState(false);

  if (!sessao) return <Navigate to="/login" replace />;
  const { usuario } = sessao;

  return (
    <>
      <Navbar
        nome={usuario.nome}
        perfil={ROTULO_PERFIL[usuario.perfil]}
        onAlternarMenu={() => setMenuAberto(!menuAberto)}
        onSair={() => {
          sair();
          navegar('/login');
        }}
      />
      <div className="d-flex flex-column flex-md-row layout">
        <Sidebar itens={MENUS[usuario.perfil]} aberto={menuAberto} onNavegar={() => setMenuAberto(false)} />
        <main className="container-fluid p-3 p-md-4">
          <Outlet />
        </main>
      </div>
    </>
  );
}
