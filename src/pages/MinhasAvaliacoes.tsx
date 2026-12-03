import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Card from '../components/Card';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { avaliacaoService } from '../services/avaliacaoService';
import { bancaService } from '../services/bancaService';
import type { BancaDetalhada } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { formatarDataHora } from '../utils/datas';
import { rotulo, varianteDoStatus } from '../utils/status';

export default function MinhasAvaliacoes() {
  const { sessao } = useAuth();
  const professorId = sessao?.professorId ?? 0;
  const { dados, carregando, erro } = useCarregar(async () => {
    const [membros, bancas] = await Promise.all([
      membroBancaService.listarPorProfessor(professorId),
      bancaService.listarDetalhadas(),
    ]);
    const avaliacoes = await avaliacaoService.listarPorMembros(membros.map((m) => m.id));
    return membros
      .map((membro) => ({
        id: membro.id,
        membro,
        banca: bancas.find((b) => b.id === membro.bancaId) as BancaDetalhada,
        avaliacao: avaliacoes.find((a) => a.membroBancaId === membro.id),
      }))
      .filter((l) => l.banca);
  }, [professorId]);
  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;
  if (!professorId) return <Alert variant="info">Seu usuário não está vinculado a um cadastro de professor.</Alert>;

  return (
    <>
      <h1 className="h4 mb-3">Minhas avaliações</h1>
      <Card>
        <Table
          data={dados}
          vazio="Você não participa de nenhuma banca."
          columns={[
            { titulo: 'Banca', render: (l) => `#${l.banca.id}` },
            { titulo: 'TCC', render: (l) => l.banca.tcc.titulo },
            { titulo: 'Data', render: (l) => formatarDataHora(l.banca.dataHoraInicio) },
            { titulo: 'Papel', render: (l) => rotulo(l.membro.papel) },
            { titulo: 'Situação', render: (l) => <Badge variant={varianteDoStatus(l.banca.status)}>{rotulo(l.banca.status)}</Badge> },
            { titulo: 'Nota', render: (l) => (l.avaliacao ? l.avaliacao.nota.toFixed(1) : '-') },
          ]}
          renderActions={(l) => {
            const podeAvaliar = l.banca.status === 'CONFIRMADA' && l.membro.papel !== 'SUPLENTE';
            return (
              <div className="d-flex gap-1 justify-content-end">
                {(podeAvaliar || l.avaliacao) && (
                  <Link to={`/professor/avaliacoes/${l.membro.id}`} className="btn btn-sm btn-primary">
                    {l.avaliacao ? 'Ver avaliação' : 'Avaliar'}
                  </Link>
                )}
              </div>
            );
          }}
        />
      </Card>
    </>
  );
}
