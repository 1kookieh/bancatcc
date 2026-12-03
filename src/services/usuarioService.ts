import type { NovoUsuario, Usuario } from '../models/Usuario';
import { criarCrud, request, montarQuery } from './api';

const crud = criarCrud<Usuario, NovoUsuario>('usuarios');

export const usuarioService = {
  ...crud,
  async autenticar(email: string, senha: string): Promise<Usuario> {
    const lista = await request<Usuario[]>(
      `/usuarios${montarQuery({ email: email.trim().toLowerCase(), senha })}`,
    );
    const usuario = lista[0];
    if (!usuario) throw new Error('E-mail ou senha inválidos.');
    if (!usuario.ativo) throw new Error('Usuário inativo. Procure a coordenação.');
    return usuario;
  },
  async emailEmUso(email: string, ignorarId?: number): Promise<boolean> {
    const lista = await crud.listar({ email: email.trim().toLowerCase() });
    return lista.some((u) => u.id !== ignorarId);
  },
};
