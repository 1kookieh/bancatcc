import type { Usuario } from './Usuario';

export type Titulacao = 'ESPECIALISTA' | 'MESTRE' | 'DOUTOR';

export interface Professor {
  id: number;
  usuarioId: number;
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem?: string;
}

export type NovoProfessor = Omit<Professor, 'id'>;

export interface ProfessorDetalhado extends Professor {
  usuario: Usuario;
}

export const TITULACOES: Titulacao[] = ['ESPECIALISTA', 'MESTRE', 'DOUTOR'];
