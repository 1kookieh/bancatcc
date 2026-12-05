import { useState } from 'react';
import Alert from '../components/Alert';
import type { Feedback } from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import { useCarregar } from '../hooks/useCarregar';
import type { AlunoDetalhado } from '../models/Aluno';
import { mensagemDeErro } from '../services/api';
import { alunoService } from '../services/alunoService';
import { usuarioService } from '../services/usuarioService';

export default function Alunos() {
  const { dados, carregando, erro, recarregar } = useCarregar(() => alunoService.listarDetalhados(), []);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [processando, setProcessando] = useState(false);

  async function alternarAcesso(aluno: AlunoDetalhado) {
    setProcessando(true);
    try {
      await usuarioService.atualizar(aluno.usuarioId, { ativo: !aluno.usuario.ativo });
      setFeedback({ tipo: 'success', texto: aluno.usuario.ativo ? 'Acesso do aluno desativado.' : 'Acesso do aluno ativado.' });
      recarregar();
    } catch (err) {
      setFeedback({ tipo: 'danger', texto: mensagemDeErro(err) });
    } finally {
      setProcessando(false);
    }
  }

  if (carregando) return <Spinner />;
  if (erro || !dados) return <Alert variant="danger">{erro}</Alert>;

  return (
    <>
      <h1 className="h4 mb-3">Alunos</h1>
      {feedback && (
        <Alert variant={feedback.tipo} onClose={() => setFeedback(null)}>
          {feedback.texto}
        </Alert>
      )}
      <Card>
        <Table
          data={dados}
          vazio="Nenhum aluno cadastrado. Os alunos se cadastram pela tela de login."
          columns={[
            { titulo: 'Nome', render: (a) => a.usuario.nome },
            { titulo: 'E-mail', render: (a) => a.usuario.email },
            { titulo: 'Matrícula', render: (a) => a.matricula },
            { titulo: 'Curso', render: (a) => a.curso.nome },
            { titulo: 'Turma', render: (a) => a.turma?.nome ?? '-' },
            { titulo: 'Acesso', render: (a) => <Badge variant={a.usuario.ativo ? 'success' : 'secondary'}>{a.usuario.ativo ? 'Ativo' : 'Inativo'}</Badge> },
          ]}
          renderActions={(a) => (
            <div className="d-flex justify-content-end">
              <Button size="sm" variant={a.usuario.ativo ? 'outline-danger' : 'outline-success'} disabled={processando} onClick={() => void alternarAcesso(a)}>
                {a.usuario.ativo ? 'Desativar' : 'Ativar'}
              </Button>
            </div>
          )}
        />
      </Card>
    </>
  );
}
