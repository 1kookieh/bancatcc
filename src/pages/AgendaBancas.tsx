import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Indicador from '../components/Indicador';
import Input from '../components/Input';
import Modal from '../components/Modal';
import ModalConfirmacao from '../components/ModalConfirmacao';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { calcularNotaFinal } from '../models/Avaliacao';
import { MODALIDADES, OPCOES_DURACAO_MINUTOS, idsEmConflitoDeSala, usaLink, usaSala } from '../models/Banca';
import type { ModalidadeBanca, StatusBanca } from '../models/Banca';
import { mensagemDeErro } from '../services/api';
import { alunoService } from '../services/alunoService';
import { armazenamento } from '../services/armazenamento';
import { arquivoService } from '../services/arquivoService';
import { avaliacaoService } from '../services/avaliacaoService';
import { bancaService } from '../services/bancaService';
import type { BancaDetalhada } from '../services/bancaService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { formatarData, formatarDataHora } from '../utils/datas';
import { rotulo, varianteDoStatus } from '../utils/status';

const STATUS: StatusBanca[] = ['SOLICITADA', 'CONFIRMADA', 'REALIZADA', 'CANCELADA', 'REAGENDADA'];

interface FormReagendar {
  dataHora: string;
  duracao: string;
  modalidade: ModalidadeBanca;
  salaId: string;
  link: string;
}

function aceitos(b: BancaDetalhada): string {
  const titulares = b.membrosBanca.filter((m) => m.papel !== 'SUPLENTE');
  return `${titulares.filter((m) => m.statusConvite === 'ACEITO').length}/${titulares.length}`;
}

function celulaCsv(valor: string | number | undefined): string {
  return `"${String(valor ?? '').replace(/"/g, '""')}"`;
}

export default function AgendaBancas() {
  const { sessao } = useAuth();
  const [params, setParams] = useSearchParams();
  const filtro = params.get('status') ?? '';
  const [busca, setBusca] = useState('');
  const perfil = sessao?.usuario.perfil;
  const professorId = sessao?.professorId;
  const coordenador = perfil === 'COORDENADOR';
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const [bancas, alunos, salas, professores, avaliacoes] = await Promise.all([
      bancaService.listarDetalhadas(),
      alunoService.listarDetalhados(),
      salaService.listar(),
      professorService.listarDetalhados(),
      avaliacaoService.listar(),
    ]);
    return { bancas, alunos, salas, professores, avaliacoes };
  }, []);
  const [reagendando, setReagendando] = useState<BancaDetalhada | null>(null);
  const [form, setForm] = useState<FormReagendar>({ dataHora: '', duracao: '60', modalidade: 'PRESENCIAL', salaId: '', link: '' });
  const [erroForm, setErroForm] = useState('');
  const [cancelando, setCancelando] = useState<BancaDetalhada | null>(null);
  const [detalhes, setDetalhes] = useState<BancaDetalhada | null>(null);
  const [ata, setAta] = useState<BancaDetalhada | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [processando, setProcessando] = useState(false);

  async function executar(acao: () => Promise<unknown>, sucesso: string) {
    setProcessando(true);
    try {
      await acao();
      setFeedback({ tipo: 'success', texto: sucesso });
      recarregar();
      return true;
    } catch (err) {
      setFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
      return false;
    } finally {
      setProcessando(false);
    }
  }

  function abrirReagendar(b: BancaDetalhada) {
    setForm({ dataHora: b.dataHoraInicio.slice(0, 16), duracao: String(b.duracaoMinutos), modalidade: b.modalidade, salaId: b.salaId ? String(b.salaId) : '', link: b.linkRemoto ?? '' });
    setErroForm('');
    setReagendando(b);
  }

  async function salvarReagendamento(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!reagendando) return;
    if (!form.dataHora || new Date(form.dataHora) <= new Date()) return setErroForm('Informe uma data e hora futuras.');
    if (usaSala(form.modalidade) && !form.salaId) return setErroForm('Selecione a sala.');
    if (usaLink(form.modalidade) && !/^https?:\/\/\S+$/.test(form.link)) return setErroForm('Informe um link válido (http ou https).');
    setErroForm('');
    const ok = await executar(
      () =>
        bancaService.reagendar(reagendando, {
          dataHoraInicio: `${form.dataHora}:00`,
          duracaoMinutos: Number(form.duracao),
          modalidade: form.modalidade,
          ...(form.salaId ? { salaId: Number(form.salaId) } : {}),
          linkRemoto: usaLink(form.modalidade) ? form.link : undefined,
        }),
      'Banca reagendada.',
    );
    if (ok) setReagendando(null);
  }

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;

  const nomeAluno = (alunoId: number) => dados.alunos.find((a) => a.id === alunoId)?.usuario.nome ?? '-';
  const nomeProfessor = (id: number) => dados.professores.find((p) => p.id === id)?.usuario.nome ?? '-';
  const ativa = (b: BancaDetalhada) => b.status === 'SOLICITADA' || b.status === 'CONFIRMADA' || b.status === 'REAGENDADA';
  const meus = dados.bancas.filter((b) => {
    if (perfil === 'COORDENADOR') return true;
    if (perfil === 'ALUNO') return b.tcc.alunoId === sessao?.alunoId;
    return b.tcc.orientadorId === professorId || b.membrosBanca.some((m) => m.professorId === professorId);
  });
  const conflitos = idsEmConflitoDeSala(meus);
  const termo = busca.trim().toLowerCase();
  const visiveis = meus
    .filter((b) => !filtro || b.status === filtro)
    .filter((b) => !termo || b.tcc.titulo.toLowerCase().includes(termo) || nomeAluno(b.tcc.alunoId).toLowerCase().includes(termo));
  const contar = (status: StatusBanca) => meus.filter((b) => b.status === status).length;
  const notasDe = (b: BancaDetalhada) => dados.avaliacoes.filter((a) => b.membrosBanca.some((m) => m.id === a.membroBancaId));

  function exportarCsv() {
    const linhas = [
      ['Banca', 'Data e hora', 'Aluno', 'Título', 'Local', 'Membros aceitos', 'Status', 'Nota final', 'Resultado'],
      ...visiveis.map((b) => [
        b.id,
        formatarDataHora(b.dataHoraInicio),
        nomeAluno(b.tcc.alunoId),
        b.tcc.titulo,
        b.sala ? `${b.sala.nome} (bloco ${b.sala.bloco})` : rotulo(b.modalidade),
        aceitos(b),
        rotulo(b.status),
        b.notaFinal?.toFixed(2),
        b.resultado ? rotulo(b.resultado) : '',
      ]),
    ];
    const csv = '﻿' + linhas.map((l) => l.map(celulaCsv).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bancas.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function abrirPdf(b: BancaDetalhada) {
    try {
      const arquivo = await arquivoService.buscarPorId(b.arquivoAvaliadoId);
      await armazenamento.abrir(arquivo.caminhoStorage);
    } catch (err) {
      setFeedback({ tipo: 'warning', texto: mensagemDeErro(err) });
    }
  }

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h1 className="h4 mb-0">{coordenador ? 'Agenda de bancas' : 'Minhas bancas'}</h1>
        <div className="d-flex gap-2 align-items-center flex-wrap">
          <input
            type="search"
            className="form-control form-control-sm"
            style={{ width: 220 }}
            placeholder="Buscar aluno ou título"
            aria-label="Buscar aluno ou título"
            value={busca}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setBusca(e.target.value)}
          />
          <select
            className="form-select form-select-sm"
            style={{ width: 170 }}
            aria-label="Filtrar por status"
            value={filtro}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => setParams(e.target.value ? { status: e.target.value } : {})}
          >
            <option value="">Todos os status</option>
            {STATUS.map((s) => (
              <option key={s} value={s}>
                {rotulo(s)}
              </option>
            ))}
          </select>
          <Button size="sm" variant="outline-secondary" onClick={exportarCsv}>
            Exportar CSV
          </Button>
        </div>
      </div>
      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3"><Indicador titulo="Solicitadas" valor={contar('SOLICITADA')} cor="warning" /></div>
        <div className="col-6 col-lg-3"><Indicador titulo="Confirmadas" valor={contar('CONFIRMADA')} /></div>
        <div className="col-6 col-lg-3"><Indicador titulo="Realizadas" valor={contar('REALIZADA')} cor="success" /></div>
        <div className="col-6 col-lg-3"><Indicador titulo="Conflitos" valor={conflitos.size} cor="danger" /></div>
      </div>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <Card>
        <Table
          data={visiveis}
          vazio="Nenhuma banca encontrada."
          classeLinha={(b) => (conflitos.has(b.id) ? 'linha-conflito' : '')}
          columns={[
            { titulo: 'Data / hora', render: (b) => formatarDataHora(b.dataHoraInicio), className: 'text-nowrap' },
            { titulo: 'Aluno', render: (b) => nomeAluno(b.tcc.alunoId) },
            {
              titulo: 'Título',
              render: (b) => (
                <span className="d-inline-block text-truncate" style={{ maxWidth: 220 }} title={b.tcc.titulo}>
                  {b.tcc.titulo}
                </span>
              ),
            },
            { titulo: 'Sala', render: (b) => (b.sala ? `${b.sala.bloco}-${b.sala.nome}` : rotulo(b.modalidade)), className: 'text-nowrap' },
            { titulo: 'Membros', render: (b) => aceitos(b) },
            { titulo: 'Status', render: (b) => <Badge variant={varianteDoStatus(b.status)}>{b.status}</Badge> },
          ]}
          renderActions={(b) => {
            const meuConvite = b.membrosBanca.find((m) => m.professorId === professorId && m.statusConvite === 'PENDENTE' && ativa(b));
            const meuMembro = b.membrosBanca.find((m) => m.professorId === professorId && m.papel !== 'SUPLENTE');
            return (
              <div className="d-flex gap-1 justify-content-end align-items-center flex-wrap">
                {conflitos.has(b.id) && (
                  <span className="small text-danger me-1">
                    <i className="bi bi-exclamation-triangle me-1" />
                    Sala ocupada
                  </span>
                )}
                {meuConvite && (
                  <>
                    <Button size="sm" variant="success" disabled={processando} onClick={() => executar(() => bancaService.responderConvite(meuConvite, true), 'Convite aceito.')}>
                      Aceitar
                    </Button>
                    <Button size="sm" variant="outline-danger" disabled={processando} onClick={() => executar(() => bancaService.responderConvite(meuConvite, false), 'Convite recusado.')}>
                      Recusar
                    </Button>
                  </>
                )}
                {coordenador && (b.status === 'SOLICITADA' || b.status === 'REAGENDADA') && (
                  <Button size="sm" variant="success" disabled={processando} onClick={() => executar(() => bancaService.confirmar(b), 'Banca confirmada.')}>
                    Confirmar
                  </Button>
                )}
                {coordenador && ativa(b) && (
                  <Button size="sm" variant="outline-secondary" onClick={() => abrirReagendar(b)}>
                    Reagendar
                  </Button>
                )}
                {meuMembro && b.status === 'CONFIRMADA' && (
                  <Link to={`/professor/avaliacoes/${meuMembro.id}`} className="btn btn-sm btn-primary">
                    Avaliar
                  </Link>
                )}
                <Button size="sm" variant="outline-primary" onClick={() => setDetalhes(b)}>
                  Detalhes
                </Button>
                {b.status === 'REALIZADA' && (
                  <Button size="sm" variant="outline-secondary" onClick={() => setAta(b)}>
                    Ata
                  </Button>
                )}
              </div>
            );
          }}
        />
      </Card>

      <Modal
        show={reagendando !== null}
        title="Reagendar banca"
        onClose={() => setReagendando(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReagendando(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-reagendar" disabled={processando}>
              {processando ? 'Salvando...' : 'Reagendar'}
            </Button>
          </>
        }
      >
        <form id="form-reagendar" onSubmit={salvarReagendamento} noValidate>
          {erroForm && <Alert variant="danger">{erroForm}</Alert>}
          <Input label="Data e hora" type="datetime-local" name="dataHora" value={form.dataHora} onChange={(e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, dataHora: e.target.value }))} step={900} />
          <Select label="Duração" name="duracao" value={form.duracao} onChange={(e: ChangeEvent<HTMLSelectElement>) => setForm((f) => ({ ...f, duracao: e.target.value }))} options={OPCOES_DURACAO_MINUTOS.map((m) => ({ value: m, label: `${m} minutos` }))} />
          <Select label="Modalidade" name="modalidade" value={form.modalidade} onChange={(e: ChangeEvent<HTMLSelectElement>) => setForm((f) => ({ ...f, modalidade: e.target.value as ModalidadeBanca }))} options={MODALIDADES.map((m) => ({ value: m, label: rotulo(m) }))} />
          {usaSala(form.modalidade) && (
            <Select label="Sala" name="salaId" value={form.salaId} onChange={(e: ChangeEvent<HTMLSelectElement>) => setForm((f) => ({ ...f, salaId: e.target.value }))} options={dados.salas.map((s) => ({ value: s.id, label: `${s.nome} - bloco ${s.bloco}` }))} placeholder="Selecione" />
          )}
          {usaLink(form.modalidade) && (
            <Input label="Link da reunião" name="link" value={form.link} onChange={(e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, link: e.target.value }))} placeholder="https://meet.exemplo.com/sala" />
          )}
        </form>
      </Modal>

      <ModalConfirmacao
        show={cancelando !== null}
        title="Cancelar banca"
        processando={processando}
        textoConfirmar="Cancelar banca"
        onClose={() => setCancelando(null)}
        onConfirm={async () => {
          if (!cancelando) return;
          await executar(() => bancaService.cancelar(cancelando), 'Banca cancelada.');
          setCancelando(null);
        }}
      >
        Deseja cancelar a banca <strong>#{cancelando?.id}</strong>? O TCC voltará ao status Apto banca.
      </ModalConfirmacao>

      <Modal
        show={detalhes !== null}
        title={`Banca #${detalhes?.id ?? ''}`}
        onClose={() => setDetalhes(null)}
        size="lg"
        footer={
          coordenador && detalhes && ativa(detalhes) ? (
            <Button
              variant="outline-danger"
              onClick={() => {
                setCancelando(detalhes);
                setDetalhes(null);
              }}
            >
              Cancelar banca
            </Button>
          ) : undefined
        }
      >
        {detalhes && (
          <>
            <p className="fw-semibold mb-1">{detalhes.tcc.titulo}</p>
            <p className="small texto-suave">
              {nomeAluno(detalhes.tcc.alunoId)} · {formatarDataHora(detalhes.dataHoraInicio)} ({detalhes.duracaoMinutos} min)
            </p>
            <p className="small">
              {rotulo(detalhes.modalidade)}
              {detalhes.sala ? ` · Bloco ${detalhes.sala.bloco}, ${detalhes.sala.nome}` : ''}
              {detalhes.linkRemoto && (
                <>
                  {' · '}
                  <a href={detalhes.linkRemoto} target="_blank" rel="noreferrer">
                    {detalhes.linkRemoto}
                  </a>
                </>
              )}
            </p>
            <Badge variant={varianteDoStatus(detalhes.status)}>{detalhes.status}</Badge>
            <Table
              data={detalhes.membrosBanca}
              columns={[
                { titulo: 'Membro', render: (m) => nomeProfessor(m.professorId) },
                { titulo: 'Papel', render: (m) => rotulo(m.papel) },
                { titulo: 'Convite', render: (m) => <Badge variant={varianteDoStatus(m.statusConvite)}>{m.statusConvite}</Badge> },
                { titulo: 'Nota', render: (m) => dados.avaliacoes.find((a) => a.membroBancaId === m.id)?.nota.toFixed(1) ?? '-' },
              ]}
            />
            <Button className="mt-3" size="sm" variant="outline-primary" onClick={() => abrirPdf(detalhes)}>
              Abrir PDF avaliado
            </Button>
          </>
        )}
      </Modal>

      <Modal show={ata !== null} title="Ata da banca" onClose={() => setAta(null)} size="lg" footer={<Button onClick={() => window.print()}>Imprimir</Button>}>
        {ata && (
          <div className="area-impressao p-2">
            <h2 className="h5 text-center">Ata da banca de defesa de TCC</h2>
            <p>
              Aos {formatarData(ata.dataHoraInicio)}, realizou-se a banca do trabalho "{ata.tcc.titulo}", de autoria de {nomeAluno(ata.tcc.alunoId)}
              {ata.sala ? `, na sala ${ata.sala.nome} (bloco ${ata.sala.bloco})` : ''}, na modalidade {rotulo(ata.modalidade).toLowerCase()}.
            </p>
            <Table
              data={ata.membrosBanca}
              columns={[
                { titulo: 'Membro', render: (m) => nomeProfessor(m.professorId) },
                { titulo: 'Papel', render: (m) => rotulo(m.papel) },
                { titulo: 'Nota', render: (m) => (m.papel === 'SUPLENTE' ? '-' : (dados.avaliacoes.find((a) => a.membroBancaId === m.id)?.nota.toFixed(1) ?? '-')) },
              ]}
            />
            <p className="mt-3">
              Nota final: <strong>{(ata.notaFinal ?? calcularNotaFinal(notasDe(ata))).toFixed(2)}</strong>. Resultado: <strong>{ata.resultado ? rotulo(ata.resultado) : '-'}</strong>
              {ata.prazoCorrecoes ? `, com correções até ${formatarData(ata.prazoCorrecoes)}` : ''}.
            </p>
            <div className="d-flex justify-content-around mt-5 text-center small">
              {ata.membrosBanca
                .filter((m) => m.papel !== 'SUPLENTE')
                .map((m) => (
                  <div key={m.id}>
                    <div style={{ borderTop: '1px solid #000', width: 180, margin: '0 auto' }} />
                    {nomeProfessor(m.professorId)}
                  </div>
                ))}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
