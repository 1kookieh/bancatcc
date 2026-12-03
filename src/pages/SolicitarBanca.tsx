import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { MODALIDADES, OPCOES_DURACAO_MINUTOS, usaLink, usaSala } from '../models/Banca';
import type { ModalidadeBanca } from '../models/Banca';
import { mensagemDeErro } from '../services/api';
import { arquivoService } from '../services/arquivoService';
import { bancaService } from '../services/bancaService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { agoraIso } from '../utils/datas';
import { rotulo } from '../utils/status';

interface FormBanca {
  presidenteId: string;
  avaliador1Id: string;
  avaliador2Id: string;
  suplenteId: string;
  duracaoMinutos: string;
  modalidade: ModalidadeBanca;
  salaId: string;
  linkRemoto: string;
  dataHora: string;
}

type ErrosBanca = Partial<Record<keyof FormBanca, string>>;

const FORM_INICIAL: FormBanca = {
  presidenteId: '',
  avaliador1Id: '',
  avaliador2Id: '',
  suplenteId: '',
  duracaoMinutos: '60',
  modalidade: 'PRESENCIAL',
  salaId: '',
  linkRemoto: '',
  dataHora: '',
};

export default function SolicitarBanca() {
  const { sessao } = useAuth();
  const navegar = useNavigate();
  const alunoId = sessao?.alunoId ?? 0;
  const { dados, carregando, erro } = useCarregar(async () => {
    const [tcc] = await tccService.listarPorAluno(alunoId);
    const [professores, salas] = await Promise.all([professorService.listarDetalhados(), salaService.listar()]);
    const arquivos = tcc ? await arquivoService.listarPorTcc(tcc.id) : [];
    const aprovado = arquivos.find((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR');
    return { tcc, professores, salas, arquivoId: aprovado?.id ?? null };
  }, [alunoId]);
  const [form, setForm] = useState<FormBanca>(FORM_INICIAL);
  const [erros, setErros] = useState<ErrosBanca>({});
  const [erroEnvio, setErroEnvio] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;
  if (!dados.tcc) {
    return (
      <Alert variant="warning">
        Cadastre o TCC primeiro. <Link to="/aluno/tcc">Cadastrar TCC</Link>
      </Alert>
    );
  }
  const tcc = dados.tcc;
  if (tcc.status !== 'APTO_BANCA' || !dados.arquivoId) {
    return <Alert variant="info">A banca só pode ser solicitada depois que o orientador aprova o PDF da pré-banca.</Alert>;
  }
  const arquivoId = dados.arquivoId;
  const presidenteId = form.presidenteId || String(tcc.orientadorId);

  const opcoesProf = dados.professores.map((p) => ({ value: p.id, label: p.usuario.nome }));
  const opcoesSala = dados.salas.map((s) => ({ value: s.id, label: `${s.nome} (bloco ${s.bloco})` }));
  const duracoes = OPCOES_DURACAO_MINUTOS.map((m) => ({ value: m, label: `${m} minutos` }));

  function aoMudar(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function validar(): ErrosBanca {
    const e: ErrosBanca = {};
    if (!form.avaliador1Id) e.avaliador1Id = 'Selecione o primeiro avaliador.';
    if (!form.avaliador2Id) e.avaliador2Id = 'Selecione o segundo avaliador.';
    const escolhidos = [presidenteId, form.avaliador1Id, form.avaliador2Id, form.suplenteId].filter(Boolean);
    if (new Set(escolhidos).size !== escolhidos.length) e.suplenteId = 'Cada professor só pode ter um papel na banca.';
    if (usaSala(form.modalidade) && !form.salaId) e.salaId = 'Selecione a sala.';
    if (usaLink(form.modalidade) && !/^https?:\/\/\S+$/.test(form.linkRemoto)) e.linkRemoto = 'Informe um link começando com http:// ou https://.';
    if (!form.dataHora) e.dataHora = 'Informe a data e a hora.';
    else if (new Date(form.dataHora) <= new Date()) e.dataHora = 'A banca precisa ser em uma data futura.';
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
        { professorId: Number(presidenteId), papel: 'PRESIDENTE' as const },
        { professorId: Number(form.avaliador1Id), papel: 'AVALIADOR' as const },
        { professorId: Number(form.avaliador2Id), papel: 'AVALIADOR' as const },
        ...(form.suplenteId ? [{ professorId: Number(form.suplenteId), papel: 'SUPLENTE' as const }] : []),
      ];
      await bancaService.solicitar({
        banca: {
          tccId: tcc.id,
          salaId: usaSala(form.modalidade) ? Number(form.salaId) : null,
          arquivoAvaliadoId: arquivoId,
          dataHoraInicio: `${form.dataHora}:00`,
          duracaoMinutos: Number(form.duracaoMinutos),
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

  return (
    <>
      <h1 className="h4 mb-3">Solicitar banca</h1>
      {erroEnvio && <Alert variant="danger">{erroEnvio}</Alert>}
      <form onSubmit={aoEnviar} noValidate>
        <div className="row g-3">
          <div className="col-lg-6">
            <Card title="Membros da banca">
              <Select label="Presidente" name="presidenteId" value={presidenteId} onChange={aoMudar} options={opcoesProf} />
              <Select label="Avaliador 1" name="avaliador1Id" value={form.avaliador1Id} onChange={aoMudar} options={opcoesProf} placeholder="Selecione" error={erros.avaliador1Id} />
              <Select label="Avaliador 2" name="avaliador2Id" value={form.avaliador2Id} onChange={aoMudar} options={opcoesProf} placeholder="Selecione" error={erros.avaliador2Id} />
              <Select label="Suplente (opcional)" name="suplenteId" value={form.suplenteId} onChange={aoMudar} options={opcoesProf} placeholder="Nenhum" error={erros.suplenteId} />
            </Card>
          </div>
          <div className="col-lg-6">
            <Card title="Data, horário e local">
              <Input label="Data e hora" type="datetime-local" name="dataHora" value={form.dataHora} onChange={aoMudar} error={erros.dataHora} />
              <Select label="Duração" name="duracaoMinutos" value={form.duracaoMinutos} onChange={aoMudar} options={duracoes} />
              <Select label="Modalidade" name="modalidade" value={form.modalidade} onChange={aoMudar} options={MODALIDADES.map((m) => ({ value: m, label: rotulo(m) }))} />
              {usaSala(form.modalidade) && (
                <Select label="Sala" name="salaId" value={form.salaId} onChange={aoMudar} options={opcoesSala} placeholder="Selecione" error={erros.salaId} />
              )}
              {usaLink(form.modalidade) && (
                <Input label="Link da reunião" name="linkRemoto" value={form.linkRemoto} onChange={aoMudar} error={erros.linkRemoto} />
              )}
            </Card>
          </div>
        </div>
        <Button type="submit" className="mt-3" disabled={enviando}>
          {enviando ? 'Enviando...' : 'Solicitar banca'}
        </Button>
      </form>
    </>
  );
}
