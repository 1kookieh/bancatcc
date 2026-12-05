import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Modal from '../components/Modal';
import ModalConfirmacao from '../components/ModalConfirmacao';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import { useCarregar } from '../hooks/useCarregar';
import type { Turma } from '../models/Turma';
import { mensagemDeErro } from '../services/api';
import { cursoService } from '../services/cursoService';
import { periodoService } from '../services/periodoService';
import { turmaService } from '../services/turmaService';

interface FormTurma {
  cursoId: string;
  periodoId: string;
  codigo: string;
  nome: string;
}

const FORM_VAZIO: FormTurma = { cursoId: '', periodoId: '', codigo: '', nome: '' };

export default function Turmas() {
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const [turmas, cursos, periodos] = await Promise.all([turmaService.listar(), cursoService.listar(), periodoService.listar()]);
    return { turmas, cursos, periodos };
  }, []);
  const [editando, setEditando] = useState<Turma | null>(null);
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<FormTurma>(FORM_VAZIO);
  const [erros, setErros] = useState<Partial<Record<keyof FormTurma, string>>>({});
  const [excluindo, setExcluindo] = useState<Turma | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [processando, setProcessando] = useState(false);

  function abrir(turma: Turma | null) {
    setEditando(turma);
    setForm(turma ? { cursoId: String(turma.cursoId), periodoId: String(turma.periodoId), codigo: turma.codigo, nome: turma.nome } : FORM_VAZIO);
    setErros({});
    setAberto(true);
  }

  function aoMudar(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: Partial<Record<keyof FormTurma, string>> = {};
    if (!form.cursoId) novos.cursoId = 'Selecione o curso.';
    if (!form.periodoId) novos.periodoId = 'Selecione o período letivo.';
    if (form.nome.trim().length < 2) novos.nome = 'Informe o nome da turma.';
    const codigo = form.codigo.trim().toUpperCase();
    if (!codigo) novos.codigo = 'Informe o código da turma.';
    else if (dados?.turmas.some((t) => t.codigo === codigo && t.id !== editando?.id)) novos.codigo = 'Já existe uma turma com esse código.';
    setErros(novos);
    if (Object.keys(novos).length > 0) return;
    setProcessando(true);
    try {
      const campos = { cursoId: Number(form.cursoId), periodoId: Number(form.periodoId), codigo, nome: form.nome.trim() };
      if (editando) await turmaService.atualizar(editando.id, campos);
      else await turmaService.criar(campos);
      setFeedback({ tipo: 'success', texto: editando ? 'Turma atualizada.' : 'Turma cadastrada.' });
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
      await turmaService.excluir(excluindo.id);
      setFeedback({ tipo: 'success', texto: 'Turma excluída.' });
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

  const nomeCurso = (id: number) => dados.cursos.find((c) => c.id === id)?.nome ?? '-';
  const nomePeriodo = (id: number) => dados.periodos.find((p) => p.id === id)?.descricao ?? '-';
  const semPreRequisito = dados.cursos.length === 0 || dados.periodos.length === 0;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h4 mb-0">Turmas</h1>
        <Button onClick={() => abrir(null)} disabled={semPreRequisito}>Nova turma</Button>
      </div>
      {semPreRequisito && <Alert variant="warning">Cadastre ao menos um curso e um período letivo antes de criar turmas.</Alert>}
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <Card>
        <Table
          data={dados.turmas}
          vazio="Nenhuma turma cadastrada."
          columns={[
            { titulo: 'Código', render: (t) => t.codigo },
            { titulo: 'Nome', render: (t) => t.nome },
            { titulo: 'Curso', render: (t) => nomeCurso(t.cursoId) },
            { titulo: 'Período', render: (t) => nomePeriodo(t.periodoId) },
          ]}
          renderActions={(t) => (
            <div className="d-flex gap-1 justify-content-end">
              <Button size="sm" variant="outline-primary" onClick={() => abrir(t)}>Editar</Button>
              <Button size="sm" variant="outline-danger" onClick={() => setExcluindo(t)}>Excluir</Button>
            </div>
          )}
        />
      </Card>
      <Modal
        show={aberto}
        title={editando ? 'Editar turma' : 'Nova turma'}
        onClose={() => setAberto(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="submit" form="form-turma" disabled={processando}>{processando ? 'Salvando...' : 'Salvar'}</Button>
          </>
        }
      >
        <form id="form-turma" onSubmit={salvar} noValidate>
          <Select label="Curso" name="cursoId" value={form.cursoId} onChange={aoMudar} placeholder="Selecione..." error={erros.cursoId}
            options={dados.cursos.map((c) => ({ value: c.id, label: c.nome }))} />
          <Select label="Período letivo" name="periodoId" value={form.periodoId} onChange={aoMudar} placeholder="Selecione..." error={erros.periodoId}
            options={dados.periodos.map((p) => ({ value: p.id, label: p.descricao }))} />
          <Input label="Código" name="codigo" value={form.codigo} onChange={aoMudar} error={erros.codigo} placeholder="Ex.: CC-2026-2" />
          <Input label="Nome" name="nome" value={form.nome} onChange={aoMudar} error={erros.nome} placeholder="Ex.: Turma A" />
        </form>
      </Modal>
      <ModalConfirmacao show={excluindo !== null} title="Excluir turma" onConfirm={excluir} onClose={() => setExcluindo(null)} processando={processando} textoConfirmar="Excluir">
        Deseja excluir a turma <strong>{excluindo?.nome}</strong>? A ação não pode ser desfeita.
      </ModalConfirmacao>
    </>
  );
}
