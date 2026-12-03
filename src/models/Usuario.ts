export type PerfilUsuario = 'ALUNO' | 'PROFESSOR' | 'COORDENADOR';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  senha: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  criadoEm: string;
}

export type NovoUsuario = Omit<Usuario, 'id'>;

export interface SessaoUsuario {
  usuario: Omit<Usuario, 'senha'>;
  alunoId?: number;
  professorId?: number;
}

export const ROTULO_PERFIL: Record<PerfilUsuario, string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Professor',
  COORDENADOR: 'Coordenador',
};
