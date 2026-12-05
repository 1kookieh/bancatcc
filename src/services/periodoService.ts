import type { NovoPeriodoLetivo, PeriodoLetivo } from '../models/Periodo';
import { criarCrud, existemRegistros } from './api';

const crud = criarCrud<PeriodoLetivo, NovoPeriodoLetivo>('periodos');

export const periodoService = {
  ...crud,
  async excluir(id: number): Promise<void> {
    if (await existemRegistros('tccs', { periodoId: id })) {
      throw new Error('Não é possível excluir: existem TCCs neste período letivo.');
    }
    if (await existemRegistros('turmas', { periodoId: id })) {
      throw new Error('Não é possível excluir: existem turmas neste período letivo.');
    }
    await crud.excluir(id);
  },
};
