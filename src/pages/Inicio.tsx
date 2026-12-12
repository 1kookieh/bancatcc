import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Card from '../components/Card';
import Indicador from '../components/Indicador';
import ListaNotificacoes from '../components/ListaNotificacoes';
import Passos from '../components/Passos';
import Spinner from '../components/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { idsEmConflitoDeSala } from '../models/Banca';
import type { StatusTcc } from '../models/Tcc';
import { arquivoService } from '../services/arquivoService';
import { bancaService } from '../services/bancaService';
import { notificacaoService } from '../services/notificacaoService';
import { periodoService } from '../services/periodoService';
import { tccService } from '../services/tccService';
import { formatarData } from '../utils/datas';
import { rotulo, varianteDoStatus } from '../utils/status';

const ETAPAS = ['TCC cadastrado', 'PDF pré-banca aprovado', 'Solicitar banca', 'Defesa', 'Versão final'];

const ETAPAS_CONCLUIDAS: Record<StatusTcc, number> = {
  EM_ANDAMENTO: 1,
  APTO_BANCA: 2,
  AGENDADO: 3,
  APROVADO: 4,
  APROVADO_COM_RESSALVAS: 4,
  REPROVADO: 4,
  CONCLUIDO: 5,
};

function PainelAluno({ alunoId, usuarioId, nome }: { alunoId: number; usuarioId: number; nome: string }) {
  const { dados, carregando, erro } = useCarregar(async () => {
    const [tcc] = await tccService.listarPorAluno(alunoId);
    const [arquivos, periodo, notificacoes] = await Promise.all([
      tcc ? arquivoService.listarPorTcc(tcc.id) : [],
      tcc ? periodoService.buscarPorId(tcc.periodoId) : undefined,
      notificacaoService.listarPorUsuario(usuarioId),
    ]);
    return { tcc, arquivos, periodo, notificacoes: notificacoes.slice(0, 3) };
  }, [alunoId, usuarioId]);

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;
  const { tcc, arquivos, periodo, notificacoes } = dados;
  const concluidas = tcc ? ETAPAS_CONCLUIDAS[tcc.status] : 0;
  const ultimoPdf = arquivos[0];

  return (
    <>
      <h1 className="h4 mb-1">Olá, {nome.split(' ')[0]}</h1>
      <p className="texto-suave">Acompanhe o andamento do seu TCC.</p>
      <div className="mb-3">
        <Card>
          {tcc ? (
            <>
              <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                <div>
                  <div className="small texto-suave">Meu TCC</div>
                  <div className="fw-bold">{tcc.titulo}</div>
                </div>
                <Badge variant={varianteDoStatus(tcc.status)}>{rotulo(tcc.status).toUpperCase()}</Badge>
              </div>
              <Passos rotulos={ETAPAS} concluidos={concluidas} />
            </>
          ) : (
            <p className="mb-0">
              Você ainda não cadastrou o TCC. <Link to="/aluno/tcc">Cadastrar TCC</Link>
            </p>
          )}
        </Card>
      </div>
      {periodo && (
        <div className="row g-3 mb-3">
          <div className="col-md-4">
            <Indicador
              compacto
              titulo="Prazo pré-banca"
              valor={formatarData(periodo.prazoEnvioPreBanca)}
              rodape={ultimoPdf ? <span className="text-success">PDF enviado (v{ultimoPdf.versao})</span> : <Link to="/aluno/pdf">Enviar PDF</Link>}
            />
          </div>
          <div className="col-md-4">
            <Indicador
              compacto
              titulo="Janela de agendamento"
              valor={`${formatarData(periodo.inicioAgendamento)} – ${formatarData(periodo.fimAgendamento)}`}
              rodape={
                tcc?.status === 'APTO_BANCA' ? (
                  <Link to="/aluno/banca" className="btn btn-sm btn-primary">
                    Solicitar banca
                  </Link>
                ) : undefined
              }
            />
          </div>
          <div className="col-md-4">
            <Indicador compacto titulo="Prazo versão final" valor={formatarData(periodo.prazoEnvioVersaoFinal)} rodape={<span className="texto-suave">Após a defesa</span>} />
          </div>
        </div>
      )}
      <Card title="Notificações recentes" acao={<Link to="/notificacoes" className="small">Ver todas</Link>}>
        <ListaNotificacoes itens={notificacoes} />
      </Card>
    </>
  );
}

function PainelGestao({ perfil, professorId, usuarioId, nome }: { perfil: 'PROFESSOR' | 'COORDENADOR'; professorId: number; usuarioId: number; nome: string }) {
  const { dados, carregando, erro } = useCarregar(async () => {
    const [bancas, notificacoes] = await Promise.all([bancaService.listarDetalhadas(), notificacaoService.listarPorUsuario(usuarioId)]);
    const minhas = perfil === 'COORDENADOR' ? bancas : bancas.filter((b) => b.tcc.orientadorId === professorId || b.membrosBanca.some((m) => m.professorId === professorId));
    const orientandos = professorId ? await tccService.listarPorOrientador(professorId) : [];
    const pendentes = (await arquivoService.listar({ status: 'PENDENTE' })).filter((a) => orientandos.some((t) => t.id === a.tccId));
    return { bancas, minhas, pendentes, notificacoes: notificacoes.slice(0, 3) };
  }, [perfil, professorId, usuarioId]);

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;
  const { bancas, minhas, pendentes, notificacoes } = dados;
  const conflitos = idsEmConflitoDeSala(bancas).size;
  const contar = (status: string) => minhas.filter((b) => b.status === status).length;
  const convites = minhas.flatMap((b) => b.membrosBanca.filter((m) => m.professorId === professorId && m.statusConvite === 'PENDENTE' && b.status !== 'CANCELADA'));
  const aAvaliar = minhas.filter((b) => b.status === 'CONFIRMADA' && b.membrosBanca.some((m) => m.professorId === professorId && m.papel !== 'SUPLENTE')).length;

  return (
    <>
      <h1 className="h4 mb-1">Olá, {nome.split(' ').slice(0, 2).join(' ')}</h1>
      <p className="texto-suave">Resumo das bancas e das próximas ações.</p>
      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3"><Indicador titulo="Solicitadas" valor={contar('SOLICITADA')} cor="warning" /></div>
        <div className="col-6 col-lg-3"><Indicador titulo="Confirmadas" valor={contar('CONFIRMADA')} /></div>
        <div className="col-6 col-lg-3"><Indicador titulo="Realizadas" valor={contar('REALIZADA')} cor="success" /></div>
        {perfil === 'COORDENADOR' && <div className="col-6 col-lg-3"><Indicador titulo="Conflitos" valor={conflitos} cor="danger" /></div>}
      </div>
      <div className="row g-3">
        <div className="col-lg-6">
          <Card title="Próximas ações">
            <ul className="mb-0 ps-3">
              {perfil === 'COORDENADOR' && (
                <li><Link to="/bancas">{contar('SOLICITADA') + contar('REAGENDADA')} banca(s) aguardando confirmação</Link></li>
              )}
              {perfil === 'PROFESSOR' && <li><Link to="/professor/orientacoes">{pendentes.length} PDF(s) aguardando sua análise</Link></li>}
              {perfil === 'PROFESSOR' && <li><Link to="/bancas">{convites.length} convite(s) de banca para responder</Link></li>}
              {professorId > 0 && <li><Link to="/professor/avaliacoes">{aAvaliar} avaliação(ões) disponível(is) para registrar</Link></li>}
            </ul>
          </Card>
        </div>
        <div className="col-lg-6">
          <Card title="Notificações recentes" acao={<Link to="/notificacoes" className="small">Ver todas</Link>}>
            <ListaNotificacoes itens={notificacoes} />
          </Card>
        </div>
      </div>
    </>
  );
}

export default function Inicio() {
  const { sessao } = useAuth();
  if (!sessao) return null;
  const { usuario } = sessao;
  if (usuario.perfil === 'ALUNO') return <PainelAluno alunoId={sessao.alunoId ?? 0} usuarioId={usuario.id} nome={usuario.nome} />;
  return <PainelGestao perfil={usuario.perfil} professorId={sessao.professorId ?? 0} usuarioId={usuario.id} nome={usuario.nome} />;
}
