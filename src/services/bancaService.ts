import { calcularNotaFinal, calcularResultado } from '../models/Avaliacao';
import type { NovaAvaliacao } from '../models/Avaliacao';
import { STATUS_BANCA_ATIVOS, temSobreposicao, usaLink, usaSala } from '../models/Banca';
import type { Banca, ModalidadeBanca, NovaBanca } from '../models/Banca';
import type { MembroBanca, PapelMembro } from '../models/MembroBanca';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { agoraIso, formatarDataHora, paraDataIso, somarDias } from '../utils/datas';
import { criarCrud, request } from './api';
import { avaliacaoService } from './avaliacaoService';
import { membroBancaService } from './membroBancaService';
import { tccService } from './tccService';

const crud = criarCrud<Banca, NovaBanca>('bancas');
/** O JSON Server apaga documentos com chave estrangeira nula, então salaId só vai quando existe. */
const comSala = (d: { modalidade: ModalidadeBanca; salaId?: number }) =>
  usaSala(d.modalidade) && d.salaId ? { salaId: d.salaId } : {};
const EXPANDIR = '_expand=tcc&_expand=sala&_embed=membrosBanca';

export interface BancaDetalhada extends Banca {
  tcc: Tcc;
  sala?: Sala;
  membrosBanca: MembroBanca[];
}

export interface AgendamentoBanca {
  dataHoraInicio: string;
  duracaoMinutos: number;
  modalidade: ModalidadeBanca;
  salaId?: number;
  linkRemoto?: string;
}

export interface SolicitacaoBanca {
  banca: NovaBanca;
  membros: { professorId: number; papel: PapelMembro }[];
}

export const bancaService = {
  ...crud,
  listarDetalhadas: () => request<BancaDetalhada[]>(`/bancas?${EXPANDIR}&_sort=dataHoraInicio&_order=asc`),
  buscarDetalhada: (id: number) => request<BancaDetalhada>(`/bancas/${id}?${EXPANDIR}`),

  async buscarConflitoSala(salaId: number, inicio: string, duracao: number, ignorarId?: number) {
    const lista = await crud.listar({ salaId });
    return lista.find(
      (b) =>
        b.id !== ignorarId &&
        STATUS_BANCA_ATIVOS.includes(b.status) &&
        temSobreposicao(b.dataHoraInicio, b.duracaoMinutos, inicio, duracao),
    );
  },

  async validarAgendamento(dados: AgendamentoBanca, ignorarId?: number): Promise<void> {
    if (usaSala(dados.modalidade) && !dados.salaId) throw new Error('Informe a sala da banca.');
    if (usaLink(dados.modalidade) && !dados.linkRemoto) throw new Error('Informe o link da banca.');
    if (dados.salaId && usaSala(dados.modalidade)) {
      const conflito = await this.buscarConflitoSala(dados.salaId, dados.dataHoraInicio, dados.duracaoMinutos, ignorarId);
      if (conflito) {
        throw new Error(
          `Conflito de sala: já existe a banca #${conflito.id} em ${formatarDataHora(conflito.dataHoraInicio)} nessa sala.`,
        );
      }
    }
  },

  async solicitar({ banca, membros }: SolicitacaoBanca): Promise<Banca> {
    const tcc = await tccService.buscarPorId(banca.tccId);
    if (tcc.status !== 'APTO_BANCA') throw new Error('Só é possível solicitar banca para um TCC apto.');
    const professores = membros.map((m) => m.professorId);
    if (new Set(professores).size !== professores.length) throw new Error('Um professor não pode ocupar dois papéis na mesma banca.');
    await this.validarAgendamento(banca);
    const { salaId: _sala, ...resto } = banca;
    const criada = await crud.criar({ ...resto, ...comSala(banca) });
    for (const m of membros) {
      await membroBancaService.criar({ bancaId: criada.id, professorId: m.professorId, papel: m.papel, statusConvite: 'PENDENTE' });
    }
    await tccService.atualizar(banca.tccId, { status: 'AGENDADO' });
    return criada;
  },

  confirmar: (banca: Banca) => crud.atualizar(banca.id, { status: 'CONFIRMADA' }),

  async reagendar(banca: Banca, dados: AgendamentoBanca): Promise<Banca> {
    await this.validarAgendamento(dados, banca.id);
    // PUT, porque o PATCH não remove sala ou link que deixaram de valer.
    const { salaId: _sala, linkRemoto: _link, ...base } = banca;
    const { salaId: _nova, ...agendamento } = dados;
    return request<Banca>(`/bancas/${banca.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...base, ...agendamento, ...comSala(dados), status: 'REAGENDADA' }),
    });
  },

  async cancelar(banca: Banca): Promise<Banca> {
    const atualizada = await crud.atualizar(banca.id, { status: 'CANCELADA' });
    await tccService.atualizar(banca.tccId, { status: 'APTO_BANCA' });
    return atualizada;
  },

  async registrarAvaliacao(
    membro: MembroBanca,
    dados: Pick<NovaAvaliacao, 'nota' | 'parecer' | 'exigeCorrecoes'>,
  ): Promise<void> {
    if (membro.papel === 'SUPLENTE') throw new Error('O suplente não registra avaliação.');
    const banca = await crud.buscarPorId(membro.bancaId);
    if (banca.status !== 'CONFIRMADA') {
      throw new Error('A banca precisa estar confirmada para receber avaliações.');
    }
    const existentes = await avaliacaoService.listar({ membroBancaId: membro.id });
    if (existentes.length > 0) throw new Error('Você já registrou a avaliação desta banca.');
    await membroBancaService.atualizar(membro.id, { statusConvite: 'ACEITO', respondidoEm: agoraIso() });
    await avaliacaoService.criar({ membroBancaId: membro.id, ...dados, registradaEm: agoraIso() });
    await this.finalizarSeCompleta(banca);
  },

  async finalizarSeCompleta(banca: Banca): Promise<void> {
    const membros = await membroBancaService.listarPorBanca(banca.id);
    const titulares = membros.filter((m) => m.papel !== 'SUPLENTE');
    const avaliacoes = await avaliacaoService.listarPorMembros(titulares.map((m) => m.id));
    if (avaliacoes.length < titulares.length) return;
    const notaFinal = calcularNotaFinal(avaliacoes);
    const resultado = calcularResultado(avaliacoes);
    await crud.atualizar(banca.id, {
      status: 'REALIZADA',
      notaFinal,
      resultado,
      prazoCorrecoes: resultado === 'APROVADO_COM_RESSALVAS' ? paraDataIso(somarDias(new Date(), 30)) : undefined,
    });
    await tccService.atualizar(banca.tccId, { status: resultado });
  },
};
