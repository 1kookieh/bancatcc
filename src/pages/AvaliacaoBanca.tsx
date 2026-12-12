import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Checkbox from '../components/Checkbox';
import Input from '../components/Input';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import TextArea from '../components/TextArea';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { CRITERIOS, calcularNotaFinal, somarCriterios } from '../models/Avaliacao';
import type { CriteriosAvaliacao } from '../models/Avaliacao';
import { formatarTamanho } from '../models/ArquivoTcc';
import { mensagemDeErro } from '../services/api';
import { alunoService } from '../services/alunoService';
import { armazenamento } from '../services/armazenamento';
import { arquivoService } from '../services/arquivoService';
import { avaliacaoService } from '../services/avaliacaoService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { professorService } from '../services/professorService';
import { formatarData, formatarDataHora, formatarHora } from '../utils/datas';
import { rotulo, varianteDoStatus } from '../utils/status';

type CamposCriterios = Record<keyof CriteriosAvaliacao, string>;

interface Rascunho {
  criterios: CamposCriterios;
  parecer: string;
  exigeCorrecoes: boolean;
}

const CRITERIOS_VAZIOS: CamposCriterios = { texto: '', metodologia: '', apresentacao: '', arguicao: '' };

const chaveRascunho = (membroId: string | undefined) => `bancatcc:rascunho-avaliacao:${membroId}`;

function lerRascunho(membroId: string | undefined): Rascunho {
  try {
    const texto = localStorage.getItem(chaveRascunho(membroId));
    if (texto) return JSON.parse(texto) as Rascunho;
  } catch {
    localStorage.removeItem(chaveRascunho(membroId));
  }
  return { criterios: CRITERIOS_VAZIOS, parecer: '', exigeCorrecoes: false };
}

const numero = (texto: string) => Number(texto.replace(',', '.'));

export default function AvaliacaoBanca() {
  const { membroId } = useParams();
  const { sessao } = useAuth();
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const membro = await membroBancaService.buscarPorId(Number(membroId));
    const [banca, professores, alunos] = await Promise.all([
      bancaService.buscarDetalhada(membro.bancaId),
      professorService.listarDetalhados(),
      alunoService.listarDetalhados(),
    ]);
    const [avaliacoes, arquivo] = await Promise.all([
      avaliacaoService.listarPorMembros(banca.membrosBanca.map((m) => m.id)),
      arquivoService.buscarPorId(banca.arquivoAvaliadoId),
    ]);
    return { membro, banca, professores, avaliacoes, arquivo, aluno: alunos.find((a) => a.id === banca.tcc.alunoId) };
  }, [membroId]);
  const [inicial] = useState(() => lerRascunho(membroId));
  const [criterios, setCriterios] = useState<CamposCriterios>(inicial.criterios);
  const [parecer, setParecer] = useState(inicial.parecer);
  const [exigeCorrecoes, setExigeCorrecoes] = useState(inicial.exigeCorrecoes);
  const [erros, setErros] = useState<Partial<Record<keyof CriteriosAvaliacao | 'parecer', string>>>({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [salvando, setSalvando] = useState(false);

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;
  const { membro, banca, professores, avaliacoes, arquivo, aluno } = dados;
  if (membro.professorId !== sessao?.professorId) {
    return <Alert variant="danger">Você não tem permissão para acessar esta avaliação.</Alert>;
  }
  const minha = avaliacoes.find((a) => a.membroBancaId === membro.id);
  const nomeDe = (professorId: number) => professores.find((p) => p.id === professorId)?.usuario.nome ?? '-';
  const preenchidos = CRITERIOS.every((c) => criterios[c.chave].trim() !== '' && !Number.isNaN(numero(criterios[c.chave])));
  const notaAtual = preenchidos
    ? somarCriterios({
        texto: numero(criterios.texto),
        metodologia: numero(criterios.metodologia),
        apresentacao: numero(criterios.apresentacao),
        arguicao: numero(criterios.arguicao),
      })
    : 0;

  function salvarRascunho() {
    localStorage.setItem(chaveRascunho(membroId), JSON.stringify({ criterios, parecer, exigeCorrecoes }));
    setFeedback({ tipo: 'info', texto: 'Rascunho salvo neste navegador.' });
  }

  async function abrirPdf() {
    try {
      await armazenamento.abrir(arquivo.caminhoStorage);
    } catch (err) {
      setFeedback({ tipo: 'warning', texto: mensagemDeErro(err) });
    }
  }

  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: typeof erros = {};
    for (const c of CRITERIOS) {
      const valor = numero(criterios[c.chave]);
      if (criterios[c.chave].trim() === '' || Number.isNaN(valor) || valor < 0 || valor > c.maximo) {
        novos[c.chave] = `Informe um valor entre 0 e ${c.maximo}.`;
      }
    }
    if (parecer.trim().length < 10) novos.parecer = 'O parecer precisa ter pelo menos 10 caracteres.';
    setErros(novos);
    if (Object.keys(novos).length > 0) return;
    const numeros: CriteriosAvaliacao = {
      texto: numero(criterios.texto),
      metodologia: numero(criterios.metodologia),
      apresentacao: numero(criterios.apresentacao),
      arguicao: numero(criterios.arguicao),
    };
    setSalvando(true);
    try {
      await bancaService.registrarAvaliacao(membro, {
        nota: somarCriterios(numeros),
        criterios: numeros,
        parecer: parecer.trim(),
        exigeCorrecoes,
      });
      localStorage.removeItem(chaveRascunho(membroId));
      setFeedback({ tipo: 'success', texto: 'Avaliação registrada.' });
      recarregar();
    } catch (err) {
      setFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
    } finally {
      setSalvando(false);
    }
  }

  const realizada = banca.status === 'REALIZADA';
  const linhas = banca.membrosBanca.map((m) => ({ id: m.id, membro: m, avaliacao: avaliacoes.find((a) => a.membroBancaId === m.id) }));
  const parciais = linhas.flatMap((l) => (l.avaliacao ? [l.avaliacao] : []));

  return (
    <>
      <h1 className="h4 mb-1">Avaliação da banca</h1>
      <p className="texto-suave">
        {formatarData(banca.dataHoraInicio)} · {formatarHora(banca.dataHoraInicio)}
        {banca.sala ? ` · Bloco ${banca.sala.bloco} · ${banca.sala.nome}` : ` · ${rotulo(banca.modalidade)}`} · Papel: <Badge variant="secondary">{membro.papel}</Badge>
      </p>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <div className="row g-3">
        <div className="col-lg-5">
          <Card>
            <div className="small texto-suave">Aluno</div>
            <div className="fw-semibold mb-2">{aluno?.usuario.nome ?? '-'}</div>
            <div className="small texto-suave">Título</div>
            <div className="fw-semibold mb-3">{banca.tcc.titulo}</div>
            <div className="border rounded p-2 d-flex align-items-center gap-2 mb-3">
              <i className="bi bi-file-earmark-pdf-fill text-danger fs-4" />
              <div className="flex-grow-1">
                <div className="small fw-semibold">{arquivo.nomeOriginal}</div>
                <div className="small texto-suave">
                  {rotulo(arquivo.tipo)} · {formatarTamanho(arquivo.tamanhoBytes)}
                </div>
              </div>
              <Button size="sm" variant="outline-primary" onClick={abrirPdf}>
                Abrir
              </Button>
            </div>
            <div className="small texto-suave">Composição</div>
            <ul className="mb-0 small">
              {banca.membrosBanca.map((m) => (
                <li key={m.id}>
                  Prof. {nomeDe(m.professorId)} — {rotulo(m.papel).toLowerCase()}
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="col-lg-7">
          <Card title={minha ? 'Sua avaliação' : 'Critérios'}>
            {minha ? (
              <>
                <p className="mb-1">
                  Nota: <strong>{minha.nota.toFixed(1)}</strong>
                </p>
                {minha.criterios && (
                  <ul className="small">
                    {CRITERIOS.map((c) => (
                      <li key={c.chave}>
                        {c.rotulo}: {minha.criterios?.[c.chave]} de {c.maximo}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mb-1">{minha.parecer}</p>
                <p className="mb-0 small text-muted">
                  {minha.exigeCorrecoes ? 'Você exigiu correções. ' : ''}Registrada em {formatarDataHora(minha.registradaEm)}.
                </p>
              </>
            ) : membro.papel === 'SUPLENTE' ? (
              <Alert variant="info">O suplente não registra avaliação.</Alert>
            ) : banca.status !== 'CONFIRMADA' ? (
              <Alert variant="info">A banca precisa estar confirmada para receber avaliações.</Alert>
            ) : (
              <form onSubmit={aoEnviar} noValidate>
                <div className="row">
                  {CRITERIOS.map((c) => (
                    <div className="col-sm-6" key={c.chave}>
                      <Input
                        label={`${c.rotulo} (0–${c.maximo})`}
                        name={c.chave}
                        type="number"
                        min={0}
                        max={c.maximo}
                        step={0.1}
                        value={criterios[c.chave]}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setCriterios((atual) => ({ ...atual, [c.chave]: e.target.value }))}
                        error={erros[c.chave]}
                      />
                    </div>
                  ))}
                </div>
                <div className="bg-light rounded p-3 d-flex justify-content-between align-items-center mb-3">
                  <strong>Nota atribuída</strong>
                  <span className="fs-4 fw-bold text-primary">{notaAtual.toFixed(1).replace('.', ',')}</span>
                </div>
                <TextArea label="Parecer" name="parecer" value={parecer} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setParecer(e.target.value)} rows={4} error={erros.parecer} />
                <Checkbox label="Exigir correções antes da versão final" name="exigeCorrecoes" checked={exigeCorrecoes} onChange={(e) => setExigeCorrecoes(e.target.checked)} />
                <div className="d-flex gap-2">
                  <Button variant="outline-secondary" className="flex-fill" onClick={salvarRascunho}>
                    Salvar rascunho
                  </Button>
                  <Button type="submit" className="flex-fill" disabled={salvando}>
                    {salvando ? 'Salvando...' : 'Registrar avaliação'}
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      </div>
      {realizada && (
        <div className="mt-3">
          <Card title="Resultado da banca">
            <Table
              data={linhas}
              columns={[
                { titulo: 'Membro', render: (l) => nomeDe(l.membro.professorId) },
                { titulo: 'Papel', render: (l) => rotulo(l.membro.papel) },
                { titulo: 'Nota', render: (l) => (l.avaliacao ? l.avaliacao.nota.toFixed(1) : '-') },
              ]}
            />
            <p className="mt-3 mb-0">
              Nota final: <strong>{banca.notaFinal?.toFixed(2) ?? calcularNotaFinal(parciais).toFixed(2)}</strong>
              {banca.resultado && (
                <>
                  {' '}
                  <Badge variant={varianteDoStatus(banca.resultado)}>{rotulo(banca.resultado)}</Badge>
                </>
              )}
              {banca.prazoCorrecoes && ` (correções até ${formatarData(banca.prazoCorrecoes)})`}
            </p>
          </Card>
        </div>
      )}
    </>
  );
}
