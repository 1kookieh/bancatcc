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
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import type { Curso } from '../models/Curso';
import { mensagemDeErro } from '../services/api';
import { cursoService } from '../services/cursoService';

interface FormCurso {
  nome: string;
  codigo: string;
}

const FORM_VAZIO: FormCurso = { nome: '', codigo: '' };

export default function Cursos() {
  const { sessao } = useAuth();
  const { dados, carregando, erro, recarregar } = useCarregar(() => cursoService.listar(), []);
  const [editando, setEditando] = useState<Curso | null>(null);
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<FormCurso>(FORM_VAZIO);
  const [erros, setErros] = useState<Partial<Record<keyof FormCurso, string>>>({});
  const [excluindo, setExcluindo] = useState<Curso | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [processando, setProcessando] = useState(false);

  function abrir(curso: Curso | null) {
    setEditando(curso);
    setForm(curso ? { nome: curso.nome, codigo: curso.codigo } : FORM_VAZIO);
    setErros({});
    setAberto(true);
  }

  function aoMudar(e: ChangeEvent<HTMLInputElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: Partial<Record<keyof FormCurso, string>> = {};
    if (form.nome.trim().length < 3) novos.nome = 'Informe o nome do curso.';
    const codigo = form.codigo.trim().toUpperCase();
    if (!codigo) novos.codigo = 'Informe o código do curso.';
    else if (dados?.some((c) => c.codigo === codigo && c.id !== editando?.id)) novos.codigo = 'Já existe um curso com esse código.';
    setErros(novos);
    if (Object.keys(novos).length > 0 || !sessao) return;
    setProcessando(true);
    try {
      const campos = { nome: form.nome.trim(), codigo };
      if (editando) await cursoService.atualizar(editando.id, campos);
      else await cursoService.criar({ ...campos, coordenadorId: sessao.usuario.id });
      setFeedback({ tipo: 'success', texto: editando ? 'Curso atualizado.' : 'Curso cadastrado.' });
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
      await cursoService.excluir(excluindo.id);
      setFeedback({ tipo: 'success', texto: 'Curso excluído.' });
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
        <h1 className="h4 mb-0">Cursos</h1>
        <Button onClick={() => abrir(null)}>Novo curso</Button>
      </div>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <Card>
        <Table
          data={dados}
          vazio="Nenhum curso cadastrado."
          columns={[
            { titulo: 'Código', render: (c) => c.codigo },
            { titulo: 'Nome', render: (c) => c.nome },
          ]}
          renderActions={(c) => (
            <div className="d-flex gap-1 justify-content-end">
              <Button size="sm" variant="outline-primary" onClick={() => abrir(c)}>Editar</Button>
              <Button size="sm" variant="outline-danger" onClick={() => setExcluindo(c)}>Excluir</Button>
            </div>
          )}
        />
      </Card>
      <Modal
        show={aberto}
        title={editando ? 'Editar curso' : 'Novo curso'}
        onClose={() => setAberto(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="submit" form="form-curso" disabled={processando}>{processando ? 'Salvando...' : 'Salvar'}</Button>
          </>
        }
      >
        <form id="form-curso" onSubmit={salvar} noValidate>
          <Input label="Nome" name="nome" value={form.nome} onChange={aoMudar} error={erros.nome} />
          <Input label="Código" name="codigo" value={form.codigo} onChange={aoMudar} error={erros.codigo} placeholder="Ex.: CC" />
        </form>
      </Modal>
      <ModalConfirmacao show={excluindo !== null} title="Excluir curso" onConfirm={excluir} onClose={() => setExcluindo(null)} processando={processando} textoConfirmar="Excluir">
        Deseja excluir o curso <strong>{excluindo?.nome}</strong>? A ação não pode ser desfeita.
      </ModalConfirmacao>
    </>
  );
}
