import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { livreNoHorario } from '../models/Disponibilidade';
import { MODALIDADES, OPCOES_DURACAO_MINUTOS, STATUS_BANCA_ATIVOS, temSobreposicao, usaLink, usaSala } from '../models/Banca';
import type { ModalidadeBanca } from '../models/Banca';
import { mensagemDeErro } from '../services/api';
import { arquivoService } from '../services/arquivoService';
import { bancaService } from '../services/bancaService';
import { disponibilidadeService } from '../services/disponibilidadeService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { agoraIso, formatarData, paraDataIso, parseData, somarDias } from '../utils/datas';
import { rotulo } from '../utils/status';

const HORARIOS = ['08:00', '10:00', '14:00', '16:00'];
const DIAS_POR_SEMANA = 5;

interface FormBanca {
  presidenteId: string;
  avaliador1Id: string;
  avaliador2Id: string;
  suplenteId: string;
  duracaoMinutos: string;
  modalidade: ModalidadeBanca;
  salaId: string;
  linkRemoto: string;
  horario: string;
}

type ErrosBanca = Partial<Record<keyof FormBanca, string>>;

const FORM_INICIAL: FormBanca = {
  presidenteId: '',
  avaliador1Id: '',
  avaliador2Id: '',
  suplenteId: '',
  duracaoMinutos: '90',
  modalidade: 'PRESENCIAL',
  salaId: '',
  linkRemoto: '',
  horario: '',
};

function ehFimDeSemana(d: Date): boolean {
  return d.getDay() === 0 || d.getDay() === 6;
}

function diasDaSemana(primeiro: Date, semana: number): string[] {
  let atual = somarDias(primeiro, semana * 7);
  const dias: string[] = [];
  while (dias.length < DIAS_POR_SEMANA) {
    if (!ehFimDeSemana(atual)) dias.push(paraDataIso(atual));
    atual = somarDias(atual, 1);
  }
  return dias;
}

function nomeDoDia(dia: string): string {
  return parseData(dia).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

function diaDaSemana(dia: string): string {
  const nome = parseData(dia).toLocaleDateString('pt-BR', { weekday: 'long' });
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

function intervaloTexto(inicio: string, duracao: number): string {
  const fim = new Date(new Date(inicio).getTime() + duracao * 60000);
  const hora = (d: Date) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return `${hora(new Date(inicio))}–${hora(fim)}`;
}

export default function SolicitarBanca() {
  const { sessao } = useAuth();
  const navegar = useNavigate();
  const alunoId = sessao?.alunoId ?? 0;
  const { dados, carregando, erro } = useCarregar(async () => {
    const [tcc] = await tccService.listarPorAluno(alunoId);
    const [professores, salas, disponibilidades, bancas] = await Promise.all([
      professorService.listarDetalhados(),
      salaService.listar(),
      disponibilidadeService.listar(),
      bancaService.listarDetalhadas(),
    ]);
    const arquivos = tcc ? await arquivoService.listarPorTcc(tcc.id) : [];
    const aprovado = arquivos.find((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR');
    const periodo = tcc ? await periodoService.buscarPorId(tcc.periodoId) : undefined;
    return { tcc, professores, salas, disponibilidades, bancas, arquivo: aprovado ?? null, periodo };
  }, [alunoId]);
  const [form, setForm] = useState<FormBanca>(FORM_INICIAL);
  const [semana, setSemana] = useState(0);
  const [agora] = useState(() => new Date());
  const [erros, setErros] = useState<ErrosBanca>({});
  const [erroEnvio, setErroEnvio] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;
  if (!dados.tcc || !dados.periodo) {
    return (
      <Alert variant="warning">
        Cadastre o TCC primeiro. <Link to="/aluno/tcc">Cadastrar TCC</Link>
      </Alert>
    );
  }
  const { tcc, periodo, arquivo, professores, salas, disponibilidades, bancas } = dados;
  if (tcc.status !== 'APTO_BANCA' || !arquivo) {
    return <Alert variant="info">A banca só pode ser solicitada depois que o orientador aprova o PDF da pré-banca.</Alert>;
  }
  const arquivoId = arquivo.id;
  const presidenteId = form.presidenteId || String(tcc.orientadorId);
  const duracao = Number(form.duracaoMinutos);
  const escolhidos = [presidenteId, form.avaliador1Id, form.avaliador2Id, form.suplenteId].filter(Boolean).map(Number);
  const nomeDe = (id: string) => professores.find((p) => p.id === Number(id))?.usuario.nome ?? '';

  const opcoesProf = professores.map((p) => ({ value: p.id, label: p.usuario.nome }));
  const opcoesSala = salas.map((s) => ({
    value: s.id,
    label: `Bloco ${s.bloco} · ${s.nome} (${s.capacidade} lugares${s.possuiProjetor ? ', projetor' : ''})`,
  }));
  const duracoes = OPCOES_DURACAO_MINUTOS.map((m) => ({ value: m, label: `${m} minutos` }));

  const amanha = somarDias(agora, 1);
  const abertura = parseData(periodo.inicioAgendamento);
  let primeiro = abertura > amanha ? abertura : amanha;
  while (ehFimDeSemana(primeiro)) primeiro = somarDias(primeiro, 1);
  const dias = diasDaSemana(primeiro, semana);

  function horarioLivre(horario: string): boolean {
    const dia = horario.slice(0, 10);
    if (dia < periodo.inicioAgendamento || dia > periodo.fimAgendamento) return false;
    if (new Date(horario) <= agora) return false;
    return escolhidos.every((id) => {
      const intervalos = disponibilidades.filter((d) => d.professorId === id);
      const ocupado = bancas.some(
        (b) =>
          STATUS_BANCA_ATIVOS.includes(b.status) &&
          b.membrosBanca.some((m) => m.professorId === id && m.statusConvite !== 'RECUSADO') &&
          temSobreposicao(b.dataHoraInicio, b.duracaoMinutos, horario, duracao),
      );
      return !ocupado && livreNoHorario(intervalos, horario, duracao);
    });
  }

  const salaOcupada =
    usaSala(form.modalidade) && form.salaId && form.horario
      ? bancas.find(
          (b) =>
            b.salaId === Number(form.salaId) &&
            STATUS_BANCA_ATIVOS.includes(b.status) &&
            temSobreposicao(b.dataHoraInicio, b.duracaoMinutos, form.horario, duracao),
        )
      : undefined;

  function aoMudar(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value, ...(name === 'duracaoMinutos' ? { horario: '' } : {}) }));
  }

  function mudarProfessor(e: ChangeEvent<HTMLSelectElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value, horario: '' }));
  }

  function validar(): ErrosBanca {
    const e: ErrosBanca = {};
    if (!form.avaliador1Id) e.avaliador1Id = 'Selecione o primeiro avaliador.';
    if (!form.avaliador2Id) e.avaliador2Id = 'Selecione o segundo avaliador.';
    if (new Set(escolhidos).size !== escolhidos.length) e.suplenteId = 'Cada professor só pode ter um papel na banca.';
    if (usaSala(form.modalidade) && !form.salaId) e.salaId = 'Selecione a sala.';
    if (usaLink(form.modalidade) && !/^https?:\/\/\S+$/.test(form.linkRemoto)) e.linkRemoto = 'Informe um link começando com http:// ou https://.';
    if (!form.horario) e.horario = 'Escolha um horário livre na grade.';
    return e;
  }

  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novosErros = validar();
    setErros(novosErros);
    setErroEnvio('');
    if (Object.keys(novosErros).length > 0) return;
    setEnviando(true);
    try {
      const membros = [
        {
          professorId: Number(presidenteId),
          papel: 'PRESIDENTE' as const,
          statusConvite: Number(presidenteId) === tcc.orientadorId ? ('ACEITO' as const) : ('PENDENTE' as const),
        },
        { professorId: Number(form.avaliador1Id), papel: 'AVALIADOR' as const },
        { professorId: Number(form.avaliador2Id), papel: 'AVALIADOR' as const },
        ...(form.suplenteId ? [{ professorId: Number(form.suplenteId), papel: 'SUPLENTE' as const }] : []),
      ];
      await bancaService.solicitar({
        banca: {
          tccId: tcc.id,
          ...(usaSala(form.modalidade) ? { salaId: Number(form.salaId) } : {}),
          arquivoAvaliadoId: arquivoId,
          dataHoraInicio: `${form.horario}:00`,
          duracaoMinutos: duracao,
          modalidade: form.modalidade,
          linkRemoto: usaLink(form.modalidade) ? form.linkRemoto : undefined,
          status: 'SOLICITADA',
          criadoEm: agoraIso(),
        },
        membros,
      });
      navegar('/bancas');
    } catch (err) {
      setErroEnvio(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  const titulares = escolhidos.length - (form.suplenteId ? 1 : 0);
  const salaEscolhida = salas.find((s) => s.id === Number(form.salaId));
  const convite = (aceito: boolean) =>
    aceito ? <span className="small text-success"><i className="bi bi-check-circle me-1" />aceito</span> : <span className="small text-warning"><i className="bi bi-hourglass-split me-1" />pendente</span>;

  return (
    <>
      <h1 className="h4 mb-1">Solicitar agendamento de banca</h1>
      <p className="texto-suave">TCC: {tcc.titulo} · PDF avaliado: v{arquivo.versao}</p>
      {erroEnvio && <Alert variant="danger">{erroEnvio}</Alert>}
      <form onSubmit={aoEnviar} noValidate>
        <div className="row g-3">
          <div className="col-lg-7">
            <Card title="1. Membros da banca">
              <div className="row g-2 align-items-start">
                <div className="col-3"><Badge variant="primary">PRESIDENTE</Badge></div>
                <div className="col-6">
                  <Select label="" aria-label="Presidente" name="presidenteId" value={presidenteId} onChange={mudarProfessor} options={opcoesProf} />
                </div>
                <div className="col-3 pt-2">{convite(Number(presidenteId) === tcc.orientadorId)}</div>
                <div className="col-3"><Badge variant="secondary">AVALIADOR</Badge></div>
                <div className="col-6">
                  <Select label="" aria-label="Avaliador 1" name="avaliador1Id" value={form.avaliador1Id} onChange={mudarProfessor} options={opcoesProf} placeholder="Selecione" error={erros.avaliador1Id} />
                </div>
                <div className="col-3 pt-2">{convite(false)}</div>
                <div className="col-3"><Badge variant="secondary">AVALIADOR</Badge></div>
                <div className="col-6">
                  <Select label="" aria-label="Avaliador 2" name="avaliador2Id" value={form.avaliador2Id} onChange={mudarProfessor} options={opcoesProf} placeholder="Selecione" error={erros.avaliador2Id} />
                </div>
                <div className="col-3 pt-2">{convite(false)}</div>
                <div className="col-3"><Badge variant="dark">SUPLENTE</Badge></div>
                <div className="col-6">
                  <Select label="" aria-label="Suplente" name="suplenteId" value={form.suplenteId} onChange={mudarProfessor} options={opcoesProf} placeholder="Selecione um professor..." error={erros.suplenteId} />
                </div>
              </div>
              <hr />
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h3 className="h6 mb-0">2. Horários com todos os membros disponíveis</h3>
                <div className="btn-group btn-group-sm">
                  <Button variant="outline-secondary" size="sm" disabled={semana === 0} aria-label="Semana anterior" onClick={() => setSemana(semana - 1)}>
                    <i className="bi bi-chevron-left" />
                  </Button>
                  <Button variant="outline-secondary" size="sm" aria-label="Próxima semana" onClick={() => setSemana(semana + 1)}>
                    <i className="bi bi-chevron-right" />
                  </Button>
                </div>
              </div>
              <div className="grade-horarios mb-1">
                {dias.map((dia) => (
                  <div key={dia} className="text-center">
                    <div className="small fw-semibold mb-1 text-capitalize">{nomeDoDia(dia)}</div>
                    <div className="d-grid gap-2">
                      {HORARIOS.map((h) => {
                        const valor = `${dia}T${h}`;
                        const livre = horarioLivre(valor);
                        return (
                          <button
                            key={h}
                            type="button"
                            className={`horario ${form.horario === valor ? 'escolhido' : ''}`}
                            disabled={!livre}
                            onClick={() => setForm((f) => ({ ...f, horario: valor }))}
                          >
                            {h}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              {erros.horario && <div className="text-danger small">{erros.horario}</div>}
              <div className="small texto-suave mt-2">
                Verde: todos disponíveis · riscado: conflito de agenda, fora da janela ({formatarData(periodo.inicioAgendamento)} a {formatarData(periodo.fimAgendamento)}) ou fora do horário informado.
              </div>
            </Card>
          </div>
          <div className="col-lg-5">
            <Card title="3. Local e modalidade">
              <div className="btn-group w-100 mb-3" role="group" aria-label="Modalidade">
                {MODALIDADES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`btn btn-sm ${form.modalidade === m ? 'btn-primary' : 'btn-outline-primary'}`}
                    onClick={() => setForm((f) => ({ ...f, modalidade: m }))}
                  >
                    {rotulo(m)}
                  </button>
                ))}
              </div>
              {usaSala(form.modalidade) && (
                <Select label="Sala" name="salaId" value={form.salaId} onChange={aoMudar} options={opcoesSala} placeholder="Selecione" error={erros.salaId} />
              )}
              {usaSala(form.modalidade) && form.salaId && form.horario && (
                <div className={`small mb-3 ${salaOcupada ? 'text-danger' : 'text-success'}`}>
                  <i className={`bi ${salaOcupada ? 'bi-exclamation-triangle' : 'bi-check-circle'} me-1`} />
                  {salaOcupada ? `Sala ocupada pela banca #${salaOcupada.id} nesse horário.` : `Sala livre em ${formatarData(form.horario)} às ${form.horario.slice(11)}.`}
                </div>
              )}
              {usaLink(form.modalidade) && (
                <Input label="Link da reunião" name="linkRemoto" value={form.linkRemoto} onChange={aoMudar} error={erros.linkRemoto} />
              )}
              <Select label="Duração" name="duracaoMinutos" value={form.duracaoMinutos} onChange={aoMudar} options={duracoes} />
              <div className="bg-light rounded p-3 small mb-3">
                <div className="fw-semibold mb-1">Resumo</div>
                {form.horario ? (
                  <>
                    <div>
                      {diaDaSemana(form.horario)}, {formatarData(form.horario)} · {intervaloTexto(form.horario, duracao)}
                    </div>
                    <div>
                      {salaEscolhida && usaSala(form.modalidade) ? `Bloco ${salaEscolhida.bloco} · ${salaEscolhida.nome} · ` : ''}
                      {rotulo(form.modalidade)}
                    </div>
                  </>
                ) : (
                  <div className="texto-suave">Escolha um horário na grade.</div>
                )}
                <div>
                  {titulares} {titulares === 1 ? 'membro' : 'membros'}
                  {form.suplenteId ? ` + 1 suplente (${nomeDe(form.suplenteId)})` : ''}
                </div>
              </div>
              <Button type="submit" className="w-100" disabled={enviando}>
                {enviando ? 'Enviando...' : 'Enviar solicitação'}
              </Button>
              <p className="small texto-suave text-center mt-2 mb-0">Os membros receberão um convite por notificação.</p>
            </Card>
          </div>
        </div>
      </form>
    </>
  );
}
