import type { Avaliacao, NovaAvaliacao } from '../models/Avaliacao';
import { criarCrud, request } from './api';

const crud = criarCrud<Avaliacao, NovaAvaliacao>('avaliacoes');

export const avaliacaoService = {
  ...crud,
  async listarPorMembros(membroIds: number[]): Promise<Avaliacao[]> {
    if (membroIds.length === 0) return [];
    const consulta = membroIds.map((id) => `membroBancaId=${id}`).join('&');
    return request<Avaliacao[]>(`/avaliacoes?${consulta}`);
  },
};
