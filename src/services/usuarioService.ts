import type { NovoUsuario, Usuario } from '../models/Usuario';
import { criarCrud, existemRegistros, request, montarQuery } from './api';

const crud = criarCrud<Usuario, NovoUsuario>('usuarios');

const ERRO_COORDENADOR = 'O sistema tem um único coordenador. Não é possível criar outro.';

export const usuarioService = {
  ...crud,
  async criar(dados: NovoUsuario): Promise<Usuario> {
    if (dados.perfil === 'COORDENADOR' && (await existemRegistros('usuarios', { perfil: 'COORDENADOR' }))) {
      throw new Error(ERRO_COORDENADOR);
    }
    return crud.criar(dados);
  },
  async atualizar(id: number, dados: Partial<Usuario>): Promise<Usuario> {
    if (dados.perfil === 'COORDENADOR') {
      const atual = await crud.buscarPorId(id);
      if (atual.perfil !== 'COORDENADOR' && (await existemRegistros('usuarios', { perfil: 'COORDENADOR' }))) {
        throw new Error(ERRO_COORDENADOR);
      }
    }
    return crud.atualizar(id, dados);
  },
  async autenticar(email: string, senha: string): Promise<Usuario> {
    const lista = await request<Usuario[]>(
      `/usuarios${montarQuery({ email: email.trim().toLowerCase(), senha })}`,
    );
    const usuario = lista[0];
    if (!usuario) throw new Error('E-mail ou senha inválidos.');
    if (!usuario.ativo) throw new Error('Acesso inativo. Aguarde a liberação do coordenador.');
    return usuario;
  },
  async emailEmUso(email: string, ignorarId?: number): Promise<boolean> {
    const lista = await crud.listar({ email: email.trim().toLowerCase() });
    return lista.some((u) => u.id !== ignorarId);
  },
};
