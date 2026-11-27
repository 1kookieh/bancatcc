import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import LayoutPrincipal from './layouts/LayoutPrincipal';
import Login from './pages/Login';
import { ROTA_INICIAL } from './utils/menus';

function Inicio() {
  const { sessao } = useAuth();
  return <Navigate to={sessao ? ROTA_INICIAL[sessao.usuario.perfil] : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<LayoutPrincipal />}>
        <Route path="/" element={<Inicio />} />
      </Route>
      <Route path="*" element={<Inicio />} />
    </Routes>
  );
}
