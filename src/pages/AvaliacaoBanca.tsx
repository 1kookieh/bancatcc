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
import { calcularNotaFinal } from '../models/Avaliacao';
import { mensagemDeErro } from '../services/api';
import { avaliacaoService } from '../services/avaliacaoService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { professorService } from '../services/professorService';
import { formatarData, formatarDataHora } from '../utils/datas';
import { rotulo, varianteDoStatus } from '../utils/status';

export default function AvaliacaoBanca() {
  const { membroId } = useParams();
  const { sessao } = useAuth();
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const membro = await membroBancaService.buscarPorId(Number(membroId));
    const [banca, professores] = await Promise.all([bancaService.buscarDetalhada(membro.bancaId), professorService.listarDetalhados()]);
    const avaliacoes = await avaliacaoService.listarPorMembros(banca.membrosBanca.map((m) => m.id));
    return { membro, banca, professores, avaliacoes };
  }, [membroId]);
  const [nota, setNota] = useState('');
  const [parecer, setParecer] = useState('');
  const [exigeCorrecoes, setExigeCorrecoes] = useState(false);
  const [erros, setErros] = useState<{ nota?: string; parecer?: string }>({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [salvando, setSalvando] = useState(false);

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;
  const { membro, banca, professores, avaliacoes } = dados;
  if (membro.professorId !== sessao?.professorId) {
    return <Alert variant="danger">Você não tem permissão para acessar esta avaliação.</Alert>;
  }
  const minha = avaliacoes.find((a) => a.membroBancaId === membro.id);
  const nomeDe = (professorId: number) => professores.find((p) => p.id === professorId)?.usuario.nome ?? '-';

  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const valor = Number(nota.replace(',', '.'));
    const novos: { nota?: string; parecer?: string } = {};
    if (nota.trim() === '' || Number.isNaN(valor) || valor < 0 || valor > 10) novos.nota = 'Informe uma nota entre 0 e 10.';
    if (parecer.trim().length < 10) novos.parecer = 'O parecer precisa ter pelo menos 10 caracteres.';
    setErros(novos);
    if (Object.keys(novos).length > 0) return;
    setSalvando(true);
    try {
      await bancaService.registrarAvaliacao(membro, { nota: valor, parecer: parecer.trim(), exigeCorrecoes });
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
      <h1 className="h4 mb-3">Avaliação da banca #{banca.id}</h1>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <div className="row g-3">
        <div className="col-lg-5">
          <Card title="Dados da banca">
            <p className="mb-1 fw-semibold">{banca.tcc.titulo}</p>
            <p className="mb-1 small">{formatarDataHora(banca.dataHoraInicio)} ({banca.duracaoMinutos} min)</p>
            <p className="mb-1 small">
              {rotulo(banca.modalidade)}
              {banca.sala ? ` - ${banca.sala.nome}, bloco ${banca.sala.bloco}` : ''}
              {banca.linkRemoto ? ` - ${banca.linkRemoto}` : ''}
            </p>
            <Badge variant={varianteDoStatus(banca.status)}>{rotulo(banca.status)}</Badge>
            <p className="small mt-3 mb-2">{banca.tcc.resumo}</p>
          </Card>
        </div>
        <div className="col-lg-7">
          <Card title={minha ? 'Sua avaliação' : 'Registrar avaliação'}>
            {minha ? (
              <>
                <p className="mb-1">Nota: <strong>{minha.nota.toFixed(1)}</strong></p>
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
                <Input label="Nota (0 a 10)" name="nota" type="number" min={0} max={10} step={0.1} value={nota} onChange={(e: ChangeEvent<HTMLInputElement>) => setNota(e.target.value)} error={erros.nota} />
                <TextArea label="Parecer" name="parecer" value={parecer} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setParecer(e.target.value)} rows={5} error={erros.parecer} />
                <Checkbox label="O trabalho exige correções" name="exigeCorrecoes" checked={exigeCorrecoes} onChange={(e) => setExigeCorrecoes(e.target.checked)} />
                <Button type="submit" disabled={salvando}>{salvando ? 'Salvando...' : 'Registrar avaliação'}</Button>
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
              {banca.resultado && <> <Badge variant={varianteDoStatus(banca.resultado)}>{rotulo(banca.resultado)}</Badge></>}
              {banca.prazoCorrecoes && ` (correções até ${formatarData(banca.prazoCorrecoes)})`}
            </p>
          </Card>
        </div>
      )}
    </>
  );
}
