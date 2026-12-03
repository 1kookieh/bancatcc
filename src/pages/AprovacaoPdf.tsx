import { useState } from 'react';
import type { ChangeEvent } from 'react';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import TextArea from '../components/TextArea';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { ROTULO_TIPO_ARQUIVO, formatarTamanho } from '../models/ArquivoTcc';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { Tcc } from '../models/Tcc';
import { mensagemDeErro } from '../services/api';
import { alunoService } from '../services/alunoService';
import { arquivoService } from '../services/arquivoService';
import { tccService } from '../services/tccService';
import { formatarDataHora } from '../utils/datas';
import { rotulo, varianteDoStatus } from '../utils/status';

interface Decisao {
  tcc: Tcc;
  arquivo: ArquivoTcc;
  aprovar: boolean;
}

export default function AprovacaoPdf() {
  const { sessao } = useAuth();
  const professorId = sessao?.professorId ?? 0;
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const tccs = await tccService.listarPorOrientador(professorId);
    const [alunos, arquivos] = await Promise.all([
      alunoService.listarDetalhados(),
      Promise.all(tccs.map((t) => arquivoService.listarPorTcc(t.id))),
    ]);
    return tccs.map((tcc, i) => ({ tcc, aluno: alunos.find((a) => a.id === tcc.alunoId), arquivos: arquivos[i] }));
  }, [professorId]);
  const [decisao, setDecisao] = useState<Decisao | null>(null);
  const [observacao, setObservacao] = useState('');
  const [erroObs, setErroObs] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function confirmar() {
    if (!decisao) return;
    if (!decisao.aprovar && observacao.trim().length < 5) {
      setErroObs('Explique o motivo da rejeição (mínimo de 5 caracteres).');
      return;
    }
    setSalvando(true);
    try {
      await arquivoService.decidir(decisao.arquivo, decisao.tcc, decisao.aprovar, observacao.trim());
      setFeedback({ tipo: 'success', texto: decisao.aprovar ? 'Versão aprovada.' : 'Versão rejeitada.' });
      setDecisao(null);
      recarregar();
    } catch (err) {
      setFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
    } finally {
      setSalvando(false);
    }
  }

  function abrirDecisao(tcc: Tcc, arquivo: ArquivoTcc, aprovar: boolean) {
    setObservacao('');
    setErroObs('');
    setDecisao({ tcc, arquivo, aprovar });
  }

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;

  return (
    <>
      <h1 className="h4 mb-3">Orientações e PDFs</h1>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      {dados.length === 0 && <Alert variant="info">Você ainda não orienta nenhum TCC.</Alert>}
      {dados.map(({ tcc, aluno, arquivos }) => (
        <div className="mb-4" key={tcc.id}>
          <Card
            title={`${aluno?.usuario.nome ?? 'Aluno'}: ${tcc.titulo}`}
            acao={<Badge variant={varianteDoStatus(tcc.status)}>{rotulo(tcc.status)}</Badge>}
          >
            <Table
              data={arquivos}
              vazio="Nenhum PDF enviado."
              columns={[
                { titulo: 'Versão', render: (a) => `v${a.versao}` },
                { titulo: 'Tipo', render: (a) => ROTULO_TIPO_ARQUIVO[a.tipo] },
                { titulo: 'Arquivo', render: (a) => `${a.nomeOriginal} (${formatarTamanho(a.tamanhoBytes)})` },
                { titulo: 'Enviado em', render: (a) => formatarDataHora(a.enviadoEm) },
                { titulo: 'Status', render: (a) => <Badge variant={varianteDoStatus(a.status)}>{rotulo(a.status)}</Badge> },
                { titulo: 'Observação', render: (a) => a.observacao ?? '-' },
              ]}
              renderActions={(a) => (
                <div className="d-flex gap-1 justify-content-end">
                  {a.status === 'PENDENTE' && (
                    <>
                      <Button size="sm" variant="success" onClick={() => abrirDecisao(tcc, a, true)}>
                        Aprovar
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => abrirDecisao(tcc, a, false)}>
                        Rejeitar
                      </Button>
                    </>
                  )}
                </div>
              )}
            />
          </Card>
        </div>
      ))}
      <Modal
        show={decisao !== null}
        title={decisao ? `${decisao.aprovar ? 'Aprovar' : 'Rejeitar'} versão v${decisao.arquivo.versao}` : ''}
        onClose={() => setDecisao(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDecisao(null)}>
              Cancelar
            </Button>
            <Button variant={decisao?.aprovar ? 'success' : 'danger'} onClick={confirmar} disabled={salvando}>
              {salvando ? 'Salvando...' : 'Confirmar'}
            </Button>
          </>
        }
      >
        {decisao?.aprovar && decisao.arquivo.tipo === 'PRE_BANCA' && (
          <Alert variant="info">Ao aprovar a pré-banca, o TCC fica apto para a solicitação da banca.</Alert>
        )}
        <TextArea
          label={decisao?.aprovar ? 'Observação (opcional)' : 'Motivo da rejeição'}
          name="observacao"
          value={observacao}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setObservacao(e.target.value)}
          error={erroObs}
          rows={4}
        />
      </Modal>
    </>
  );
}
