import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import TextArea from '../components/TextArea';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { mensagemDeErro } from '../services/api';
import { periodoService } from '../services/periodoService';
import type { ProfessorDetalhado } from '../models/Professor';
import type { PeriodoLetivo } from '../models/Periodo';
import type { Tcc } from '../models/Tcc';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { agoraIso } from '../utils/datas';

interface FormTcc {
  titulo: string;
  resumo: string;
  palavrasChave: string;
  orientadorId: string;
  coorientadorId: string;
  periodoId: string;
}

type ErrosTcc = Partial<Record<keyof FormTcc, string>>;

const FORM_VAZIO: FormTcc = { titulo: '', resumo: '', palavrasChave: '', orientadorId: '', coorientadorId: '', periodoId: '' };

function validar(f: FormTcc): ErrosTcc {
  const erros: ErrosTcc = {};
  if (f.titulo.trim().length < 5) erros.titulo = 'Informe um título com pelo menos 5 caracteres.';
  if (f.resumo.trim().length < 30) erros.resumo = 'O resumo precisa ter pelo menos 30 caracteres.';
  if (!f.palavrasChave.trim()) erros.palavrasChave = 'Informe ao menos uma palavra-chave.';
  if (!f.orientadorId) erros.orientadorId = 'Selecione o orientador.';
  if (f.coorientadorId && f.coorientadorId === f.orientadorId) {
    erros.coorientadorId = 'O coorientador deve ser diferente do orientador.';
  }
  if (!f.periodoId) erros.periodoId = 'Selecione o período letivo.';
  return erros;
}

interface DadosTcc {
  professores: ProfessorDetalhado[];
  periodos: PeriodoLetivo[];
  tcc: Tcc | null;
}

function formInicial(dados: DadosTcc): FormTcc {
  const { tcc, periodos } = dados;
  if (tcc) {
    return {
      titulo: tcc.titulo,
      resumo: tcc.resumo,
      palavrasChave: tcc.palavrasChave,
      orientadorId: String(tcc.orientadorId),
      coorientadorId: tcc.coorientadorId ? String(tcc.coorientadorId) : '',
      periodoId: String(tcc.periodoId),
    };
  }
  return { ...FORM_VAZIO, periodoId: periodos.length > 0 ? String(periodos[periodos.length - 1].id) : '' };
}

export default function CadastroTcc() {
  const { sessao } = useAuth();
  const alunoId = sessao?.alunoId ?? 0;
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const [professores, periodos, tccs] = await Promise.all([
      professorService.listarDetalhados(),
      periodoService.listar(),
      tccService.listarPorAluno(alunoId),
    ]);
    return { professores, periodos, tcc: tccs[0] ?? null };
  }, [alunoId]);

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;
  return <FormularioTcc dados={dados} alunoId={alunoId} feedback={feedback} onFeedback={setFeedback} onSalvo={recarregar} />;
}

interface FormularioTccProps {
  dados: DadosTcc;
  alunoId: number;
  feedback: Feedback | null;
  onFeedback: (feedback: Feedback | null) => void;
  onSalvo: () => void;
}

function FormularioTcc({ dados, alunoId, feedback, onFeedback, onSalvo }: FormularioTccProps) {
  const [form, setForm] = useState<FormTcc>(() => formInicial(dados));
  const [erros, setErros] = useState<ErrosTcc>({});
  const [salvando, setSalvando] = useState(false);
  const tcc = dados.tcc;

  const bloqueado = tcc !== null && tcc.status !== 'EM_ANDAMENTO';
  const opcoesProf = dados.professores
    .filter((p) => p.usuario.ativo)
    .map((p) => ({ value: p.id, label: `${p.usuario.nome} (${p.titulacao.toLowerCase()})` }));
  const opcoesPeriodo = dados.periodos.map((p) => ({ value: p.id, label: p.descricao }));

  function aoMudar(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novosErros = validar(form);
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;
    setSalvando(true);
    try {
      const campos = {
        titulo: form.titulo.trim(),
        resumo: form.resumo.trim(),
        palavrasChave: form.palavrasChave.trim(),
        orientadorId: Number(form.orientadorId),
        coorientadorId: form.coorientadorId ? Number(form.coorientadorId) : null,
        periodoId: Number(form.periodoId),
      };
      if (tcc) {
        await tccService.atualizar(tcc.id, campos);
        onFeedback({ tipo: 'success', texto: 'Dados do TCC atualizados.' });
      } else {
        await tccService.criar({ ...campos, alunoId, status: 'EM_ANDAMENTO', criadoEm: agoraIso() });
        onFeedback({ tipo: 'success', texto: 'TCC cadastrado. Agora envie o PDF da pré-banca.' });
      }
      onSalvo();
    } catch (err) {
      onFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <h1 className="h4 mb-3">{tcc ? 'Meu TCC' : 'Cadastrar TCC'}</h1>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => onFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      {bloqueado && <Alert variant="info">O TCC já avançou no fluxo e não pode mais ser alterado.</Alert>}
      <Card>
        <form onSubmit={aoEnviar} noValidate>
          <Input label="Título" name="titulo" value={form.titulo} onChange={aoMudar} error={erros.titulo} disabled={bloqueado} />
          <TextArea label="Resumo" name="resumo" value={form.resumo} onChange={aoMudar} rows={5} error={erros.resumo} disabled={bloqueado} />
          <Input label="Palavras-chave" name="palavrasChave" value={form.palavrasChave} onChange={aoMudar} ajuda="Separe por vírgula." error={erros.palavrasChave} disabled={bloqueado} />
          <div className="row">
            <div className="col-md-4">
              <Select label="Orientador" name="orientadorId" value={form.orientadorId} onChange={aoMudar} options={opcoesProf} placeholder="Selecione" error={erros.orientadorId} disabled={bloqueado} />
            </div>
            <div className="col-md-4">
              <Select label="Coorientador (opcional)" name="coorientadorId" value={form.coorientadorId} onChange={aoMudar} options={opcoesProf} placeholder="Nenhum" error={erros.coorientadorId} disabled={bloqueado} />
            </div>
            <div className="col-md-4">
              <Select label="Período letivo" name="periodoId" value={form.periodoId} onChange={aoMudar} options={opcoesPeriodo} placeholder="Selecione" error={erros.periodoId} disabled={bloqueado} />
            </div>
          </div>
          {!bloqueado && (
            <Button type="submit" disabled={salvando}>
              {salvando ? 'Salvando...' : tcc ? 'Salvar alterações' : 'Cadastrar TCC'}
            </Button>
          )}
        </form>
      </Card>
    </>
  );
}
