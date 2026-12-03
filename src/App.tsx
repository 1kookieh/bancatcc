import { Navigate, Route, Routes } from 'react-router-dom';
import RotaProtegida from './components/RotaProtegida';
import { useAuth } from './hooks/useAuth';
import LayoutPrincipal from './layouts/LayoutPrincipal';
import AgendaBancas from './pages/AgendaBancas';
import AprovacaoPdf from './pages/AprovacaoPdf';
import CadastroTcc from './pages/CadastroTcc';
import EnvioPdf from './pages/EnvioPdf';
import Login from './pages/Login';
import Periodos from './pages/Periodos';
import Professores from './pages/Professores';
import Salas from './pages/Salas';
import SolicitarBanca from './pages/SolicitarBanca';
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
        <Route element={<RotaProtegida perfis={['ALUNO']} />}>
          <Route path="/aluno/tcc" element={<CadastroTcc />} />
          <Route path="/aluno/pdf" element={<EnvioPdf />} />
          <Route path="/aluno/banca" element={<SolicitarBanca />} />
        </Route>
        <Route element={<RotaProtegida perfis={['PROFESSOR']} />}>
          <Route path="/professor/orientacoes" element={<AprovacaoPdf />} />
        </Route>
        <Route element={<RotaProtegida perfis={['COORDENADOR']} />}>
          <Route path="/salas" element={<Salas />} />
          <Route path="/periodos" element={<Periodos />} />
          <Route path="/professores" element={<Professores />} />
        </Route>
        <Route element={<RotaProtegida />}>
          <Route path="/bancas" element={<AgendaBancas />} />
        </Route>
      </Route>
      <Route path="*" element={<Inicio />} />
    </Routes>
  );
}
