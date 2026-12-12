import type { MembroBanca, NovoMembroBanca } from '../models/MembroBanca';
import { agoraIso } from '../utils/datas';
import { criarCrud } from './api';

const crud = criarCrud<MembroBanca, NovoMembroBanca>('membrosBanca');

export const membroBancaService = {
  ...crud,
  listarPorBanca: (bancaId: number) => crud.listar({ bancaId }),
  listarPorProfessor: (professorId: number) => crud.listar({ professorId }),
  responderConvite: (membro: MembroBanca, aceito: boolean) =>
    crud.atualizar(membro.id, { statusConvite: aceito ? 'ACEITO' : 'RECUSADO', respondidoEm: agoraIso() }),
};
