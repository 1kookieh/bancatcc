import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import FileInput from '../components/FileInput';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import TextArea from '../components/TextArea';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { ROTULO_TIPO_ARQUIVO, formatarTamanho, validarPdf } from '../models/ArquivoTcc';
import type { TipoArquivo } from '../models/ArquivoTcc';
import { tiposEnvioPermitidos } from '../models/RegrasEnvio';
import { mensagemDeErro } from '../services/api';
import { arquivoService } from '../services/arquivoService';
import { periodoService } from '../services/periodoService';
import { tccService } from '../services/tccService';
import { formatarData, formatarDataHora, paraDataIso } from '../utils/datas';
import { rotulo, varianteDoStatus } from '../utils/status';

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
  const [campoArquivo, setCampoArquivo] = useState(0);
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

  function aoEscolherArquivo(e: ChangeEvent<HTMLInputElement>) {
    const escolhido = e.target.files?.[0] ?? null;
    setArquivo(escolhido);
    setErroArquivo(escolhido ? (validarPdf(escolhido) ?? '') : '');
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
      });
      setFeedback({ tipo: 'success', texto: 'PDF enviado. O orientador foi notificado.' });
      setArquivo(null);
      setObservacao('');
      setCampoArquivo((n) => n + 1);
      recarregar();
    } catch (err) {
      setFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <h1 className="h4 mb-1">Enviar PDF</h1>
      <p className="text-muted">{tcc.titulo}</p>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <div className="row g-3">
        <div className="col-lg-5">
          <Card title="Nova versão">
            {permitidos.length === 0 ? (
              <Alert variant="info">
                {arquivos.some((a) => a.status === 'PENDENTE')
                  ? 'Há uma versão aguardando a análise do orientador.'
                  : 'Não há envio de PDF disponível nesta etapa do TCC.'}
              </Alert>
            ) : (
              <form onSubmit={aoEnviar} noValidate>
                {prazoVencido && (
                  <Alert variant="danger">O prazo de envio terminou em {formatarData(prazo)}.</Alert>
                )}
                <Select
                  label="Tipo de arquivo"
                  name="tipo"
                  value={tipo ?? ''}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setTipoEscolhido(e.target.value)}
                  options={permitidos.map((t) => ({ value: t, label: ROTULO_TIPO_ARQUIVO[t] }))}
                  ajuda={`Prazo: ${formatarData(prazo)}`}
                />
                <FileInput
                  key={campoArquivo}
                  label="Arquivo PDF"
                  accept="application/pdf"
                  onChange={aoEscolherArquivo}
                  error={erroArquivo}
                  ajuda="Somente PDF, com até 20 MB."
                />
                <TextArea
                  label="Observação (opcional)"
                  name="observacao"
                  value={observacao}
                  onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setObservacao(e.target.value)}
                  rows={3}
                />
                <Button type="submit" disabled={enviando || prazoVencido || !!erroArquivo}>
                  {enviando ? 'Enviando...' : 'Enviar PDF'}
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
                { titulo: 'Arquivo', render: (a) => `${a.nomeOriginal} (${formatarTamanho(a.tamanhoBytes)})` },
                { titulo: 'Enviado em', render: (a) => formatarDataHora(a.enviadoEm) },
                {
                  titulo: 'Status',
                  render: (a) => <Badge variant={varianteDoStatus(a.status)}>{rotulo(a.status)}</Badge>,
                },
                { titulo: 'Parecer do orientador', render: (a) => a.observacao && a.status !== 'PENDENTE' ? a.observacao : '-' },
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
