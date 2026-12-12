import { calcularNotaFinal, calcularResultado } from '../models/Avaliacao';
import type { NovaAvaliacao } from '../models/Avaliacao';
import { STATUS_BANCA_ATIVOS, temSobreposicao, usaLink, usaSala } from '../models/Banca';
import type { Banca, ModalidadeBanca, NovaBanca } from '../models/Banca';
import type { MembroBanca, PapelMembro, StatusConvite } from '../models/MembroBanca';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { agoraIso, formatarDataHora, paraDataIso, somarDias } from '../utils/datas';
import { criarCrud, request } from './api';
import { notificacaoService } from './notificacaoService';
import { periodoService } from './periodoService';
import { avaliacaoService } from './avaliacaoService';
import { membroBancaService } from './membroBancaService';
import { tccService } from './tccService';

const crud = criarCrud<Banca, NovaBanca>('bancas');
/** Chave estrangeira nula quebra as exclusões no JSON Server 0.17, então salaId só vai quando existe. */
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
  membros: { professorId: number; papel: PapelMembro; statusConvite?: StatusConvite }[];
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

  async buscarConflitoProfessor(professorIds: number[], inicio: string, duracao: number, ignorarId?: number) {
    const bancas = await request<(Banca & { membrosBanca: MembroBanca[] })[]>('/bancas?_embed=membrosBanca');
    return bancas.find(
      (b) =>
        b.id !== ignorarId &&
        STATUS_BANCA_ATIVOS.includes(b.status) &&
        b.membrosBanca.some((m) => professorIds.includes(m.professorId) && m.statusConvite !== 'RECUSADO') &&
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
    const periodo = await periodoService.buscarPorId(tcc.periodoId);
    const dia = banca.dataHoraInicio.slice(0, 10);
    if (dia < periodo.inicioAgendamento || dia > periodo.fimAgendamento) {
      throw new Error('A data escolhida está fora da janela de agendamento do período letivo.');
    }
    const ocupado = await this.buscarConflitoProfessor(professores, banca.dataHoraInicio, banca.duracaoMinutos);
    if (ocupado) {
      throw new Error(`Conflito de agenda: um dos professores já participa da banca #${ocupado.id} nesse horário.`);
    }
    await this.validarAgendamento(banca);
    const { salaId: _sala, ...resto } = banca;
    const criada = await crud.criar({ ...resto, ...comSala(banca) });
    for (const m of membros) {
      await membroBancaService.criar({ bancaId: criada.id, professorId: m.professorId, papel: m.papel, statusConvite: m.statusConvite ?? 'PENDENTE' });
    }
    await tccService.atualizar(banca.tccId, { status: 'AGENDADO' });
    const quando = formatarDataHora(banca.dataHoraInicio);
    const convidados = await Promise.all(
      membros.filter((m) => (m.statusConvite ?? 'PENDENTE') === 'PENDENTE').map((m) => notificacaoService.usuarioDoProfessor(m.professorId)),
    );
    await notificacaoService.notificar(convidados, 'CONVITE', `Convite para compor a banca de "${tcc.titulo}" em ${quando}.`, criada.id);
    await notificacaoService.notificar(
      await notificacaoService.usuariosCoordenadores(),
      'AGENDAMENTO',
      `Nova solicitação de banca para "${tcc.titulo}" em ${quando}.`,
      criada.id,
    );
    return criada;
  },

  async avisarEnvolvidos(banca: Banca, mensagem: string): Promise<void> {
    const [tcc, membros] = await Promise.all([tccService.buscarPorId(banca.tccId), membroBancaService.listarPorBanca(banca.id)]);
    const usuarios = [
      await notificacaoService.usuarioDoAluno(tcc),
      ...(await notificacaoService.usuariosDosProfessores(membros.map((m) => m.professorId))),
    ];
    await notificacaoService.notificar(usuarios, 'AGENDAMENTO', mensagem.replace('{titulo}', tcc.titulo), banca.id);
  },

  async confirmar(banca: Banca): Promise<Banca> {
    const atualizada = await crud.atualizar(banca.id, { status: 'CONFIRMADA' });
    await this.avisarEnvolvidos(banca, `A banca de "{titulo}" foi confirmada para ${formatarDataHora(banca.dataHoraInicio)}.`);
    return atualizada;
  },

  async reagendar(banca: Banca, dados: AgendamentoBanca): Promise<Banca> {
    await this.validarAgendamento(dados, banca.id);
    // PUT, porque o PATCH não remove sala ou link que deixaram de valer.
    const { salaId: _sala, linkRemoto: _link, ...base } = banca;
    const { salaId: _nova, ...agendamento } = dados;
    const atualizada = await request<Banca>(`/bancas/${banca.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...base, ...agendamento, ...comSala(dados), status: 'REAGENDADA' }),
    });
    await this.avisarEnvolvidos(banca, `A banca de "{titulo}" foi reagendada para ${formatarDataHora(dados.dataHoraInicio)}.`);
    return atualizada;
  },

  async cancelar(banca: Banca): Promise<Banca> {
    const atualizada = await crud.atualizar(banca.id, { status: 'CANCELADA' });
    await tccService.atualizar(banca.tccId, { status: 'APTO_BANCA' });
    await this.avisarEnvolvidos(banca, 'A banca de "{titulo}" foi cancelada.');
    return atualizada;
  },

  async registrarAvaliacao(
    membro: MembroBanca,
    dados: Pick<NovaAvaliacao, 'nota' | 'parecer' | 'exigeCorrecoes' | 'criterios'>,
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
    const tcc = await tccService.atualizar(banca.tccId, { status: resultado });
    await notificacaoService.notificar(
      [await notificacaoService.usuarioDoAluno(tcc)],
      'RESULTADO',
      `Resultado da banca de "${tcc.titulo}": nota final ${notaFinal.toFixed(2)}, ${resultado.toLowerCase().replace(/_/g, ' ')}.`,
      banca.id,
    );
  },

  async responderConvite(membro: MembroBanca, aceito: boolean): Promise<void> {
    await membroBancaService.responderConvite(membro, aceito);
    const banca = await crud.buscarPorId(membro.bancaId);
    const tcc = await tccService.buscarPorId(banca.tccId);
    const professor = await notificacaoService.usuarioDoProfessor(membro.professorId);
    const quem = (await request<{ nome: string }>(`/usuarios/${professor}`)).nome;
    await notificacaoService.notificar(
      [await notificacaoService.usuarioDoAluno(tcc), ...(await notificacaoService.usuariosCoordenadores())],
      'CONVITE',
      `${quem} ${aceito ? 'aceitou' : 'recusou'} o convite para a banca de "${tcc.titulo}".`,
      banca.id,
    );
  },
};
