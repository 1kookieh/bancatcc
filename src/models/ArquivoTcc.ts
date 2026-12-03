export type TipoArquivo = 'PRE_BANCA' | 'VERSAO_CORRIGIDA' | 'VERSAO_FINAL';
export type StatusArquivo = 'PENDENTE' | 'APROVADO_ORIENTADOR' | 'REJEITADO' | 'PUBLICADO';

export interface ArquivoTcc {
  id: number;
  tccId: number;
  enviadoPorId: number;
  tipo: TipoArquivo;
  versao: number;
  nomeOriginal: string;
  caminhoStorage: string;
  mimeType: string;
  tamanhoBytes: number;
  hashSha256: string;
  enviadoEm: string;
  status: StatusArquivo;
  observacao?: string;
}

export type NovoArquivoTcc = Omit<ArquivoTcc, 'id'>;

export const TAMANHO_MAXIMO_BYTES = 20 * 1024 * 1024;

export const ROTULO_TIPO_ARQUIVO: Record<TipoArquivo, string> = {
  PRE_BANCA: 'Pré-banca',
  VERSAO_CORRIGIDA: 'Versão corrigida',
  VERSAO_FINAL: 'Versão final',
};

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validarPdf(arquivo: File | null): string | null {
  if (!arquivo) return 'Selecione um arquivo PDF.';
  const extensaoPdf = arquivo.name.toLowerCase().endsWith('.pdf');
  if (arquivo.type !== 'application/pdf' || !extensaoPdf) {
    return `O arquivo "${arquivo.name}" não é um PDF. Envie somente arquivos .pdf.`;
  }
  if (arquivo.size === 0) return 'O arquivo está vazio.';
  if (arquivo.size > TAMANHO_MAXIMO_BYTES) {
    return `O arquivo tem ${formatarTamanho(arquivo.size)} e o limite é 20 MB.`;
  }
  return null;
}
