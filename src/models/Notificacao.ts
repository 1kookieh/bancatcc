export type TipoNotificacao = 'CONVITE' | 'AGENDAMENTO' | 'LEMBRETE' | 'ENVIO_ARQUIVO' | 'RESULTADO';

export interface Notificacao {
  id: number;
  usuarioId: number;
  bancaId?: number;
  tipo: TipoNotificacao;
  mensagem: string;
  lida: boolean;
  enviadaEm: string;
}

export type NovaNotificacao = Omit<Notificacao, 'id'>;

export const ICONE_NOTIFICACAO: Record<TipoNotificacao, string> = {
  CONVITE: 'bi-envelope-paper',
  AGENDAMENTO: 'bi-calendar-event',
  LEMBRETE: 'bi-alarm',
  ENVIO_ARQUIVO: 'bi-file-earmark-pdf',
  RESULTADO: 'bi-patch-check',
};
