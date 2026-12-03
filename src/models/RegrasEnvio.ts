import type { ArquivoTcc, TipoArquivo } from './ArquivoTcc';
import type { StatusTcc } from './Tcc';

export function tiposEnvioPermitidos(status: StatusTcc, arquivos: ArquivoTcc[]): TipoArquivo[] {
  if (arquivos.some((a) => a.status === 'PENDENTE')) return [];
  switch (status) {
    case 'EM_ANDAMENTO':
      return ['PRE_BANCA'];
    case 'APROVADO':
      return ['VERSAO_FINAL'];
    case 'APROVADO_COM_RESSALVAS': {
      const corrigidaAprovada = arquivos.some(
        (a) => a.tipo === 'VERSAO_CORRIGIDA' && a.status === 'APROVADO_ORIENTADOR',
      );
      return corrigidaAprovada ? ['VERSAO_FINAL'] : ['VERSAO_CORRIGIDA'];
    }
    default:
      return [];
  }
}
