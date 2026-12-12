import type { NovaNotificacao, Notificacao, TipoNotificacao } from '../models/Notificacao';
import type { Tcc } from '../models/Tcc';
import { agoraIso } from '../utils/datas';
import { alunoService } from './alunoService';
import { criarCrud, request } from './api';
import { professorService } from './professorService';
import { usuarioService } from './usuarioService';

const crud = criarCrud<Notificacao, NovaNotificacao>('notificacoes');

export const notificacaoService = {
  ...crud,
  listarPorUsuario: (usuarioId: number) =>
    request<Notificacao[]>(`/notificacoes?usuarioId=${usuarioId}&_sort=enviadaEm&_order=desc`),
  async contarNaoLidas(usuarioId: number): Promise<number> {
    const lista = await crud.listar({ usuarioId, lida: false });
    return lista.length;
  },
  async notificar(usuarioIds: number[], tipo: TipoNotificacao, mensagem: string, bancaId?: number): Promise<void> {
    for (const usuarioId of new Set(usuarioIds)) {
      await crud.criar({ usuarioId, tipo, mensagem, lida: false, enviadaEm: agoraIso(), ...(bancaId ? { bancaId } : {}) });
    }
  },
  async marcarTodasLidas(usuarioId: number): Promise<void> {
    const pendentes = await crud.listar({ usuarioId, lida: false });
    for (const n of pendentes) await crud.atualizar(n.id, { lida: true });
  },

  async usuarioDoAluno(tcc: Tcc): Promise<number> {
    return (await alunoService.buscarPorId(tcc.alunoId)).usuarioId;
  },
  async usuarioDoProfessor(professorId: number): Promise<number> {
    return (await professorService.buscarPorId(professorId)).usuarioId;
  },
  async usuariosDosProfessores(professorIds: number[]): Promise<number[]> {
    return Promise.all(professorIds.map((id) => this.usuarioDoProfessor(id)));
  },
  async usuariosCoordenadores(): Promise<number[]> {
    return (await usuarioService.listar({ perfil: 'COORDENADOR' })).map((u) => u.id);
  },
};
