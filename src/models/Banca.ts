export type ModalidadeBanca = 'PRESENCIAL' | 'REMOTA' | 'HIBRIDA';
export type StatusBanca = 'SOLICITADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'REAGENDADA';
export type ResultadoBanca = 'APROVADO' | 'APROVADO_COM_RESSALVAS' | 'REPROVADO';

export interface Banca {
  id: number;
  tccId: number;
  salaId: number | null;
  arquivoAvaliadoId: number;
  dataHoraInicio: string;
  duracaoMinutos: number;
  modalidade: ModalidadeBanca;
  linkRemoto?: string;
  status: StatusBanca;
  notaFinal?: number;
  resultado?: ResultadoBanca;
  prazoCorrecoes?: string;
  criadoEm: string;
}

export type NovaBanca = Omit<Banca, 'id' | 'notaFinal' | 'resultado' | 'prazoCorrecoes'>;

export const STATUS_BANCA_ATIVOS: StatusBanca[] = ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA'];
export const MODALIDADES: ModalidadeBanca[] = ['PRESENCIAL', 'REMOTA', 'HIBRIDA'];
export const OPCOES_DURACAO_MINUTOS = [30, 60, 90, 120];

export function usaSala(modalidade: ModalidadeBanca): boolean {
  return modalidade !== 'REMOTA';
}

export function usaLink(modalidade: ModalidadeBanca): boolean {
  return modalidade !== 'PRESENCIAL';
}

export function temSobreposicao(
  inicioA: string,
  duracaoA: number,
  inicioB: string,
  duracaoB: number,
): boolean {
  const aIni = new Date(inicioA).getTime();
  const bIni = new Date(inicioB).getTime();
  const aFim = aIni + duracaoA * 60000;
  const bFim = bIni + duracaoB * 60000;
  return aIni < bFim && bIni < aFim;
}
