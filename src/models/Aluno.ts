import type { Curso } from './Curso';
import type { Usuario } from './Usuario';

export interface Aluno {
  id: number;
  usuarioId: number;
  cursoId: number;
  matricula: string;
}

export type NovoAluno = Omit<Aluno, 'id'>;

export interface AlunoDetalhado extends Aluno {
  usuario: Usuario;
  curso: Curso;
}
