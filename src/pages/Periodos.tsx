import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Modal from '../components/Modal';
import ModalConfirmacao from '../components/ModalConfirmacao';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import { useCarregar } from '../hooks/useCarregar';
import { periodoValido } from '../models/Periodo';
import type { PeriodoLetivo } from '../models/Periodo';
import { mensagemDeErro } from '../services/api';
import { periodoService } from '../services/periodoService';
import { formatarData } from '../utils/datas';

type FormPeriodo = Omit<PeriodoLetivo, 'id'>;
type ErrosPeriodo = Partial<Record<keyof FormPeriodo, string>>;

const FORM_VAZIO: FormPeriodo = {
  descricao: '',
  inicioAgendamento: '',
  fimAgendamento: '',
  prazoEnvioPreBanca: '',
  prazoEnvioVersaoFinal: '',
};

const CAMPOS_DATA: { name: keyof FormPeriodo; label: string }[] = [
  { name: 'inicioAgendamento', label: 'Início do agendamento' },
  { name: 'fimAgendamento', label: 'Fim do agendamento' },
  { name: 'prazoEnvioPreBanca', label: 'Prazo do PDF pré-banca' },
  { name: 'prazoEnvioVersaoFinal', label: 'Prazo da versão final' },
];

export default function Periodos() {
  const { dados, carregando, erro, recarregar } = useCarregar(() => periodoService.listar(), []);
  const [editando, setEditando] = useState<PeriodoLetivo | null>(null);
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<FormPeriodo>(FORM_VAZIO);
  const [erros, setErros] = useState<ErrosPeriodo>({});
  const [excluindo, setExcluindo] = useState<PeriodoLetivo | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [processando, setProcessando] = useState(false);

  function abrir(periodo: PeriodoLetivo | null) {
    setEditando(periodo);
    setForm(periodo ? { ...periodo } : FORM_VAZIO);
    setErros({});
    setAberto(true);
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: ErrosPeriodo = {};
    if (!form.descricao.trim()) novos.descricao = 'Informe a descrição, por exemplo 2026-2.';
    for (const c of CAMPOS_DATA) if (!form[c.name]) novos[c.name] = 'Informe a data.';
    const regra = Object.keys(novos).length === 0 ? periodoValido(form) : null;
    if (regra) novos.fimAgendamento = regra;
    setErros(novos);
    if (Object.keys(novos).length > 0) return;
    setProcessando(true);
    try {
      const campos = { ...form, descricao: form.descricao.trim() };
      if (editando) await periodoService.atualizar(editando.id, campos);
      else await periodoService.criar(campos);
      setFeedback({ tipo: 'success', texto: editando ? 'Período atualizado.' : 'Período cadastrado.' });
      setAberto(false);
      recarregar();
    } catch (err) {
      setFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
    } finally {
      setProcessando(false);
    }
  }

  async function excluir() {
    if (!excluindo) return;
    setProcessando(true);
    try {
      await periodoService.excluir(excluindo.id);
      setFeedback({ tipo: 'success', texto: 'Período excluído.' });
      recarregar();
    } catch (err) {
      setFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
    } finally {
      setExcluindo(null);
      setProcessando(false);
    }
  }

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h4 mb-0">Períodos letivos</h1>
        <Button onClick={() => abrir(null)}>Novo período</Button>
      </div>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <Card>
        <Table
          data={dados}
          vazio="Nenhum período cadastrado."
          columns={[
            { titulo: 'Período', render: (p) => p.descricao },
            { titulo: 'Agendamento', render: (p) => `${formatarData(p.inicioAgendamento)} a ${formatarData(p.fimAgendamento)}` },
            { titulo: 'Prazo pré-banca', render: (p) => formatarData(p.prazoEnvioPreBanca) },
            { titulo: 'Prazo versão final', render: (p) => formatarData(p.prazoEnvioVersaoFinal) },
          ]}
          renderActions={(p) => (
            <div className="d-flex gap-1 justify-content-end">
              <Button size="sm" variant="outline-primary" onClick={() => abrir(p)}>Editar</Button>
              <Button size="sm" variant="outline-danger" onClick={() => setExcluindo(p)}>Excluir</Button>
            </div>
          )}
        />
      </Card>
      <Modal
        show={aberto}
        title={editando ? 'Editar período' : 'Novo período'}
        onClose={() => setAberto(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="submit" form="form-periodo" disabled={processando}>{processando ? 'Salvando...' : 'Salvar'}</Button>
          </>
        }
      >
        <form id="form-periodo" onSubmit={salvar} noValidate>
          <Input label="Descrição" name="descricao" value={form.descricao} onChange={(e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, descricao: e.target.value }))} placeholder="2026-2" error={erros.descricao} />
          {CAMPOS_DATA.map((c) => (
            <Input key={c.name} label={c.label} type="date" name={c.name} value={form[c.name]} onChange={(e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [c.name]: e.target.value }))} error={erros[c.name]} />
          ))}
        </form>
      </Modal>
      <ModalConfirmacao show={excluindo !== null} title="Excluir período" onConfirm={excluir} onClose={() => setExcluindo(null)} processando={processando} textoConfirmar="Excluir">
        Deseja excluir o período <strong>{excluindo?.descricao}</strong>?
      </ModalConfirmacao>
    </>
  );
}
