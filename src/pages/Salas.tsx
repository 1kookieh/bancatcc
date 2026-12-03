import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Checkbox from '../components/Checkbox';
import Input from '../components/Input';
import Modal from '../components/Modal';
import ModalConfirmacao from '../components/ModalConfirmacao';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import { useCarregar } from '../hooks/useCarregar';
import type { Sala } from '../models/Sala';
import { mensagemDeErro } from '../services/api';
import { salaService } from '../services/salaService';

interface FormSala {
  nome: string;
  bloco: string;
  capacidade: string;
  possuiProjetor: boolean;
}

const FORM_VAZIO: FormSala = { nome: '', bloco: '', capacidade: '', possuiProjetor: false };

export default function Salas() {
  const { dados, carregando, erro, recarregar } = useCarregar(() => salaService.listar(), []);
  const [editando, setEditando] = useState<Sala | null>(null);
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<FormSala>(FORM_VAZIO);
  const [erros, setErros] = useState<Partial<Record<keyof FormSala, string>>>({});
  const [excluindo, setExcluindo] = useState<Sala | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [processando, setProcessando] = useState(false);

  function abrir(sala: Sala | null) {
    setEditando(sala);
    setForm(sala ? { nome: sala.nome, bloco: sala.bloco, capacidade: String(sala.capacidade), possuiProjetor: sala.possuiProjetor } : FORM_VAZIO);
    setErros({});
    setAberto(true);
  }

  function aoMudar(e: ChangeEvent<HTMLInputElement>) {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: Partial<Record<keyof FormSala, string>> = {};
    if (!form.nome.trim()) novos.nome = 'Informe o nome da sala.';
    if (!form.bloco.trim()) novos.bloco = 'Informe o bloco.';
    if (!form.capacidade || Number(form.capacidade) < 1) novos.capacidade = 'A capacidade deve ser de pelo menos 1 lugar.';
    setErros(novos);
    if (Object.keys(novos).length > 0) return;
    setProcessando(true);
    try {
      const campos = { nome: form.nome.trim(), bloco: form.bloco.trim(), capacidade: Number(form.capacidade), possuiProjetor: form.possuiProjetor };
      if (editando) await salaService.atualizar(editando.id, campos);
      else await salaService.criar(campos);
      setFeedback({ tipo: 'success', texto: editando ? 'Sala atualizada.' : 'Sala cadastrada.' });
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
      await salaService.excluir(excluindo.id);
      setFeedback({ tipo: 'success', texto: 'Sala excluída.' });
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
        <h1 className="h4 mb-0">Salas</h1>
        <Button onClick={() => abrir(null)}>Nova sala</Button>
      </div>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <Card>
        <Table
          data={dados}
          vazio="Nenhuma sala cadastrada."
          columns={[
            { titulo: 'Nome', render: (s) => s.nome },
            { titulo: 'Bloco', render: (s) => s.bloco },
            { titulo: 'Capacidade', render: (s) => s.capacidade },
            { titulo: 'Projetor', render: (s) => <Badge variant={s.possuiProjetor ? 'success' : 'secondary'}>{s.possuiProjetor ? 'Sim' : 'Não'}</Badge> },
          ]}
          renderActions={(s) => (
            <div className="d-flex gap-1 justify-content-end">
              <Button size="sm" variant="outline-primary" onClick={() => abrir(s)}>Editar</Button>
              <Button size="sm" variant="outline-danger" onClick={() => setExcluindo(s)}>Excluir</Button>
            </div>
          )}
        />
      </Card>
      <Modal
        show={aberto}
        title={editando ? 'Editar sala' : 'Nova sala'}
        onClose={() => setAberto(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="submit" form="form-sala" disabled={processando}>{processando ? 'Salvando...' : 'Salvar'}</Button>
          </>
        }
      >
        <form id="form-sala" onSubmit={salvar} noValidate>
          <Input label="Nome" name="nome" value={form.nome} onChange={aoMudar} error={erros.nome} />
          <Input label="Bloco" name="bloco" value={form.bloco} onChange={aoMudar} error={erros.bloco} />
          <Input label="Capacidade" name="capacidade" type="number" min={1} value={form.capacidade} onChange={aoMudar} error={erros.capacidade} />
          <Checkbox label="Possui projetor" name="possuiProjetor" checked={form.possuiProjetor} onChange={aoMudar} />
        </form>
      </Modal>
      <ModalConfirmacao show={excluindo !== null} title="Excluir sala" onConfirm={excluir} onClose={() => setExcluindo(null)} processando={processando} textoConfirmar="Excluir">
        Deseja excluir a sala <strong>{excluindo?.nome}</strong>? A ação não pode ser desfeita.
      </ModalConfirmacao>
    </>
  );
}
