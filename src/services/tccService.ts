import type { NovoTcc, Tcc } from '../models/Tcc';
import { criarCrud, request } from './api';

const crud = criarCrud<Tcc, NovoTcc>('tccs');

export const tccService = {
  ...crud,
  /** PUT, porque o PATCH não remove o coorientador quando o campo fica vazio. */
  substituir: (tcc: Tcc, campos: Partial<Tcc>) => {
    const { coorientadorId: _anterior, ...base } = tcc;
    return request<Tcc>(`/tccs/${tcc.id}`, { method: 'PUT', body: JSON.stringify({ ...base, ...campos }) });
  },
  listarPorAluno: (alunoId: number) => crud.listar({ alunoId }),
  listarPorOrientador: (orientadorId: number) => crud.listar({ orientadorId }),
};
