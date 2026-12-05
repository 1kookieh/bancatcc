import type { ItemMenu } from '../components/Sidebar';
import type { PerfilUsuario } from '../models/Usuario';

export const ROTA_INICIAL: Record<PerfilUsuario, string> = {
  ALUNO: '/aluno/tcc',
  PROFESSOR: '/professor/orientacoes',
  COORDENADOR: '/bancas',
};

export const MENUS: Record<PerfilUsuario, ItemMenu[]> = {
  ALUNO: [
    { to: '/aluno/tcc', label: 'Cadastrar TCC' },
    { to: '/aluno/pdf', label: 'Enviar PDF' },
    { to: '/aluno/banca', label: 'Solicitar banca' },
    { to: '/bancas', label: 'Minhas bancas' },
  ],
  PROFESSOR: [
    { to: '/professor/orientacoes', label: 'Orientações e PDFs' },
    { to: '/professor/avaliacoes', label: 'Avaliações' },
    { to: '/bancas', label: 'Bancas' },
  ],
  COORDENADOR: [
    { to: '/bancas', label: 'Agenda de bancas' },
    { to: '/cursos', label: 'Cursos' },
    { to: '/turmas', label: 'Turmas' },
    { to: '/professores', label: 'Professores' },
    { to: '/alunos', label: 'Alunos' },
    { to: '/salas', label: 'Salas' },
    { to: '/periodos', label: 'Períodos letivos' },
    { to: '/professor/avaliacoes', label: 'Avaliações' },
  ],
};
