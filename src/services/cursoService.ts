import type { Curso, NovoCurso } from '../models/Curso';
import { criarCrud, existemRegistros } from './api';

const crud = criarCrud<Curso, NovoCurso>('cursos');

export const cursoService = {
  ...crud,
  async excluir(id: number): Promise<void> {
    if ((await existemRegistros('turmas', { cursoId: id })) || (await existemRegistros('alunos', { cursoId: id }))) {
      throw new Error('Não é possível excluir: o curso possui turmas ou alunos.');
    }
    await crud.excluir(id);
  },
};
