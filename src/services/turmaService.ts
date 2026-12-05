import type { NovaTurma, Turma } from '../models/Turma';
import { criarCrud, existemRegistros } from './api';

const crud = criarCrud<Turma, NovaTurma>('turmas');

export const turmaService = {
  ...crud,
  async atualizar(id: number, dados: Partial<Turma>): Promise<Turma> {
    const atual = await crud.buscarPorId(id);
    const mudouVinculo = (dados.cursoId ?? atual.cursoId) !== atual.cursoId || (dados.periodoId ?? atual.periodoId) !== atual.periodoId;
    if (mudouVinculo && (await existemRegistros('alunos', { turmaId: id }))) {
      throw new Error('Não é possível trocar o curso ou o período de uma turma que já tem alunos.');
    }
    return crud.atualizar(id, dados);
  },
  async excluir(id: number): Promise<void> {
    if (await existemRegistros('alunos', { turmaId: id })) {
      throw new Error('Não é possível excluir: a turma possui alunos.');
    }
    await crud.excluir(id);
  },
};
