import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import { useAuth } from '../hooks/useAuth';
import { mensagemDeErro } from '../services/api';
import { ROTA_INICIAL } from '../utils/menus';

interface ErrosLogin {
  email?: string;
  senha?: string;
}

export default function Login() {
  const { sessao, entrar } = useAuth();
  const navegar = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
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
      const nova = await entrar(email, senha);
      navegar(ROTA_INICIAL[nova.usuario.perfil]);
    } catch (erro) {
      setErroGeral(mensagemDeErro(erro));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-8 col-lg-5">
          <h1 className="h3 text-center mb-4">BancaTCC</h1>
          <Card>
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
              <Button type="submit" className="w-100" disabled={enviando}>
                {enviando ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>
            <p className="text-center mt-3 mb-0 small">Primeiro acesso? <Link to="/cadastro">Criar conta de aluno ou professor</Link></p>
          </Card>
        </div>
      </div>
    </div>
  );
}
