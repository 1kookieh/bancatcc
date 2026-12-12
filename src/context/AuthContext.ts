import { createContext } from 'react';
import type { SessaoUsuario } from '../models/Usuario';

export interface AuthContextValue {
  sessao: SessaoUsuario | null;
  entrar: (email: string, senha: string, lembrar?: boolean) => Promise<SessaoUsuario>;
  sair: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
