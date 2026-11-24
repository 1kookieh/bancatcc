import type { ResultadoBanca } from './Banca';

export interface Avaliacao {
  id: number;
  membroBancaId: number;
  nota: number;
  parecer: string;
  exigeCorrecoes: boolean;
  registradaEm: string;
}

export type NovaAvaliacao = Omit<Avaliacao, 'id'>;

export const NOTA_MINIMA_APROVACAO = 6;

export function calcularNotaFinal(avaliacoes: Pick<Avaliacao, 'nota'>[]): number {
  if (avaliacoes.length === 0) return 0;
  const soma = avaliacoes.reduce((total, a) => total + a.nota, 0);
  return Math.round((soma / avaliacoes.length) * 100) / 100;
}

export function calcularResultado(
  avaliacoes: Pick<Avaliacao, 'nota' | 'exigeCorrecoes'>[],
): ResultadoBanca {
  const notaFinal = calcularNotaFinal(avaliacoes);
  if (notaFinal < NOTA_MINIMA_APROVACAO) return 'REPROVADO';
  if (avaliacoes.some((a) => a.exigeCorrecoes)) return 'APROVADO_COM_RESSALVAS';
  return 'APROVADO';
}
