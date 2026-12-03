import type { ArquivoTcc, NovoArquivoTcc, TipoArquivo } from '../models/ArquivoTcc';
import type { Tcc } from '../models/Tcc';
import { agoraIso } from '../utils/datas';
import { criarCrud, request } from './api';
import { tccService } from './tccService';

const crud = criarCrud<ArquivoTcc, NovoArquivoTcc>('arquivos');

async function calcularSha256(arquivo: File): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', await arquivo.arrayBuffer());
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface EnvioPdf {
  tcc: Tcc;
  usuarioId: number;
  arquivo: File;
  tipo: TipoArquivo;
  observacao?: string;
}

export const arquivoService = {
  ...crud,
  listarPorTcc: (tccId: number) =>
    request<ArquivoTcc[]>(`/arquivos?tccId=${tccId}&_sort=versao&_order=desc`),
  async enviar({ tcc, usuarioId, arquivo, tipo, observacao }: EnvioPdf): Promise<ArquivoTcc> {
    const anteriores = await crud.listar({ tccId: tcc.id });
    const versao = anteriores.reduce((maior, a) => Math.max(maior, a.versao), 0) + 1;
    const hashSha256 = await calcularSha256(arquivo);
    const criado = await crud.criar({
      tccId: tcc.id,
      enviadoPorId: usuarioId,
      tipo,
      versao,
      nomeOriginal: arquivo.name,
      caminhoStorage: `storage/tcc-${tcc.id}/v${versao}-${arquivo.name}`,
      mimeType: arquivo.type,
      tamanhoBytes: arquivo.size,
      hashSha256,
      enviadoEm: agoraIso(),
      status: 'PENDENTE',
      observacao,
    });
    return criado;
  },
  async decidir(
    arquivo: ArquivoTcc,
    tcc: Tcc,
    aprovado: boolean,
    observacao: string,
  ): Promise<ArquivoTcc> {
    const status = !aprovado ? 'REJEITADO' : arquivo.tipo === 'VERSAO_FINAL' ? 'PUBLICADO' : 'APROVADO_ORIENTADOR';
    const atualizado = await crud.atualizar(arquivo.id, { status, observacao });
    if (aprovado && arquivo.tipo === 'PRE_BANCA' && tcc.status === 'EM_ANDAMENTO') {
      await tccService.atualizar(tcc.id, { status: 'APTO_BANCA' });
    }
    if (aprovado && arquivo.tipo === 'VERSAO_FINAL') {
      await tccService.atualizar(tcc.id, { status: 'CONCLUIDO' });
    }
    return atualizado;
  },
};
