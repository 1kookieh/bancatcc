import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import { useAuth } from '../hooks/useAuth';
import { useCarregar } from '../hooks/useCarregar';
import { mensagemDeErro } from '../services/api';
import { disponibilidadeService } from '../services/disponibilidadeService';
import { formatarData, formatarHora } from '../utils/datas';

export default function Disponibilidade() {
  const { sessao } = useAuth();
  const professorId = sessao?.professorId ?? 0;
  const { dados, carregando, erro, recarregar } = useCarregar(() => disponibilidadeService.listarPorProfessor(professorId), [professorId]);
  const [form, setForm] = useState({ data: '', inicio: '08:00', fim: '12:00' });
  const [erroForm, setErroForm] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;
  if (!professorId) return <Alert variant="info">Seu usuário não está vinculado a um cadastro de professor.</Alert>;

  function aoMudar(e: ChangeEvent<HTMLInputElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function aoSalvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.data) return setErroForm('Informe a data.');
    if (form.fim <= form.inicio) return setErroForm('O horário final precisa ser depois do inicial.');
    const inicio = `${form.data}T${form.inicio}:00`;
    if (new Date(inicio) <= new Date()) return setErroForm('Informe um intervalo no futuro.');
    const fim = `${form.data}T${form.fim}:00`;
    if (dados?.some((d) => new Date(d.inicio) < new Date(fim) && new Date(inicio) < new Date(d.fim))) {
      return setErroForm('Esse intervalo se sobrepõe a outro já cadastrado.');
    }
    setErroForm('');
    try {
      await disponibilidadeService.criar({ professorId, inicio, fim });
      setFeedback({ tipo: 'success', texto: 'Disponibilidade cadastrada.' });
      recarregar();
    } catch (err) {
      setFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
    }
  }

  return (
    <>
      <h1 className="h4 mb-1">Disponibilidade</h1>
      <p className="texto-suave">A tela de solicitação de banca mostra apenas os horários em que todos os membros estão livres. Sem nenhum intervalo cadastrado, você é considerado livre.</p>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <div className="row g-3">
        <div className="col-lg-4">
          <Card title="Novo intervalo">
            <form onSubmit={aoSalvar} noValidate>
              {erroForm && <Alert variant="danger">{erroForm}</Alert>}
              <Input label="Data" type="date" name="data" value={form.data} onChange={aoMudar} />
              <Input label="Início" type="time" name="inicio" value={form.inicio} onChange={aoMudar} />
              <Input label="Fim" type="time" name="fim" value={form.fim} onChange={aoMudar} />
              <Button type="submit">Adicionar</Button>
            </form>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Meus intervalos">
            <Table
              data={dados}
              vazio="Nenhum intervalo cadastrado."
              columns={[
                { titulo: 'Data', render: (d) => formatarData(d.inicio) },
                { titulo: 'Das', render: (d) => formatarHora(d.inicio) },
                { titulo: 'Até', render: (d) => formatarHora(d.fim) },
              ]}
              renderActions={(d) => (
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={async () => {
                    await disponibilidadeService.excluir(d.id);
                    recarregar();
                  }}
                >
                  Remover
                </Button>
              )}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
