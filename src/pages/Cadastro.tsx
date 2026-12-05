import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Checkbox from '../components/Checkbox';
import Input from '../components/Input';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { TITULACOES } from '../models/Professor';
import type { Titulacao } from '../models/Professor';
import { mensagemDeErro } from '../services/api';
import { cadastrarAluno, cadastrarProfessor } from '../services/cadastroService';
import { cursoService } from '../services/cursoService';
import { turmaService } from '../services/turmaService';
import { usuarioService } from '../services/usuarioService';
import { ROTA_INICIAL } from '../utils/menus';
import { rotulo } from '../utils/status';

type TipoCadastro = 'ALUNO' | 'PROFESSOR';

interface FormCadastro {
  nome: string;
  email: string;
  senha: string;
  confirmacao: string;
  matricula: string;
  turmaId: string;
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem: string;
}

type ErrosCadastro = Partial<Record<keyof FormCadastro, string>>;

const FORM_VAZIO: FormCadastro = {
  nome: '', email: '', senha: '', confirmacao: '', matricula: '', turmaId: '',
  siape: '', titulacao: 'DOUTOR', areaAtuacao: '', externo: false, instituicaoOrigem: '',
};

export default function Cadastro() {
  const { sessao } = useAuth();
  const { dados, carregando, erro } = useCarregar(async () => {
    const [turmas, cursos] = await Promise.all([turmaService.listar(), cursoService.listar()]);
    return { turmas, cursos };
  }, []);
  const [tipo, setTipo] = useState<TipoCadastro>('ALUNO');
  const [form, setForm] = useState<FormCadastro>(FORM_VAZIO);
  const [erros, setErros] = useState<ErrosCadastro>({});
  const [erroGeral, setErroGeral] = useState('');
  const [concluido, setConcluido] = useState<TipoCadastro | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (sessao) return <Navigate to={ROTA_INICIAL[sessao.usuario.perfil]} replace />;

  function aoMudar(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const alvo = e.target;
    const valor = alvo instanceof HTMLInputElement && alvo.type === 'checkbox' ? alvo.checked : alvo.value;
    setForm((f) => ({ ...f, [alvo.name]: valor }));
  }

  function trocarTipo(novo: TipoCadastro) {
    setTipo(novo);
    setErros({});
    setErroGeral('');
  }

  async function validar(): Promise<ErrosCadastro> {
    const novos: ErrosCadastro = {};
    if (form.nome.trim().length < 3) novos.nome = 'Informe o nome completo.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) novos.email = 'Informe um e-mail válido.';
    else if (await usuarioService.emailEmUso(form.email)) novos.email = 'Este e-mail já está cadastrado.';
    if (form.senha.length < 3) novos.senha = 'A senha precisa ter pelo menos 3 caracteres.';
    if (form.confirmacao !== form.senha) novos.confirmacao = 'As senhas não coincidem.';
    if (tipo === 'ALUNO') {
      if (!form.matricula.trim()) novos.matricula = 'Informe a matrícula.';
      if (!form.turmaId) novos.turmaId = 'Selecione a turma.';
    } else {
      if (!form.siape.trim()) novos.siape = 'Informe o SIAPE.';
      if (!form.areaAtuacao.trim()) novos.areaAtuacao = 'Informe a área de atuação.';
      if (form.externo && !form.instituicaoOrigem.trim()) novos.instituicaoOrigem = 'Informe a instituição de origem.';
    }
    return novos;
  }

  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    setErroGeral('');
    try {
      const novos = await validar();
      setErros(novos);
      if (Object.keys(novos).length > 0) return;
      const base = { nome: form.nome, email: form.email.trim().toLowerCase(), senha: form.senha };
      if (tipo === 'ALUNO') {
        await cadastrarAluno({ ...base, matricula: form.matricula, turmaId: Number(form.turmaId) });
      } else {
        await cadastrarProfessor({
          ...base, siape: form.siape, titulacao: form.titulacao, areaAtuacao: form.areaAtuacao,
          externo: form.externo, instituicaoOrigem: form.instituicaoOrigem,
        });
      }
      setConcluido(tipo);
    } catch (err) {
      setErroGeral(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) return <Spinner />;
  if (erro || !dados) return <div className="container py-5"><Alert variant="danger">{erro}</Alert></div>;

  const nomeCurso = (id: number) => dados.cursos.find((c) => c.id === id)?.codigo ?? '';
  const opcoesTurma = dados.turmas.map((t) => ({ value: t.id, label: `${t.nome} (${nomeCurso(t.cursoId)} - ${t.codigo})` }));

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-9 col-lg-6">
          <h1 className="h3 text-center mb-4">BancaTCC</h1>
          <Card title="Criar conta">
            {concluido ? (
              <>
                <Alert variant="success">
                  {concluido === 'ALUNO'
                    ? 'Cadastro concluído. Você já pode entrar.'
                    : 'Cadastro enviado. O coordenador precisa liberar o seu acesso antes do primeiro login.'}
                </Alert>
                <Link to="/login" className="btn btn-primary w-100">Ir para o login</Link>
              </>
            ) : (
              <form onSubmit={aoEnviar} noValidate>
                <div className="btn-group w-100 mb-3" role="group">
                  <Button variant={tipo === 'ALUNO' ? 'primary' : 'outline-primary'} onClick={() => trocarTipo('ALUNO')}>Sou aluno</Button>
                  <Button variant={tipo === 'PROFESSOR' ? 'primary' : 'outline-primary'} onClick={() => trocarTipo('PROFESSOR')}>Sou professor</Button>
                </div>
                {erroGeral && <Alert variant="danger">{erroGeral}</Alert>}
                <Input label="Nome completo" name="nome" value={form.nome} onChange={aoMudar} error={erros.nome} />
                <Input label="E-mail" type="email" name="email" value={form.email} onChange={aoMudar} error={erros.email} autoComplete="username" />
                <div className="row">
                  <div className="col-md-6"><Input label="Senha" type="password" name="senha" value={form.senha} onChange={aoMudar} error={erros.senha} autoComplete="new-password" /></div>
                  <div className="col-md-6"><Input label="Confirmar senha" type="password" name="confirmacao" value={form.confirmacao} onChange={aoMudar} error={erros.confirmacao} autoComplete="new-password" /></div>
                </div>
                {tipo === 'ALUNO' ? (
                  <>
                    <Input label="Matrícula" name="matricula" value={form.matricula} onChange={aoMudar} error={erros.matricula} />
                    <Select label="Turma" name="turmaId" value={form.turmaId} onChange={aoMudar} placeholder="Selecione..." options={opcoesTurma} error={erros.turmaId}
                      ajuda={opcoesTurma.length === 0 ? 'Nenhuma turma cadastrada. Procure a coordenação.' : undefined} />
                  </>
                ) : (
                  <>
                    <div className="row">
                      <div className="col-md-6"><Input label="SIAPE" name="siape" value={form.siape} onChange={aoMudar} error={erros.siape} /></div>
                      <div className="col-md-6"><Select label="Titulação" name="titulacao" value={form.titulacao} onChange={aoMudar} options={TITULACOES.map((t) => ({ value: t, label: rotulo(t) }))} /></div>
                    </div>
                    <Input label="Área de atuação" name="areaAtuacao" value={form.areaAtuacao} onChange={aoMudar} error={erros.areaAtuacao} />
                    <Checkbox label="Membro externo à instituição" name="externo" checked={form.externo} onChange={aoMudar} />
                    {form.externo && <Input label="Instituição de origem" name="instituicaoOrigem" value={form.instituicaoOrigem} onChange={aoMudar} error={erros.instituicaoOrigem} />}
                  </>
                )}
                <Button type="submit" className="w-100" disabled={enviando}>{enviando ? 'Enviando...' : 'Cadastrar'}</Button>
                <p className="text-center mt-3 mb-0 small">Já tem conta? <Link to="/login">Entrar</Link></p>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
