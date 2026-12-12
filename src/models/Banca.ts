export type ModalidadeBanca = 'PRESENCIAL' | 'REMOTA' | 'HIBRIDA';
export type StatusBanca = 'SOLICITADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'REAGENDADA';
export type ResultadoBanca = 'APROVADO' | 'APROVADO_COM_RESSALVAS' | 'REPROVADO';

export interface Banca {
  id: number;
  tccId: number;
  salaId?: number; // omitido quando a banca é remota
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

export function idsEmConflitoDeSala(bancas: Pick<Banca, 'id' | 'salaId' | 'status' | 'dataHoraInicio' | 'duracaoMinutos'>[]): Set<number> {
  const ativas = bancas.filter((b) => b.salaId && STATUS_BANCA_ATIVOS.includes(b.status));
  const ids = new Set<number>();
  ativas.forEach((a, i) =>
    ativas.slice(i + 1).forEach((b) => {
      if (a.salaId === b.salaId && temSobreposicao(a.dataHoraInicio, a.duracaoMinutos, b.dataHoraInicio, b.duracaoMinutos)) {
        ids.add(a.id);
        ids.add(b.id);
      }
    }),
  );
  return ids;
}
