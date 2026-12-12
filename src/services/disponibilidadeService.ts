import type { Disponibilidade, NovaDisponibilidade } from '../models/Disponibilidade';
import { criarCrud, request } from './api';

const crud = criarCrud<Disponibilidade, NovaDisponibilidade>('disponibilidades');

export const disponibilidadeService = {
  ...crud,
  listarPorProfessor: (professorId: number) =>
    request<Disponibilidade[]>(`/disponibilidades?professorId=${professorId}&_sort=inicio&_order=asc`),
};
