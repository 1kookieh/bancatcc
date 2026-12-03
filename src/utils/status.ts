export type VarianteCor = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'dark';

const CORES: Record<string, VarianteCor> = {
  EM_ANDAMENTO: 'secondary',
  APTO_BANCA: 'info',
  AGENDADO: 'primary',
  APROVADO: 'success',
  APROVADO_COM_RESSALVAS: 'warning',
  REPROVADO: 'danger',
  CONCLUIDO: 'dark',
  SOLICITADA: 'warning',
  CONFIRMADA: 'success',
  REALIZADA: 'dark',
  CANCELADA: 'danger',
  REAGENDADA: 'info',
  PENDENTE: 'warning',
  APROVADO_ORIENTADOR: 'success',
  REJEITADO: 'danger',
  PUBLICADO: 'dark',
  ACEITO: 'success',
  RECUSADO: 'danger',
};

export function varianteDoStatus(status: string): VarianteCor {
  return CORES[status] ?? 'secondary';
}

const ROTULOS: Record<string, string> = {
  HIBRIDA: 'Híbrida',
  CONCLUIDO: 'Concluído',
  APROVADO_COM_RESSALVAS: 'Aprovado com ressalvas',
};

export function rotulo(valor: string): string {
  if (ROTULOS[valor]) return ROTULOS[valor];
  const texto = valor.replace(/_/g, ' ').toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
