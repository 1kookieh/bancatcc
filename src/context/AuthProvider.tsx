import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { SessaoUsuario } from '../models/Usuario';
import { AuthContext } from './AuthContext';
import { alunoService } from '../services/alunoService';
import { professorService } from '../services/professorService';
import { usuarioService } from '../services/usuarioService';

const CHAVE_SESSAO = 'bancatcc:sessao';

function lerSessaoSalva(): SessaoUsuario | null {
  try {
    const texto = localStorage.getItem(CHAVE_SESSAO) ?? sessionStorage.getItem(CHAVE_SESSAO);
    return texto ? (JSON.parse(texto) as SessaoUsuario) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<SessaoUsuario | null>(lerSessaoSalva);

  const entrar = useCallback(async (email: string, senha: string, lembrar = true) => {
    const { senha: _senha, ...usuario } = await usuarioService.autenticar(email, senha);
    const [aluno, professor] = await Promise.all([
      usuario.perfil === 'ALUNO' ? alunoService.buscarPorUsuario(usuario.id) : undefined,
      usuario.perfil !== 'ALUNO' ? professorService.buscarPorUsuario(usuario.id) : undefined,
    ]);
    const nova: SessaoUsuario = { usuario, alunoId: aluno?.id, professorId: professor?.id };
    (lembrar ? localStorage : sessionStorage).setItem(CHAVE_SESSAO, JSON.stringify(nova));
    setSessao(nova);
    return nova;
  }, []);

  const sair = useCallback(() => {
    localStorage.removeItem(CHAVE_SESSAO);
    sessionStorage.removeItem(CHAVE_SESSAO);
    setSessao(null);
  }, []);

  const valor = useMemo(() => ({ sessao, entrar, sair }), [sessao, entrar, sair]);
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
