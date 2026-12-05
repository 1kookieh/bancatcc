import type { Aluno, AlunoDetalhado, NovoAluno } from '../models/Aluno';
import { agoraIso } from '../utils/datas';
import { criarCrud, request } from './api';
import { usuarioService } from './usuarioService';

const crud = criarCrud<Aluno, NovoAluno>('alunos');

export interface DadosAcessoAluno {
  nome: string;
  email: string;
  senha: string;
}

export const alunoService = {
  ...crud,
  listarDetalhados: () => request<AlunoDetalhado[]>('/alunos?_expand=usuario&_expand=curso&_expand=turma'),
  async buscarPorUsuario(usuarioId: number): Promise<Aluno | undefined> {
    const lista = await crud.listar({ usuarioId });
    return lista[0];
  },
  async matriculaEmUso(matricula: string): Promise<boolean> {
    const lista = await crud.listar({ matricula: matricula.trim() });
    return lista.length > 0;
  },
  async criarComUsuario(acesso: DadosAcessoAluno, dados: Omit<NovoAluno, 'usuarioId'>) {
    const usuario = await usuarioService.criar({
      ...acesso,
      email: acesso.email.trim().toLowerCase(),
      perfil: 'ALUNO',
      ativo: true,
      criadoEm: agoraIso(),
    });
    return crud.criar({ ...dados, usuarioId: usuario.id });
  },
};
