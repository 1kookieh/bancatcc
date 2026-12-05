import type { NovaTurma, Turma } from '../models/Turma';
import { criarCrud, existemRegistros } from './api';

const crud = criarCrud<Turma, NovaTurma>('turmas');

export const turmaService = {
  ...crud,
  async excluir(id: number): Promise<void> {
    if (await existemRegistros('alunos', { turmaId: id })) {
      throw new Error('Não é possível excluir: a turma possui alunos.');
    }
    await crud.excluir(id);
  },
};
