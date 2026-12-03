import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Modal from '../components/Modal';
import ModalConfirmacao from '../components/ModalConfirmacao';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { MODALIDADES, OPCOES_DURACAO_MINUTOS, usaLink, usaSala } from '../models/Banca';
import type { ModalidadeBanca, StatusBanca } from '../models/Banca';
import { mensagemDeErro } from '../services/api';
import { alunoService } from '../services/alunoService';
import { bancaService } from '../services/bancaService';
import type { BancaDetalhada } from '../services/bancaService';
import { salaService } from '../services/salaService';
import { formatarDataHora } from '../utils/datas';
import { rotulo, varianteDoStatus } from '../utils/status';

const STATUS: StatusBanca[] = ['SOLICITADA', 'CONFIRMADA', 'REALIZADA', 'CANCELADA', 'REAGENDADA'];

interface FormReagendar {
  dataHora: string;
  duracao: string;
  modalidade: ModalidadeBanca;
  salaId: string;
  link: string;
}

export default function AgendaBancas() {
  const { sessao } = useAuth();
  const [params, setParams] = useSearchParams();
  const filtro = params.get('status') ?? '';
  const perfil = sessao?.usuario.perfil;
  const coordenador = perfil === 'COORDENADOR';
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const [bancas, alunos, salas] = await Promise.all([
      bancaService.listarDetalhadas(),
      alunoService.listarDetalhados(),
      salaService.listar(),
    ]);
    return { bancas, alunos, salas };
  }, []);
  const [reagendando, setReagendando] = useState<BancaDetalhada | null>(null);
  const [form, setForm] = useState<FormReagendar>({ dataHora: '', duracao: '60', modalidade: 'PRESENCIAL', salaId: '', link: '' });
  const [erroForm, setErroForm] = useState('');
  const [cancelando, setCancelando] = useState<BancaDetalhada | null>(null);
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
          salaId: form.salaId ? Number(form.salaId) : null,
          linkRemoto: usaLink(form.modalidade) ? form.link : undefined,
        }),
      'Banca reagendada.',
    );
    if (ok) setReagendando(null);
  }

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;

  const nomeAluno = (alunoId: number) => dados.alunos.find((a) => a.id === alunoId)?.usuario.nome ?? '-';
  const ativa = (b: BancaDetalhada) => b.status === 'SOLICITADA' || b.status === 'CONFIRMADA' || b.status === 'REAGENDADA';
  const visiveis = dados.bancas
    .filter((b) => {
      if (perfil === 'COORDENADOR') return true;
      if (perfil === 'ALUNO') return b.tcc.alunoId === sessao?.alunoId;
      return b.tcc.orientadorId === sessao?.professorId || b.membrosBanca.some((m) => m.professorId === sessao?.professorId);
    })
    .filter((b) => !filtro || b.status === filtro);

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h1 className="h4 mb-0">{coordenador ? 'Agenda de bancas' : 'Bancas'}</h1>
        <div style={{ minWidth: 220 }}>
          <Select label="Filtrar por status" name="status" value={filtro} onChange={(e: ChangeEvent<HTMLSelectElement>) => setParams(e.target.value ? { status: e.target.value } : {})} options={STATUS.map((s) => ({ value: s, label: rotulo(s) }))} placeholder="Todos" />
        </div>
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
          columns={[
            { titulo: '#', render: (b) => b.id },
            { titulo: 'TCC', render: (b) => <><div className="fw-semibold">{b.tcc.titulo}</div><small className="text-muted">{nomeAluno(b.tcc.alunoId)}</small></> },
            { titulo: 'Data e hora', render: (b) => formatarDataHora(b.dataHoraInicio) },
            { titulo: 'Local', render: (b) => (b.sala ? `${b.sala.nome} (bloco ${b.sala.bloco})` : rotulo(b.modalidade)) },
            { titulo: 'Status', render: (b) => <Badge variant={varianteDoStatus(b.status)}>{rotulo(b.status)}</Badge> },
            { titulo: 'Resultado', render: (b) => (b.resultado ? `${b.notaFinal?.toFixed(2)} - ${rotulo(b.resultado)}` : '-') },
          ]}
          renderActions={(b) => (
            <div className="d-flex gap-1 justify-content-end flex-wrap">
              {coordenador && (b.status === 'SOLICITADA' || b.status === 'REAGENDADA') && (
                <Button size="sm" variant="success" disabled={processando} onClick={() => executar(() => bancaService.confirmar(b), 'Banca confirmada.')}>Confirmar</Button>
              )}
              {coordenador && ativa(b) && (
                <>
                  <Button size="sm" variant="outline-primary" onClick={() => abrirReagendar(b)}>Reagendar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => setCancelando(b)}>Cancelar</Button>
                </>
              )}
            </div>
          )}
        />
      </Card>

      <Modal
        show={reagendando !== null}
        title="Reagendar banca"
        onClose={() => setReagendando(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReagendando(null)}>Cancelar</Button>
            <Button type="submit" form="form-reagendar" disabled={processando}>{processando ? 'Salvando...' : 'Reagendar'}</Button>
          </>
        }
      >
        <form id="form-reagendar" onSubmit={salvarReagendamento} noValidate>
          {erroForm && <Alert variant="danger">{erroForm}</Alert>}
          <Input label="Data e hora" type="datetime-local" name="dataHora" value={form.dataHora} onChange={(e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, dataHora: e.target.value }))} step={900} />
          <Select label="Duração" name="duracao" value={form.duracao} onChange={(e: ChangeEvent<HTMLSelectElement>) => setForm((f) => ({ ...f, duracao: e.target.value }))} options={OPCOES_DURACAO_MINUTOS.map((m) => ({ value: m, label: `${m} minutos` }))} />
          <Select label="Modalidade" name="modalidade" value={form.modalidade} onChange={(e: ChangeEvent<HTMLSelectElement>) => setForm((f) => ({ ...f, modalidade: e.target.value as ModalidadeBanca }))} options={MODALIDADES.map((m) => ({ value: m, label: rotulo(m) }))} />
          {usaSala(form.modalidade) && <Select label="Sala" name="salaId" value={form.salaId} onChange={(e: ChangeEvent<HTMLSelectElement>) => setForm((f) => ({ ...f, salaId: e.target.value }))} options={dados.salas.map((s) => ({ value: s.id, label: `${s.nome} - bloco ${s.bloco}` }))} placeholder="Selecione" />}
          {usaLink(form.modalidade) && <Input label="Link da reunião" name="link" value={form.link} onChange={(e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, link: e.target.value }))} placeholder="https://meet.exemplo.com/sala" />}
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
    </>
  );
}
