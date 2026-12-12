import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import TextArea from '../components/TextArea';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { ROTULO_TIPO_ARQUIVO, formatarTamanho, validarPdf } from '../models/ArquivoTcc';
import type { ArquivoTcc, TipoArquivo } from '../models/ArquivoTcc';
import { tiposEnvioPermitidos } from '../models/RegrasEnvio';
import { mensagemDeErro } from '../services/api';
import { armazenamento } from '../services/armazenamento';
import { arquivoService } from '../services/arquivoService';
import { periodoService } from '../services/periodoService';
import { tccService } from '../services/tccService';
import { formatarData, formatarDataHora, paraDataIso } from '../utils/datas';
import { varianteDoStatus } from '../utils/status';

const DESCRICAO_TIPO: Record<TipoArquivo, string> = {
  PRE_BANCA: 'PRE_BANCA — versão para a banca',
  VERSAO_CORRIGIDA: 'VERSAO_CORRIGIDA — correções pedidas pela banca',
  VERSAO_FINAL: 'VERSAO_FINAL — versão para publicação',
};

function resumirHash(hash: string): string {
  return `${hash.slice(0, 4)}…${hash.slice(-4)}`;
}

export default function EnvioPdf() {
  const { sessao } = useAuth();
  const alunoId = sessao?.alunoId ?? 0;
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const [tcc] = await tccService.listarPorAluno(alunoId);
    if (!tcc) return null;
    const [arquivos, periodo] = await Promise.all([
      arquivoService.listarPorTcc(tcc.id),
      periodoService.buscarPorId(tcc.periodoId),
    ]);
    return { tcc, arquivos, periodo };
  }, [alunoId]);
  const [tipoEscolhido, setTipoEscolhido] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [erroArquivo, setErroArquivo] = useState('');
  const [observacao, setObservacao] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [arrastando, setArrastando] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const [hoje] = useState(() => paraDataIso(new Date()));

  if (carregando) return <Spinner />;
  if (erro) return <Alert variant="danger">{erro}</Alert>;
  if (!dados) {
    return (
      <Alert variant="warning">
        Cadastre o TCC antes de enviar o PDF. <Link to="/aluno/tcc">Cadastrar TCC</Link>
      </Alert>
    );
  }

  const { tcc, arquivos, periodo } = dados;
  const permitidos = tiposEnvioPermitidos(tcc.status, arquivos);
  const tipo = (permitidos.find((t) => t === tipoEscolhido) ?? permitidos[0]) as TipoArquivo | undefined;
  const prazo = tipo === 'PRE_BANCA' ? periodo.prazoEnvioPreBanca : periodo.prazoEnvioVersaoFinal;
  const prazoVencido = tipo !== undefined && hoje > prazo;
  const avaliado = arquivos.find((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR');

  function escolher(escolhido: File | null) {
    setArquivo(escolhido);
    setProgresso(0);
    setErroArquivo(escolhido ? (validarPdf(escolhido) ?? '') : '');
  }

  function aoSoltar(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setArrastando(false);
    escolher(e.dataTransfer.files?.[0] ?? null);
  }

  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const problema = validarPdf(arquivo);
    if (problema || !arquivo || !tipo) {
      setErroArquivo(problema ?? 'Selecione o tipo e o arquivo.');
      return;
    }
    setEnviando(true);
    try {
      await arquivoService.enviar({
        tcc,
        usuarioId: sessao?.usuario.id ?? 0,
        arquivo,
        tipo,
        observacao: observacao.trim() || undefined,
        aoProgredir: setProgresso,
      });
      setFeedback({ tipo: 'success', texto: 'PDF enviado. O orientador foi notificado.' });
      setArquivo(null);
      setObservacao('');
      recarregar();
    } catch (err) {
      setFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
    } finally {
      setEnviando(false);
    }
  }

  async function baixar(a: ArquivoTcc) {
    try {
      await armazenamento.baixar(a.caminhoStorage, a.nomeOriginal);
    } catch (err) {
      setFeedback({ tipo: 'warning', texto: mensagemDeErro(err) });
    }
  }

  return (
    <>
      <h1 className="h4 mb-1">Envio do arquivo do TCC</h1>
      <p className="texto-suave">{tcc.titulo}</p>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <div className="row g-3">
        <div className="col-lg-5">
          <Card>
            {permitidos.length === 0 ? (
              <Alert variant="info">
                {arquivos.some((a) => a.status === 'PENDENTE')
                  ? 'Há uma versão aguardando a análise do orientador.'
                  : 'Não há envio de PDF disponível nesta etapa do TCC.'}
              </Alert>
            ) : (
              <form onSubmit={aoEnviar} noValidate>
                {prazoVencido && <Alert variant="danger">O prazo de envio terminou em {formatarData(prazo)}.</Alert>}
                <Select
                  label="Tipo de envio"
                  name="tipo"
                  value={tipo ?? ''}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setTipoEscolhido(e.target.value)}
                  options={permitidos.map((t) => ({ value: t, label: DESCRICAO_TIPO[t] }))}
                  ajuda={`Prazo: ${formatarData(prazo)}`}
                />
                <div
                  className={`dropzone mb-3 ${arrastando ? 'sobre' : ''} ${erroArquivo ? 'erro' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => campo.current?.click()}
                  onKeyDown={(e) => e.key === 'Enter' && campo.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setArrastando(true);
                  }}
                  onDragLeave={() => setArrastando(false)}
                  onDrop={aoSoltar}
                >
                  <i className="bi bi-cloud-arrow-up fs-2 text-primary" />
                  <div className="fw-semibold">Arraste o PDF aqui</div>
                  <div className="small texto-suave">ou clique para selecionar · somente .pdf · máx. 20 MB</div>
                  <input
                    ref={campo}
                    type="file"
                    accept="application/pdf"
                    hidden
                    onChange={(e: ChangeEvent<HTMLInputElement>) => escolher(e.target.files?.[0] ?? null)}
                  />
                </div>
                {erroArquivo && <div className="text-danger small mb-3">{erroArquivo}</div>}
                {arquivo && !erroArquivo && (
                  <div className="border rounded p-2 mb-3 d-flex align-items-center gap-2">
                    <i className="bi bi-file-earmark-pdf-fill text-danger fs-4" />
                    <div className="flex-grow-1">
                      <div className="small fw-semibold">{arquivo.name}</div>
                      <div className="progress" style={{ height: 6 }}>
                        <div className="progress-bar" style={{ width: `${progresso}%` }} />
                      </div>
                    </div>
                    <span className="small texto-suave">{enviando || progresso > 0 ? `${progresso}%` : formatarTamanho(arquivo.size)}</span>
                  </div>
                )}
                <TextArea
                  label="Observação para o orientador"
                  name="observacao"
                  value={observacao}
                  onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setObservacao(e.target.value)}
                  rows={3}
                />
                <Button type="submit" className="w-100" disabled={enviando || prazoVencido || !!erroArquivo}>
                  {enviando ? 'Enviando...' : 'Enviar arquivo'}
                </Button>
              </form>
            )}
          </Card>
        </div>
        <div className="col-lg-7">
          <Card title="Histórico de versões">
            <Table
              data={arquivos}
              vazio="Nenhuma versão enviada ainda."
              columns={[
                { titulo: 'Versão', render: (a) => `v${a.versao}` },
                { titulo: 'Tipo', render: (a) => ROTULO_TIPO_ARQUIVO[a.tipo] },
                { titulo: 'Enviado em', render: (a) => formatarDataHora(a.enviadoEm) },
                { titulo: 'Tamanho', render: (a) => formatarTamanho(a.tamanhoBytes) },
                {
                  titulo: 'Status',
                  render: (a) => (
                    <>
                      <Badge variant={varianteDoStatus(a.status)}>{a.status}</Badge>
                      {a.observacao && a.status !== 'PENDENTE' && <div className="small texto-suave mt-1">{a.observacao}</div>}
                    </>
                  ),
                },
              ]}
              renderActions={(a) => (
                <Button size="sm" variant="outline-secondary" aria-label={`Baixar versão ${a.versao}`} onClick={() => baixar(a)}>
                  <i className="bi bi-download" />
                </Button>
              )}
            />
            {avaliado && (
              <div className="bg-light rounded p-2 small mt-3">
                <i className="bi bi-shield-check me-2" />
                Hash SHA-256 da v{avaliado.versao}: {resumirHash(avaliado.hashSha256)}. Este é o arquivo que será avaliado pela banca.
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
