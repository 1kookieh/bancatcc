import type { Aluno, AlunoDetalhado, NovoAluno } from '../models/Aluno';
import { criarCrud, request } from './api';

const crud = criarCrud<Aluno, NovoAluno>('alunos');

export const alunoService = {
  ...crud,
  listarDetalhados: () => request<AlunoDetalhado[]>('/alunos?_expand=usuario&_expand=curso'),
  async buscarPorUsuario(usuarioId: number): Promise<Aluno | undefined> {
    const lista = await crud.listar({ usuarioId });
    return lista[0];
  },
};
