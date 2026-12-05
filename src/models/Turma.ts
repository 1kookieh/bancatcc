export interface Turma {
  id: number;
  cursoId: number;
  periodoId: number;
  codigo: string;
  nome: string;
}

export type NovaTurma = Omit<Turma, 'id'>;
