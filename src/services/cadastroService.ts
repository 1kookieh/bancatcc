import type { Aluno } from '../models/Aluno';
import type { Professor, Titulacao } from '../models/Professor';
import { alunoService } from './alunoService';
import { existemRegistros } from './api';
import { professorService } from './professorService';
import { turmaService } from './turmaService';
import { usuarioService } from './usuarioService';

interface DadosBasicos {
  nome: string;
  email: string;
  senha: string;
}

export interface CadastroAluno extends DadosBasicos {
  matricula: string;
  turmaId: number;
}

export interface CadastroProfessor extends DadosBasicos {
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem?: string;
}

async function exigirDadosLivres(email: string, colecao: 'alunos' | 'professores', campo: 'matricula' | 'siape', valor: string) {
  if (await usuarioService.emailEmUso(email)) throw new Error('Este e-mail já está cadastrado.');
  if (await existemRegistros(colecao, { [campo]: valor })) {
    throw new Error(campo === 'matricula' ? 'Esta matrícula já está cadastrada.' : 'Este SIAPE já está cadastrado.');
  }
}

/** Autocadastro de aluno: entra ativo, vinculado ao curso da turma escolhida. */
export async function cadastrarAluno(dados: CadastroAluno): Promise<Aluno> {
  const matricula = dados.matricula.trim();
  await exigirDadosLivres(dados.email, 'alunos', 'matricula', matricula);
  const turma = await turmaService.buscarPorId(dados.turmaId);
  return alunoService.criarComUsuario(
    { nome: dados.nome.trim(), email: dados.email, senha: dados.senha },
    { cursoId: turma.cursoId, turmaId: turma.id, matricula },
  );
}

/** Autocadastro de professor: entra inativo até o coordenador liberar o acesso. */
export async function cadastrarProfessor(dados: CadastroProfessor): Promise<Professor> {
  const siape = dados.siape.trim();
  await exigirDadosLivres(dados.email, 'professores', 'siape', siape);
  return professorService.criarComUsuario(
    { nome: dados.nome.trim(), email: dados.email, senha: dados.senha, ativo: false },
    {
      siape,
      titulacao: dados.titulacao,
      areaAtuacao: dados.areaAtuacao.trim(),
      externo: dados.externo,
      instituicaoOrigem: dados.externo ? dados.instituicaoOrigem?.trim() : undefined,
    },
  );
}
