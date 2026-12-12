import { Navigate, Route, Routes } from 'react-router-dom';
import RotaProtegida from './components/RotaProtegida';
import { useAuth } from './hooks/useAuth';
import LayoutPrincipal from './layouts/LayoutPrincipal';
import AgendaBancas from './pages/AgendaBancas';
import Alunos from './pages/Alunos';
import AprovacaoPdf from './pages/AprovacaoPdf';
import AvaliacaoBanca from './pages/AvaliacaoBanca';
import Cadastro from './pages/Cadastro';
import CadastroTcc from './pages/CadastroTcc';
import Cursos from './pages/Cursos';
import EnvioPdf from './pages/EnvioPdf';
import Disponibilidade from './pages/Disponibilidade';
import Inicio from './pages/Inicio';
import Notificacoes from './pages/Notificacoes';
import Login from './pages/Login';
import MinhasAvaliacoes from './pages/MinhasAvaliacoes';
import Periodos from './pages/Periodos';
import Professores from './pages/Professores';
import Salas from './pages/Salas';
import SolicitarBanca from './pages/SolicitarBanca';
import Turmas from './pages/Turmas';
import { ROTA_INICIAL } from './utils/menus';

function Redireciona() {
  const { sessao } = useAuth();
  return <Navigate to={sessao ? ROTA_INICIAL[sessao.usuario.perfil] : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route element={<LayoutPrincipal />}>
        <Route path="/" element={<Inicio />} />
        <Route element={<RotaProtegida />}>
          <Route path="/notificacoes" element={<Notificacoes />} />
        </Route>
        <Route element={<RotaProtegida perfis={['ALUNO']} />}>
          <Route path="/aluno/tcc" element={<CadastroTcc />} />
          <Route path="/aluno/pdf" element={<EnvioPdf />} />
          <Route path="/aluno/banca" element={<SolicitarBanca />} />
        </Route>
        <Route element={<RotaProtegida perfis={['PROFESSOR']} />}>
          <Route path="/professor/orientacoes" element={<AprovacaoPdf />} />
          <Route path="/professor/disponibilidade" element={<Disponibilidade />} />
        </Route>
        <Route element={<RotaProtegida perfis={['PROFESSOR', 'COORDENADOR']} />}>
          <Route path="/professor/avaliacoes" element={<MinhasAvaliacoes />} />
          <Route path="/professor/avaliacoes/:membroId" element={<AvaliacaoBanca />} />
        </Route>
        <Route element={<RotaProtegida perfis={['COORDENADOR']} />}>
          <Route path="/cursos" element={<Cursos />} />
          <Route path="/turmas" element={<Turmas />} />
          <Route path="/alunos" element={<Alunos />} />
          <Route path="/salas" element={<Salas />} />
          <Route path="/periodos" element={<Periodos />} />
          <Route path="/professores" element={<Professores />} />
        </Route>
        <Route element={<RotaProtegida />}>
          <Route path="/bancas" element={<AgendaBancas />} />
        </Route>
      </Route>
      <Route path="*" element={<Redireciona />} />
    </Routes>
  );
}
