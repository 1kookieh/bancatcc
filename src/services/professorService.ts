import type { NovoProfessor, Professor, ProfessorDetalhado } from '../models/Professor';
import { agoraIso } from '../utils/datas';
import { criarCrud, existemRegistros, request } from './api';
import { usuarioService } from './usuarioService';

const crud = criarCrud<Professor, NovoProfessor>('professores');

export interface DadosAcesso {
  nome: string;
  email: string;
  senha: string;
  ativo: boolean;
}

export const professorService = {
  ...crud,
  listarDetalhados: () => request<ProfessorDetalhado[]>('/professores?_expand=usuario'),
  async buscarPorUsuario(usuarioId: number): Promise<Professor | undefined> {
    const lista = await crud.listar({ usuarioId });
    return lista[0];
  },
  async criarComUsuario(acesso: DadosAcesso, dados: Omit<NovoProfessor, 'usuarioId'>) {
    const usuario = await usuarioService.criar({
      ...acesso,
      email: acesso.email.trim().toLowerCase(),
      perfil: 'PROFESSOR',
      criadoEm: agoraIso(),
    });
    try {
      return await crud.criar({ ...dados, usuarioId: usuario.id });
    } catch (erro) {
      await usuarioService.excluir(usuario.id);
      throw erro;
    }
  },
  async atualizarComUsuario(professor: Professor, acesso: DadosAcesso, dados: Omit<NovoProfessor, 'usuarioId'>) {
    await usuarioService.atualizar(professor.usuarioId, {
      ...acesso,
      email: acesso.email.trim().toLowerCase(),
    });
    // PUT, porque o PATCH não remove a instituição de origem quando o professor deixa de ser externo.
    return request<Professor>(`/professores/${professor.id}`, {
      method: 'PUT',
      body: JSON.stringify({ id: professor.id, usuarioId: professor.usuarioId, ...dados }),
    });
  },
  async excluir(professor: Professor): Promise<void> {
    const vinculado =
      (await existemRegistros('tccs', { orientadorId: professor.id })) ||
      (await existemRegistros('tccs', { coorientadorId: professor.id })) ||
      (await existemRegistros('membrosBanca', { professorId: professor.id }));
    if (vinculado) {
      throw new Error('Não é possível excluir: o professor orienta TCCs ou participa de bancas. Desative o acesso.');
    }
    const disponibilidades = await request<{ id: number }[]>(`/disponibilidades?professorId=${professor.id}`);
    for (const d of disponibilidades) {
      await request<void>(`/disponibilidades/${d.id}`, { method: 'DELETE' });
    }
    await crud.excluir(professor.id);
    await usuarioService.excluir(professor.usuarioId);
  },
};
