import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { PerfilUsuario } from '../models/Usuario';
import { ROTA_INICIAL } from '../utils/menus';

interface RotaProtegidaProps {
  perfis?: PerfilUsuario[];
}

export default function RotaProtegida({ perfis }: RotaProtegidaProps) {
  const { sessao } = useAuth();
  if (!sessao) return <Navigate to="/login" replace />;
  if (perfis && !perfis.includes(sessao.usuario.perfil)) {
    return <Navigate to={ROTA_INICIAL[sessao.usuario.perfil]} replace />;
  }
  return <Outlet />;
}
