import type { NovoTcc, Tcc } from '../models/Tcc';
import { criarCrud } from './api';

const crud = criarCrud<Tcc, NovoTcc>('tccs');

export const tccService = {
  ...crud,
  listarPorAluno: (alunoId: number) => crud.listar({ alunoId }),
  listarPorOrientador: (orientadorId: number) => crud.listar({ orientadorId }),
};
