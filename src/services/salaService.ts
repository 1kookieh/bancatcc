import type { NovaSala, Sala } from '../models/Sala';
import { criarCrud, existemRegistros } from './api';

const crud = criarCrud<Sala, NovaSala>('salas');

export const salaService = {
  ...crud,
  async excluir(id: number): Promise<void> {
    if (await existemRegistros('bancas', { salaId: id })) {
      throw new Error('Não é possível excluir: a sala possui bancas associadas.');
    }
    await crud.excluir(id);
  },
};
