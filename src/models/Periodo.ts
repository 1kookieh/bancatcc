export interface PeriodoLetivo {
  id: number;
  descricao: string;
  inicioAgendamento: string;
  fimAgendamento: string;
  prazoEnvioPreBanca: string;
  prazoEnvioVersaoFinal: string;
}

export type NovoPeriodoLetivo = Omit<PeriodoLetivo, 'id'>;

export function periodoValido(p: Omit<PeriodoLetivo, 'id' | 'descricao'>): string | null {
  if (p.fimAgendamento < p.inicioAgendamento) {
    return 'O fim do agendamento não pode ser anterior ao início.';
  }
  if (p.prazoEnvioPreBanca < p.inicioAgendamento) {
    return 'O prazo da pré-banca deve ser igual ou posterior ao início do agendamento.';
  }
  if (p.prazoEnvioVersaoFinal < p.prazoEnvioPreBanca) {
    return 'O prazo da versão final deve ser posterior ao prazo da pré-banca.';
  }
  return null;
}
