import type { Aluno, AlunoDetalhado, NovoAluno } from '../models/Aluno';
import { agoraIso } from '../utils/datas';
import { criarCrud, request } from './api';
import { usuarioService } from './usuarioService';

const crud = criarCrud<Aluno, NovoAluno>('alunos');

export interface DadosAcessoAluno {
  nome: string;
  email: string;
  senha: string;
}

export const alunoService = {
  ...crud,
  listarDetalhados: () => request<AlunoDetalhado[]>('/alunos?_expand=usuario&_expand=curso&_expand=turma'),
  async buscarPorUsuario(usuarioId: number): Promise<Aluno | undefined> {
    const lista = await crud.listar({ usuarioId });
    return lista[0];
  },
  async criarComUsuario(acesso: DadosAcessoAluno, dados: Omit<NovoAluno, 'usuarioId'>) {
    const usuario = await usuarioService.criar({
      ...acesso,
      email: acesso.email.trim().toLowerCase(),
      perfil: 'ALUNO',
      ativo: true,
      criadoEm: agoraIso(),
    });
    try {
      return await crud.criar({ ...dados, usuarioId: usuario.id });
    } catch (erro) {
      await usuarioService.excluir(usuario.id);
      throw erro;
    }
  },
};
