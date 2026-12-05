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
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import { useCarregar } from '../hooks/useCarregar';
import { TITULACOES } from '../models/Professor';
import type { ProfessorDetalhado, Titulacao } from '../models/Professor';
import { mensagemDeErro } from '../services/api';
import { professorService } from '../services/professorService';
import { usuarioService } from '../services/usuarioService';
import { rotulo } from '../utils/status';

interface FormProfessor {
  nome: string;
  email: string;
  senha: string;
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem: string;
  ativo: boolean;
}

type ErrosProfessor = Partial<Record<keyof FormProfessor, string>>;

const FORM_VAZIO: FormProfessor = {
  nome: '', email: '', senha: '', siape: '', titulacao: 'DOUTOR', areaAtuacao: '', externo: false, instituicaoOrigem: '', ativo: true,
};

export default function Professores() {
  const { dados, carregando, erro, recarregar } = useCarregar(() => professorService.listarDetalhados(), []);
  const [editando, setEditando] = useState<ProfessorDetalhado | null>(null);
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<FormProfessor>(FORM_VAZIO);
  const [erros, setErros] = useState<ErrosProfessor>({});
  const [excluindo, setExcluindo] = useState<ProfessorDetalhado | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [processando, setProcessando] = useState(false);

  function abrir(p: ProfessorDetalhado | null) {
    setEditando(p);
    setForm(
      p
        ? { nome: p.usuario.nome, email: p.usuario.email, senha: '', siape: p.siape, titulacao: p.titulacao, areaAtuacao: p.areaAtuacao, externo: p.externo, instituicaoOrigem: p.instituicaoOrigem ?? '', ativo: p.usuario.ativo }
        : FORM_VAZIO,
    );
    setErros({});
    setAberto(true);
  }

  function aoMudar(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const alvo = e.target;
    const valor = alvo instanceof HTMLInputElement && alvo.type === 'checkbox' ? alvo.checked : alvo.value;
    setForm((f) => ({ ...f, [alvo.name]: valor }));
  }

  async function validar(): Promise<ErrosProfessor> {
    const novos: ErrosProfessor = {};
    if (form.nome.trim().length < 3) novos.nome = 'Informe o nome completo.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) novos.email = 'Informe um e-mail válido.';
    else if (await usuarioService.emailEmUso(form.email, editando?.usuarioId)) novos.email = 'Este e-mail já está em uso.';
    if (!editando && form.senha.length < 3) novos.senha = 'A senha precisa ter pelo menos 3 caracteres.';
    if (!form.siape.trim()) novos.siape = 'Informe o SIAPE.';
    else if (dados?.some((p) => p.siape === form.siape.trim() && p.id !== editando?.id)) novos.siape = 'Já existe um professor com esse SIAPE.';
    if (!form.areaAtuacao.trim()) novos.areaAtuacao = 'Informe a área de atuação.';
    if (form.externo && !form.instituicaoOrigem.trim()) novos.instituicaoOrigem = 'Informe a instituição de origem do membro externo.';
    return novos;
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProcessando(true);
    try {
      const novos = await validar();
      setErros(novos);
      if (Object.keys(novos).length > 0) return;
      const dadosProf = {
        siape: form.siape.trim(),
        titulacao: form.titulacao,
        areaAtuacao: form.areaAtuacao.trim(),
        externo: form.externo,
        instituicaoOrigem: form.externo ? form.instituicaoOrigem.trim() : undefined,
      };
      const nome = form.nome.trim();
      if (editando) {
        const senha = form.senha || editando.usuario.senha;
        await professorService.atualizarComUsuario(editando, { nome, email: form.email, senha, ativo: form.ativo }, dadosProf);
      } else {
        await professorService.criarComUsuario({ nome, email: form.email, senha: form.senha, ativo: form.ativo }, dadosProf);
      }
      setFeedback({ tipo: 'success', texto: editando ? 'Professor atualizado.' : 'Professor cadastrado.' });
      setAberto(false);
      recarregar();
    } catch (err) {
      setFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
    } finally {
      setProcessando(false);
    }
  }

  async function ativar(p: ProfessorDetalhado) {
    setProcessando(true);
    try {
      await usuarioService.atualizar(p.usuarioId, { ativo: true });
      setFeedback({ tipo: 'success', texto: `Acesso de ${p.usuario.nome} liberado.` });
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
      await professorService.excluir(excluindo);
      setFeedback({ tipo: 'success', texto: 'Professor excluído.' });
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
        <h1 className="h4 mb-0">Professores</h1>
        <Button onClick={() => abrir(null)}>Novo professor</Button>
      </div>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <Card>
        <Table
          data={dados}
          vazio="Nenhum professor cadastrado."
          columns={[
            { titulo: 'Nome', render: (p) => p.usuario.nome },
            { titulo: 'E-mail', render: (p) => p.usuario.email },
            { titulo: 'SIAPE', render: (p) => p.siape },
            { titulo: 'Titulação', render: (p) => rotulo(p.titulacao) },
            { titulo: 'Área', render: (p) => p.areaAtuacao },
            { titulo: 'Origem', render: (p) => (p.externo ? `Externo (${p.instituicaoOrigem})` : 'Interno') },
            { titulo: 'Acesso', render: (p) => <Badge variant={p.usuario.ativo ? 'success' : 'secondary'}>{p.usuario.ativo ? 'Ativo' : 'Inativo'}</Badge> },
          ]}
          renderActions={(p) => (
            <div className="d-flex gap-1 justify-content-end">
              {!p.usuario.ativo && <Button size="sm" variant="outline-success" disabled={processando} onClick={() => void ativar(p)}>Ativar</Button>}
              <Button size="sm" variant="outline-primary" onClick={() => abrir(p)}>Editar</Button>
              <Button size="sm" variant="outline-danger" onClick={() => setExcluindo(p)}>Excluir</Button>
            </div>
          )}
        />
      </Card>
      <Modal
        show={aberto}
        size="lg"
        title={editando ? 'Editar professor' : 'Novo professor'}
        onClose={() => setAberto(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="submit" form="form-professor" disabled={processando}>{processando ? 'Salvando...' : 'Salvar'}</Button>
          </>
        }
      >
        <form id="form-professor" onSubmit={salvar} noValidate>
          <div className="row">
            <div className="col-md-6"><Input label="Nome" name="nome" value={form.nome} onChange={aoMudar} error={erros.nome} /></div>
            <div className="col-md-6"><Input label="E-mail" type="email" name="email" value={form.email} onChange={aoMudar} error={erros.email} /></div>
            <div className="col-md-6"><Input label="Senha" type="password" name="senha" value={form.senha} onChange={aoMudar} error={erros.senha} ajuda={editando ? 'Deixe em branco para manter a senha atual.' : undefined} autoComplete="new-password" /></div>
            <div className="col-md-6"><Input label="SIAPE" name="siape" value={form.siape} onChange={aoMudar} error={erros.siape} /></div>
            <div className="col-md-6"><Select label="Titulação" name="titulacao" value={form.titulacao} onChange={aoMudar} options={TITULACOES.map((t) => ({ value: t, label: rotulo(t) }))} /></div>
            <div className="col-md-6"><Input label="Área de atuação" name="areaAtuacao" value={form.areaAtuacao} onChange={aoMudar} error={erros.areaAtuacao} /></div>
          </div>
          <Checkbox label="Membro externo à instituição" name="externo" checked={form.externo} onChange={aoMudar} />
          {form.externo && <Input label="Instituição de origem" name="instituicaoOrigem" value={form.instituicaoOrigem} onChange={aoMudar} error={erros.instituicaoOrigem} />}
          <Checkbox label="Acesso ativo" name="ativo" checked={form.ativo} onChange={aoMudar} />
        </form>
      </Modal>
      <ModalConfirmacao show={excluindo !== null} title="Excluir professor" onConfirm={excluir} onClose={() => setExcluindo(null)} processando={processando} textoConfirmar="Excluir">
        Deseja excluir <strong>{excluindo?.usuario.nome}</strong>? Professores com orientações ou bancas não podem ser excluídos.
      </ModalConfirmacao>
    </>
  );
}
