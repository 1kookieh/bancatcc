import type { ResultadoBanca } from './Banca';

export interface CriteriosAvaliacao {
  texto: number;
  metodologia: number;
  apresentacao: number;
  arguicao: number;
}

export const CRITERIOS: { chave: keyof CriteriosAvaliacao; rotulo: string; maximo: number }[] = [
  { chave: 'texto', rotulo: 'Texto e fundamentação', maximo: 3 },
  { chave: 'metodologia', rotulo: 'Metodologia e resultados', maximo: 4 },
  { chave: 'apresentacao', rotulo: 'Apresentação oral', maximo: 2 },
  { chave: 'arguicao', rotulo: 'Arguição', maximo: 1 },
];

export function somarCriterios(c: CriteriosAvaliacao): number {
  return Math.round((c.texto + c.metodologia + c.apresentacao + c.arguicao) * 100) / 100;
}

export interface Avaliacao {
  id: number;
  membroBancaId: number;
  nota: number;
  criterios?: CriteriosAvaliacao;
  parecer: string;
  exigeCorrecoes: boolean;
  registradaEm: string;
}

export type NovaAvaliacao = Omit<Avaliacao, 'id'>;

export const NOTA_MINIMA_APROVACAO = 6;

function calcularMedia(avaliacoes: Pick<Avaliacao, 'nota'>[]): number {
  if (avaliacoes.length === 0) return 0;
  return avaliacoes.reduce((total, a) => total + a.nota, 0) / avaliacoes.length;
}

export function calcularNotaFinal(avaliacoes: Pick<Avaliacao, 'nota'>[]): number {
  return Math.round(calcularMedia(avaliacoes) * 100) / 100;
}

export function calcularResultado(
  avaliacoes: Pick<Avaliacao, 'nota' | 'exigeCorrecoes'>[],
): ResultadoBanca {
  if (calcularMedia(avaliacoes) < NOTA_MINIMA_APROVACAO) return 'REPROVADO';
  if (avaliacoes.some((a) => a.exigeCorrecoes)) return 'APROVADO_COM_RESSALVAS';
  return 'APROVADO';
}
