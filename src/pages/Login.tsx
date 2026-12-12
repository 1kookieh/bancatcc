import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Checkbox from '../components/Checkbox';
import Input from '../components/Input';
import { useAuth } from '../hooks/useAuth';
import { mensagemDeErro } from '../services/api';
import { ROTA_INICIAL } from '../utils/menus';

interface ErrosLogin {
  email?: string;
  senha?: string;
}

const DESTAQUES = ['Envio versionado do PDF', 'Agendamento com checagem de conflitos', 'Avaliação e ata digitais'];

export default function Login() {
  const { sessao, entrar } = useAuth();
  const navegar = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [lembrar, setLembrar] = useState(true);
  const [esqueci, setEsqueci] = useState(false);
  const [erros, setErros] = useState<ErrosLogin>({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (sessao) return <Navigate to={ROTA_INICIAL[sessao.usuario.perfil]} replace />;

  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novosErros: ErrosLogin = {};
    if (!email.trim()) novosErros.email = 'Informe o e-mail.';
    else if (!/^\S+@\S+\.\S+$/.test(email)) novosErros.email = 'E-mail inválido.';
    if (!senha) novosErros.senha = 'Informe a senha.';
    setErros(novosErros);
    setErroGeral('');
    if (Object.keys(novosErros).length > 0) return;
    setEnviando(true);
    try {
      const nova = await entrar(email, senha, lembrar);
      navegar(ROTA_INICIAL[nova.usuario.perfil]);
    } catch (erro) {
      setErroGeral(mensagemDeErro(erro));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login-tela">
      <div className="login-lado">
        <h1 className="h3 fw-bold d-flex align-items-center gap-2 mb-3">
          <i className="bi bi-mortarboard-fill" />
          BancaTCC
        </h1>
        <p className="mb-4 col-lg-8">Agende sua banca de TCC, envie o PDF e acompanhe a avaliação em um só lugar.</p>
        <ul className="list-unstyled small mb-0 d-grid gap-2">
          {DESTAQUES.map((d) => (
            <li key={d}>
              <i className="bi bi-check-circle me-2" />
              {d}
            </li>
          ))}
        </ul>
      </div>
      <div className="login-form">
        <div className="card shadow-sm w-100" style={{ maxWidth: 380 }}>
          <div className="card-body p-4">
            <h2 className="h4 fw-bold mb-1">Entrar</h2>
            <p className="texto-suave small mb-3">Use seu e-mail institucional</p>
            <form onSubmit={aoEnviar} noValidate>
              {erroGeral && <Alert variant="danger">{erroGeral}</Alert>}
              <Input
                label="E-mail"
                type="email"
                name="email"
                value={email}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                placeholder="voce@univ.edu.br"
                error={erros.email}
                autoComplete="username"
              />
              <Input
                label="Senha"
                type="password"
                name="senha"
                value={senha}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setSenha(e.target.value)}
                error={erros.senha}
                autoComplete="current-password"
              />
              <div className="d-flex justify-content-between align-items-start">
                <Checkbox label="Lembrar-me" name="lembrar" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />
                <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setEsqueci(!esqueci)}>
                  Esqueci minha senha
                </button>
              </div>
              {esqueci && <Alert variant="info">A senha é redefinida pelo coordenador do curso. Procure-o para receber uma nova.</Alert>}
              <Button type="submit" className="w-100" disabled={enviando}>
                {enviando ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>
            <p className="text-center mt-3 mb-0 small">
              Primeiro acesso? <Link to="/cadastro">Criar conta de aluno ou professor</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
