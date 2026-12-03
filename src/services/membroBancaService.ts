import type { MembroBanca, NovoMembroBanca } from '../models/MembroBanca';
import { criarCrud } from './api';

const crud = criarCrud<MembroBanca, NovoMembroBanca>('membrosBanca');

export const membroBancaService = {
  ...crud,
  listarPorBanca: (bancaId: number) => crud.listar({ bancaId }),
  listarPorProfessor: (professorId: number) => crud.listar({ professorId }),
};
