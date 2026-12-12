import { useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topo from '../components/Topo';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { ROTULO_PERFIL } from '../models/Usuario';
import { notificacaoService } from '../services/notificacaoService';
import { periodoService } from '../services/periodoService';
import { paraDataIso } from '../utils/datas';
import { MENUS } from '../utils/menus';

export default function LayoutPrincipal() {
  const { sessao, sair } = useAuth();
  const navegar = useNavigate();
  const { pathname } = useLocation();
  const [menuAberto, setMenuAberto] = useState(false);
  const usuarioId = sessao?.usuario.id ?? 0;
  const { dados } = useCarregar(async () => {
    const [periodos, naoLidas] = await Promise.all([
      periodoService.listar(),
      usuarioId ? notificacaoService.contarNaoLidas(usuarioId) : 0,
    ]);
    const hoje = paraDataIso(new Date());
    const atual = periodos.find((p) => p.inicioAgendamento <= hoje && hoje <= p.fimAgendamento) ?? periodos[periodos.length - 1];
    return { periodo: atual?.descricao, naoLidas };
  }, [usuarioId, pathname]);

  if (!sessao) return <Navigate to="/login" replace />;
  const { usuario } = sessao;

  return (
    <div className="app">
      <Sidebar itens={MENUS[usuario.perfil]} aberto={menuAberto} onNavegar={() => setMenuAberto(false)} />
      <div className="conteudo">
        <Topo
          nome={usuario.nome}
          perfil={ROTULO_PERFIL[usuario.perfil]}
          periodo={dados?.periodo}
          naoLidas={dados?.naoLidas ?? 0}
          onAlternarMenu={() => setMenuAberto(!menuAberto)}
          onSair={() => {
            sair();
            navegar('/login');
          }}
        />
        <main className="pagina">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
