import type { ItemMenu } from '../components/Sidebar';
import type { PerfilUsuario } from '../models/Usuario';

export const ROTA_INICIAL: Record<PerfilUsuario, string> = {
  ALUNO: '/',
  PROFESSOR: '/',
  COORDENADOR: '/',
};

const INICIO: ItemMenu = { to: '/', label: 'Início', icone: 'bi-house' };
const NOTIFICACOES: ItemMenu = { to: '/notificacoes', label: 'Notificações', icone: 'bi-bell' };

export const MENUS: Record<PerfilUsuario, ItemMenu[]> = {
  ALUNO: [
    INICIO,
    { to: '/aluno/tcc', label: 'Cadastrar TCC', icone: 'bi-journal-plus' },
    { to: '/aluno/pdf', label: 'Meu TCC / PDF', icone: 'bi-file-earmark-pdf' },
    { to: '/aluno/banca', label: 'Solicitar banca', icone: 'bi-calendar-plus' },
    { to: '/bancas', label: 'Minhas bancas', icone: 'bi-calendar-check' },
    NOTIFICACOES,
  ],
  PROFESSOR: [
    INICIO,
    { to: '/professor/orientacoes', label: 'Orientandos', icone: 'bi-people' },
    { to: '/bancas', label: 'Minhas bancas', icone: 'bi-calendar-check' },
    { to: '/professor/avaliacoes', label: 'Avaliações', icone: 'bi-clipboard-check' },
    { to: '/professor/disponibilidade', label: 'Disponibilidade', icone: 'bi-clock' },
    NOTIFICACOES,
  ],
  COORDENADOR: [
    INICIO,
    { to: '/bancas', label: 'Agenda de bancas', icone: 'bi-calendar3' },
    { to: '/cursos', label: 'Cursos', icone: 'bi-book' },
    { to: '/turmas', label: 'Turmas', icone: 'bi-collection' },
    { to: '/professores', label: 'Professores', icone: 'bi-person-badge' },
    { to: '/alunos', label: 'Alunos', icone: 'bi-mortarboard' },
    { to: '/salas', label: 'Salas', icone: 'bi-door-open' },
    { to: '/periodos', label: 'Períodos letivos', icone: 'bi-calendar-range' },
    { to: '/professor/avaliacoes', label: 'Avaliações', icone: 'bi-clipboard-check' },
    NOTIFICACOES,
  ],
};
