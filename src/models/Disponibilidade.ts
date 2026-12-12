export interface Disponibilidade {
  id: number;
  professorId: number;
  inicio: string;
  fim: string;
}

export type NovaDisponibilidade = Omit<Disponibilidade, 'id'>;

/** Professor sem intervalos cadastrados é tratado como livre, para a agenda funcionar sem configuração prévia. */
export function livreNoHorario(intervalos: Disponibilidade[], inicio: string, duracaoMinutos: number): boolean {
  if (intervalos.length === 0) return true;
  const ini = new Date(inicio).getTime();
  const fim = ini + duracaoMinutos * 60000;
  return intervalos.some((d) => new Date(d.inicio).getTime() <= ini && new Date(d.fim).getTime() >= fim);
}
