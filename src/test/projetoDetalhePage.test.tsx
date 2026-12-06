import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, renderHook, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';

vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client, isSupabaseConfigured: true };
});
vi.mock('../features/auth/useAuth', async () => {
  const { fakeAuthModule } = await import('./pageTestUtils');
  return fakeAuthModule();
});
vi.mock('../lib/audit', () => ({ logAudit: vi.fn() }));
vi.mock('../lib/email', () => ({
  isEmailConfigured: vi.fn(() => false),
  sendTaskAssignedEmail: vi.fn(),
}));
// O diário de atividades tem a própria carga de dados; aqui só importa o que a página passa a ele
vi.mock('../components/ActivityTimeline', () => ({
  default: (props: {
    projectId: string;
    userId: string;
    userName: string;
    canManage: boolean;
    allUsers: unknown[];
    members: unknown[];
  }) => (
    <section aria-label="Diário de atividades">
      {`projeto ${props.projectId}, ${props.userName} (${props.userId}), gerencia: ${props.canManage}, ${props.allUsers.length} contas, ${props.members.length} membros`}
    </section>
  ),
}));

import ProjetoDetalhe from '../pages/ProjetoDetalhe';
import type { ProjetoDetalhado, TarefaProjeto } from '../features/projeto-detalhe/types';
import { useTarefasProjeto } from '../features/projeto-detalhe/useTarefasProjeto';
import { logAudit } from '../lib/audit';
import { isEmailConfigured, sendTaskAssignedEmail } from '../lib/email';
import { fakeSupabase, type FakeCall, type FakeResult } from './fakeSupabase';
import { makeProfile, renderPage, testAuth } from './pageTestUtils';

const NOW = new Date('2026-12-02T12:00:00Z');

interface Fila {
  projeto: Record<string, unknown> | null;
  tarefas: TarefaProjeto[];
  membros: Record<string, unknown>[];
  comentarios: Record<string, unknown>[];
  arquivos: Record<string, unknown>[];
}

const PROJETO = {
  id: 'p1',
  title: 'Carro elétrico',
  description: 'Protótipo de competição',
  status: 'ativo',
  priority: 'alta',
  start_date: '2026-11-01',
  end_date: '2026-12-18',
  estimated_hours: 20,
  reviewer_id: null,
  reviewer_name: null,
  cover_color: '#3B82F6',
  created_by: 'u-me',
  created_by_name: 'Lucas',
};

function tarefa(id: string, overrides: Partial<TarefaProjeto> = {}): TarefaProjeto {
  return {
    id,
    project_id: 'p1',
    title: `Tarefa ${id}`,
    description: null,
    status: 'pendente',
    priority: null,
    assigned_to: null,
    assigned_to_name: null,
    assigned_users: null,
    assigned_cargo: null,
    estimated_hours: null,
    due_date: null,
    task_type: null,
    checklist: null,
    ...overrides,
  };
}

const TAREFAS = [
  tarefa('t1', {
    title: 'Montar o chassi',
    description: 'Aço 1020',
    status: 'pendente',
    priority: 'alta',
    task_type: 'bug',
    due_date: '2026-11-30',
    estimated_hours: 3,
    assigned_users: [{ id: 'u-ana', name: 'Ana Lima' }],
    checklist: [
      { id: 'k1', text: 'Cortar', done: true },
      { id: 'k2', text: 'Soldar', done: false },
    ],
  }),
  tarefa('t2', {
    title: 'Programar o inversor',
    status: 'em_andamento',
    priority: 'media',
    due_date: '2026-12-20',
    estimated_hours: 5,
    assigned_to: 'u-me',
    assigned_to_name: 'Lucas Souza',
  }),
  tarefa('t3', { title: 'Revisar o esquema', status: 'revisao', assigned_cargo: 'Elétrica' }),
  tarefa('t4', { title: 'Testar a bateria', status: 'concluida', due_date: '2026-11-01' }),
];
const MEMBROS = [
  { id: 'm1', project_id: 'p1', user_id: 'u-me', role: 'lider' },
  { id: 'm2', project_id: 'p1', user_id: 'u-ana', role: 'membro' },
];
const USUARIOS = [
  { id: 'u-me', name: 'Lucas Souza', email: 'lucas@ohmega.dev', avatar_url: null },
  { id: 'u-ana', name: 'Ana Lima', email: 'ana@ohmega.dev', avatar_url: null },
  { id: 'u-bia', name: 'Bia Costa', email: 'bia@ohmega.dev', avatar_url: null },
];
const COMENTARIOS = [
  {
    id: 'c1',
    project_id: 'p1',
    user_id: 'u-ana',
    user_name: 'Ana Lima',
    content: 'Bora testar amanhã',
    created_at: '2026-12-01T15:30:00Z',
  },
];
const ARQUIVOS = [
  {
    id: 'f1',
    project_id: 'p1',
    name: 'esquema.pdf',
    file_url: 'https://arquivos.test/esquema.pdf',
    file_type: 'pdf',
    uploaded_by: 'u-ana',
    uploaded_by_name: 'Ana Lima',
    created_at: '2026-11-20T10:00:00Z',
  },
  {
    id: 'f2',
    project_id: 'p1',
    name: 'foto.png',
    file_url: 'https://arquivos.test/foto.png',
    file_type: 'png',
    uploaded_by: 'u-me',
    uploaded_by_name: 'Lucas Souza',
    created_at: '2026-11-21T10:00:00Z',
  },
];
const ATIVIDADES = [
  { id: 'a1', user_id: 'u-me', hours_spent: 2, participant_users: null },
  { id: 'a2', user_id: 'u-ana', hours_spent: 1.5, participant_users: null },
];
const CARGOS = [
  { id: 'r1', name: 'Elétrica', description: 'Baterias e inversor' },
  { id: 'r2', name: 'Mecânica', description: null },
];

/** O que o "banco" devolve: cada teste pode trocar uma parte antes de abrir a página. */
let banco: Fila;
/** `tabela:operação` que falha com uma exceção, como numa queda de rede (o erro que o `catch` pega). */
let falhaEm: string | null;

function comFalha(responder: (call: FakeCall) => FakeResult) {
  return (call: FakeCall) => {
    if (falhaEm === `${call.table}:${call.op}`) throw new Error('rede caiu');
    return responder(call);
  };
}

function configurarBanco() {
  falhaEm = null;
  banco = {
    projeto: { ...PROJETO },
    tarefas: TAREFAS.map(t => ({ ...t })),
    membros: MEMBROS.map(m => ({ ...m })),
    comentarios: COMENTARIOS.map(c => ({ ...c })),
    arquivos: ARQUIVOS.map(f => ({ ...f })),
  };
  fakeSupabase.setTable(
    'projects',
    comFalha(call => (call.op === 'select' ? { data: banco.projeto } : {})),
  );
  fakeSupabase.setTable(
    'project_tasks',
    comFalha(call => {
      if (call.op === 'update' && call.payload && 'status' in (call.payload as object)) {
        const id = call.filters.find(f => f[0] === 'eq' && f[1] === 'id')?.[2];
        banco.tarefas = banco.tarefas.map(t =>
          t.id === id ? { ...t, ...(call.payload as object) } : t,
        );
      }
      return call.op === 'select' ? { data: banco.tarefas } : {};
    }),
  );
  fakeSupabase.setTable(
    'project_members',
    comFalha(call => (call.op === 'select' ? { data: banco.membros } : {})),
  );
  fakeSupabase.setTable(
    'project_comments',
    comFalha(call => (call.op === 'select' ? { data: banco.comentarios } : {})),
  );
  fakeSupabase.setTable(
    'project_files',
    comFalha(call => (call.op === 'select' ? { data: banco.arquivos } : {})),
  );
  fakeSupabase.setTable('users', { data: USUARIOS });
  fakeSupabase.setTable('project_activities', { data: ATIVIDADES });
  fakeSupabase.setTable('team_roles', { data: CARGOS });
}

function tela() {
  return (
    <Routes>
      <Route path="/projetos/:id" element={<ProjetoDetalhe />} />
      <Route path="/projetos" element={<p>Lista de projetos</p>} />
    </Routes>
  );
}

async function abrir(role = 'member', userId = 'u-me') {
  testAuth.profile = makeProfile({ id: userId, name: 'Lucas Souza', role: role as never });
  const renderizada = renderPage(tela(), '/projetos/p1');
  await screen.findByRole('heading', { level: 1, name: 'Carro elétrico' });
  return renderizada;
}

const cabecalho = () =>
  screen.getByRole('heading', { level: 1 }).closest('div.rounded-2xl') as HTMLElement;
const aba = (nome: string) => screen.getByRole('button', { name: nome });
const coluna = (nome: string) =>
  screen.getByText(nome, { selector: 'span' }).closest('div.flex-col') as HTMLElement;
const cartao = (titulo: string) => screen.getByText(titulo).closest('div.group') as HTMLElement;
/** A camada do modal que está aberto agora (a última por cima: a de confirmação vem depois). */
const camada = () => {
  const camadas = document.querySelectorAll('div.fixed.inset-0');
  return camadas[camadas.length - 1] as HTMLElement;
};
const modal = () => within(camada());
const buscasFeitas = (tabela: string) => fakeSupabase.callsTo(tabela, 'select').length;

describe('página ProjetoDetalhe', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isEmailConfigured).mockReturnValue(false);
    fakeSupabase.reset();
    configurarBanco();
    vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('carregamento', () => {
    it('mostra o carregamento e depois o projeto', async () => {
      testAuth.profile = makeProfile({ id: 'u-me', role: 'member' });
      renderPage(tela(), '/projetos/p1');
      expect(screen.getByText('Carregando o projeto...')).toBeInTheDocument();

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Carro elétrico' }),
      ).toBeInTheDocument();
      expect(screen.queryByText('Carregando o projeto...')).not.toBeInTheDocument();
      expect(screen.getByText('Protótipo de competição')).toBeInTheDocument();
    });

    it('pede só as colunas usadas, do projeto certo, e fala com as oito tabelas', async () => {
      await abrir();

      const selects = fakeSupabase.calls.filter(call => call.op === 'select');
      expect(selects.map(call => call.table).sort()).toEqual([
        'project_activities',
        'project_comments',
        'project_files',
        'project_members',
        'project_tasks',
        'projects',
        'team_roles',
        'users',
      ]);
      expect(selects.every(call => call.columns && !call.columns.includes('*'))).toBe(true);
      expect(fakeSupabase.callsTo('projects', 'select')[0].filters).toEqual([['eq', 'id', 'p1']]);
    });

    it('projeto que não existe leva de volta para a lista', async () => {
      banco.projeto = null;
      testAuth.profile = makeProfile({ id: 'u-me', role: 'member' });

      renderPage(tela(), '/projetos/p-que-nao-existe');

      expect(await screen.findByText('Lista de projetos')).toBeInTheDocument();
      // Sem projeto, a segunda consulta (os cargos) nem chega a sair
      expect(fakeSupabase.callsTo('team_roles')).toHaveLength(0);
    });

    it('o carregamento só termina depois da consulta dos cargos, que sai depois das outras sete', async () => {
      let liberar: () => void = () => {};
      const segurada = new Promise<FakeResult>(resolve => {
        liberar = () => resolve({ data: CARGOS });
      });
      fakeSupabase.setTable('team_roles', () => segurada);
      testAuth.profile = makeProfile({ id: 'u-me', role: 'member' });

      renderPage(tela(), '/projetos/p1');

      await waitFor(() => expect(fakeSupabase.callsTo('team_roles', 'select')).toHaveLength(1));
      expect(fakeSupabase.calls.slice(0, 7).map(call => call.table)).not.toContain('team_roles');
      expect(screen.getByText('Carregando o projeto...')).toBeInTheDocument();

      await act(async () => {
        liberar();
      });
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Carro elétrico' }),
      ).toBeInTheDocument();
    });

    it('depois de uma alteração, o quadro muda sem esperar a nova consulta dos cargos', async () => {
      await abrir();
      let liberar: () => void = () => {};
      const segurada = new Promise<FakeResult>(resolve => {
        liberar = () => resolve({ data: CARGOS });
      });
      fakeSupabase.setTable('team_roles', () => segurada);

      fireEvent.click(
        within(cartao('Montar o chassi')).getByRole('button', { name: /Em Andamento/ }),
      );

      await waitFor(() =>
        expect(within(coluna('Em Andamento')).getByText('Montar o chassi')).toBeInTheDocument(),
      );
      expect(fakeSupabase.callsTo('team_roles', 'select')).toHaveLength(2);
      await act(async () => {
        liberar();
      });
    });

    it('o botão "Voltar para Projetos" leva para a lista', async () => {
      await abrir();

      fireEvent.click(screen.getByRole('button', { name: /Voltar para Projetos/ }));

      expect(await screen.findByText('Lista de projetos')).toBeInTheDocument();
    });
  });

  describe('cabeçalho', () => {
    it('mostra o autor, as datas, as horas e quanto falta para o prazo', async () => {
      await abrir();
      const topo = within(cabecalho());

      expect(topo.getByText(/por Lucas Souza/)).toBeInTheDocument();
      expect(topo.getByText(/1 de nov/)).toBeInTheDocument();
      expect(topo.getByText(/até 18 de dez/)).toBeInTheDocument();
      // 20h do projeto + 3h e 5h das tarefas; 2h e 1,5h registradas nas atividades
      expect(topo.getByText('28h estimadas')).toBeInTheDocument();
      expect(topo.getByText('3.5h registradas totais')).toBeInTheDocument();
      expect(topo.getByText('17d restantes')).toBeInTheDocument();
    });

    it('resume o andamento: tarefas concluídas, horas, em andamento e membros', async () => {
      await abrir();
      const topo = within(cabecalho());

      expect(topo.getByText('1/4 tarefas')).toBeInTheDocument();
      expect(topo.getByText('25%')).toBeInTheDocument();
      expect(topo.getByText('3.5h / 28h')).toBeInTheDocument();
      expect(topo.getByText('13%')).toBeInTheDocument();
      expect(topo.getByText('1 em andamento')).toBeInTheDocument();
      expect(topo.getByText('2 membros')).toBeInTheDocument();
    });

    it('prazo vencido aparece como atraso, contado até o fim do dia do prazo', async () => {
      // Do fim do dia 20/11 até o meio-dia de 02/12 passam 11 dias e meio: o arredondamento dá -11
      banco.projeto = { ...PROJETO, end_date: '2026-11-20' };
      await abrir();
      expect(within(cabecalho()).getByText('Atrasado 11d')).toBeInTheDocument();
    });

    it('projeto concluído não mostra o prazo', async () => {
      banco.projeto = { ...PROJETO, status: 'concluido' };
      await abrir();
      expect(
        within(cabecalho()).queryByText(/restantes|Atrasado|Vence hoje/),
      ).not.toBeInTheDocument();
    });

    it('projeto sem data final não mostra o prazo', async () => {
      banco.projeto = { ...PROJETO, end_date: null };
      await abrir();
      expect(
        within(cabecalho()).queryByText(/restantes|Atrasado|Vence hoje/),
      ).not.toBeInTheDocument();
    });

    it('o revisor aparece no cabeçalho', async () => {
      banco.projeto = { ...PROJETO, reviewer_id: 'u-ana', reviewer_name: 'Ana Lima' };
      await abrir();
      expect(within(cabecalho()).getByText('Ana Lima')).toBeInTheDocument();
    });

    it('só quem criou o projeto vê "Editar"', async () => {
      await abrir('member', 'u-outra');
      expect(within(cabecalho()).queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
    });

    it('quem administra qualquer projeto vê "Editar" mesmo sem ter criado', async () => {
      await abrir('professora', 'u-outra');
      expect(within(cabecalho()).getByRole('button', { name: /Editar/ })).toBeInTheDocument();
    });

    it('o menu de status troca o status, grava e avisa', async () => {
      await abrir();

      fireEvent.click(within(cabecalho()).getByRole('button', { name: /ativo/ }));
      fireEvent.click(within(cabecalho()).getByRole('button', { name: 'pausado' }));

      expect(await screen.findByText('Status atualizado! ⚡')).toBeInTheDocument();
      const update = fakeSupabase.callsTo('projects', 'update')[0];
      expect(update.payload).toEqual({ status: 'pausado' });
      expect(update.filters).toEqual([['eq', 'id', 'p1']]);
      expect(within(cabecalho()).getByRole('button', { name: /pausado/ })).toBeInTheDocument();
      expect(
        within(cabecalho()).queryByRole('button', { name: 'concluido' }),
      ).not.toBeInTheDocument();
    });

    it('com o prazo em cima do dia, diz "Vence hoje!"', async () => {
      // Fim do dia de ontem: faltam -0,5 dia, que o arredondamento deixa em zero
      banco.projeto = { ...PROJETO, end_date: '2026-12-01' };
      await abrir();
      expect(within(cabecalho()).getByText('Vence hoje!')).toBeInTheDocument();
    });
  });

  describe('editar projeto', () => {
    async function abrirEdicao() {
      await abrir();
      fireEvent.click(within(cabecalho()).getByRole('button', { name: /Editar/ }));
    }

    it('abre com os dados do projeto', async () => {
      await abrirEdicao();

      expect(modal().getByRole('heading', { name: /Editar Projeto/ })).toBeInTheDocument();
      expect(screen.getByDisplayValue('Carro elétrico')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Protótipo de competição')).toBeInTheDocument();
      expect(screen.getByDisplayValue('2026-11-01')).toBeInTheDocument();
      expect(screen.getByDisplayValue('2026-12-18')).toBeInTheDocument();
      expect(screen.getByDisplayValue('20')).toBeInTheDocument();
    });

    it('sem título o botão de salvar fica desligado', async () => {
      await abrirEdicao();

      fireEvent.change(screen.getByDisplayValue('Carro elétrico'), { target: { value: '' } });

      expect(modal().getByRole('button', { name: /Salvar Alterações/ })).toBeDisabled();
    });

    it('grava os campos, o nome do revisor, a cor e audita', async () => {
      await abrirEdicao();

      fireEvent.change(screen.getByDisplayValue('Carro elétrico'), {
        target: { value: 'Carro solar' },
      });
      fireEvent.change(screen.getByDisplayValue('Nenhum'), { target: { value: 'u-ana' } });
      fireEvent.change(screen.getByDisplayValue('20'), { target: { value: '40' } });
      fireEvent.change(screen.getByDisplayValue('2026-12-18'), { target: { value: '' } });
      // A terceira amostra de cor da paleta (o projeto começa na segunda)
      const amostras = document.querySelectorAll('button.rounded-full.w-8');
      fireEvent.click(amostras[2]);
      fireEvent.click(modal().getByRole('button', { name: /Salvar Alterações/ }));

      expect(await screen.findByText('Projeto atualizado! ✅')).toBeInTheDocument();
      const update = fakeSupabase.callsTo('projects', 'update')[0];
      expect(update.payload).toEqual({
        title: 'Carro solar',
        description: 'Protótipo de competição',
        status: 'ativo',
        priority: 'alta',
        start_date: '2026-11-01',
        end_date: null,
        estimated_hours: '40',
        reviewer_id: 'u-ana',
        reviewer_name: 'Ana Lima',
        cover_color: '#8B5CF6',
      });
      expect(update.filters).toEqual([['eq', 'id', 'p1']]);
      expect(logAudit).toHaveBeenCalledWith('Editou projeto', 'Carro solar', 'project', 'p1');
      expect(document.querySelector('div.fixed.inset-0')).toBeNull();
      await waitFor(() => expect(buscasFeitas('projects')).toBe(2));
    });

    it('o X fecha sem gravar', async () => {
      await abrirEdicao();

      fireEvent.click(modal().getAllByRole('button')[0]);

      expect(document.querySelector('div.fixed.inset-0')).toBeNull();
      expect(fakeSupabase.callsTo('projects', 'update')).toHaveLength(0);
    });

    it('clicar no fundo fecha, mas clicar dentro do modal não', async () => {
      await abrirEdicao();

      fireEvent.click(modal().getByRole('heading', { name: /Editar Projeto/ }));
      expect(document.querySelector('div.fixed.inset-0')).not.toBeNull();

      fireEvent.click(document.querySelector('div.fixed.inset-0') as HTMLElement);
      expect(document.querySelector('div.fixed.inset-0')).toBeNull();
      expect(fakeSupabase.callsTo('projects', 'update')).toHaveLength(0);
    });
  });

  describe('abas', () => {
    it('começa em "Tarefas" e troca de aba', async () => {
      await abrir();
      expect(screen.getByText('Quadro de Tarefas')).toBeInTheDocument();

      fireEvent.click(aba('Membros'));
      expect(screen.getByText('Membros do Projeto (2)')).toBeInTheDocument();
      expect(screen.queryByText('Quadro de Tarefas')).not.toBeInTheDocument();

      fireEvent.click(aba('Arquivos'));
      expect(screen.getByText('Arquivos (2)')).toBeInTheDocument();

      fireEvent.click(aba('Comentários'));
      expect(screen.getByText('Comentários (1)')).toBeInTheDocument();

      fireEvent.click(aba('Tarefas'));
      expect(screen.getByText('Quadro de Tarefas')).toBeInTheDocument();
    });

    it('o diário recebe o projeto, a pessoa, a permissão, as contas e os membros', async () => {
      await abrir();

      fireEvent.click(aba('Diário'));

      expect(screen.getByRole('region', { name: 'Diário de atividades' })).toHaveTextContent(
        'projeto p1, Lucas Souza (u-me), gerencia: true, 3 contas, 2 membros',
      );
    });
  });

  describe('quadro de tarefas', () => {
    it('mostra uma coluna por status, sem "Revisão" quando não há revisor', async () => {
      await abrir();

      expect(screen.getByText('Pendente', { selector: 'span' })).toBeInTheDocument();
      expect(screen.getByText('Em Andamento', { selector: 'span' })).toBeInTheDocument();
      expect(screen.getByText('Concluída', { selector: 'span' })).toBeInTheDocument();
      expect(screen.queryByText('Revisão', { selector: 'span' })).not.toBeInTheDocument();
    });

    it('com revisor a coluna "Revisão" aparece e as tarefas dela ficam nela', async () => {
      banco.projeto = { ...PROJETO, reviewer_id: 'u-ana', reviewer_name: 'Ana Lima' };
      await abrir();

      expect(within(coluna('Revisão')).getByText('Revisar o esquema')).toBeInTheDocument();
    });

    it('conta as tarefas e as concluídas no título do quadro e em cada coluna', async () => {
      await abrir();

      expect(screen.getByText(/4 tarefas · 1 concluída$/)).toBeInTheDocument();
      expect(within(coluna('Pendente')).getByText('1')).toBeInTheDocument();
      expect(within(coluna('Concluída')).getByText('Testar a bateria')).toBeInTheDocument();
    });

    it('coluna sem tarefa mostra o aviso', async () => {
      banco.tarefas = [];
      await abrir();

      expect(screen.getAllByText('Sem tarefas aqui')).toHaveLength(3);
      expect(screen.getByText(/0 tarefas · 0 concluídas$/)).toBeInTheDocument();
    });

    it('o cartão mostra tipo, título, descrição, checklist, responsáveis, prazo e prioridade', async () => {
      await abrir();
      const chassi = within(cartao('Montar o chassi'));

      expect(chassi.getByText(/bug/)).toBeInTheDocument();
      expect(chassi.getByText('Aço 1020')).toBeInTheDocument();
      expect(chassi.getByText('Cortar')).toBeInTheDocument();
      expect(chassi.getByText('Soldar')).toBeInTheDocument();
      expect(chassi.getByText('1/2')).toBeInTheDocument();
      expect(chassi.getByText('Ana')).toBeInTheDocument();
      expect(chassi.getByTitle('Ana Lima')).toBeInTheDocument();
      expect(chassi.getByText(/⚠/)).toHaveClass('text-red-400');
      expect(chassi.getByText(/30 de nov/)).toBeInTheDocument();
      expect(chassi.getByText('🔴 Alta')).toBeInTheDocument();
    });

    it('sem lista de pessoas, o cartão mostra o responsável único e a prioridade', async () => {
      await abrir();

      const inversor = within(cartao('Programar o inversor'));
      expect(inversor.getByText('Lucas Souza')).toBeInTheDocument();
      expect(inversor.getByText('🟡 Média')).toBeInTheDocument();
    });

    it('o cargo da tarefa aparece no cartão', async () => {
      banco.projeto = { ...PROJETO, reviewer_id: 'u-ana', reviewer_name: 'Ana Lima' };
      await abrir();

      expect(within(cartao('Revisar o esquema')).getByText('Elétrica')).toBeInTheDocument();
    });

    it('a tarefa concluída não é marcada como atrasada, mesmo com prazo vencido', async () => {
      await abrir();

      const feita = within(cartao('Testar a bateria'));
      expect(feita.queryByText(/⚠/)).not.toBeInTheDocument();
      expect(feita.getByText(/1 de nov/)).toHaveClass('text-gray-500');
    });

    it('o atalho "Em Andamento" move a tarefa, grava e recarrega o quadro', async () => {
      await abrir();

      fireEvent.click(
        within(cartao('Montar o chassi')).getByRole('button', { name: /Em Andamento/ }),
      );

      await waitFor(() =>
        expect(within(coluna('Em Andamento')).getByText('Montar o chassi')).toBeInTheDocument(),
      );
      const update = fakeSupabase.callsTo('project_tasks', 'update')[0];
      expect(update.payload).toEqual({ status: 'em_andamento' });
      expect(update.filters).toEqual([['eq', 'id', 't1']]);
      expect(buscasFeitas('project_tasks')).toBe(2);
    });

    it('os atalhos de mover não oferecem a "Revisão" sem revisor nem a coluna em que a tarefa já está', async () => {
      await abrir();

      const botoes = within(cartao('Montar o chassi'))
        .getAllByRole('button', { name: /^[○◑◕●]/ })
        .map(b => b.textContent);
      expect(botoes).toEqual(['◑ Em Andamento', '● Concluída']);
    });

    it('o botão de concluir manda a tarefa para "Concluída"', async () => {
      await abrir();

      fireEvent.click(within(cartao('Programar o inversor')).getByTitle('Marcar como concluída'));

      await waitFor(() =>
        expect(within(coluna('Concluída')).getByText('Programar o inversor')).toBeInTheDocument(),
      );
      expect(fakeSupabase.callsTo('project_tasks', 'update')[0].payload).toEqual({
        status: 'concluida',
      });
    });

    it('marcar um item do checklist grava só o checklist e atualiza o cartão sem recarregar', async () => {
      await abrir();

      fireEvent.click(within(cartao('Montar o chassi')).getByText('Soldar'));

      await waitFor(() =>
        expect(within(cartao('Montar o chassi')).getByText('2/2')).toBeInTheDocument(),
      );
      const update = fakeSupabase.callsTo('project_tasks', 'update')[0];
      expect(update.payload).toEqual({
        checklist: [
          { id: 'k1', text: 'Cortar', done: true },
          { id: 'k2', text: 'Soldar', done: true },
        ],
      });
      expect(update.filters).toEqual([['eq', 'id', 't1']]);
      expect(buscasFeitas('project_tasks')).toBe(1);
    });

    it('apagar pede confirmação, e só depois apaga e avisa', async () => {
      await abrir();
      const botoes = within(cartao('Montar o chassi')).getAllByRole('button');
      // concluir, editar, apagar, ...
      fireEvent.click(botoes[2]);

      expect(screen.getByText('A tarefa será removida permanentemente.')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_tasks', 'delete')).toHaveLength(0);
      fireEvent.click(modal().getByRole('button', { name: 'Remover' }));

      expect(await screen.findByText('Tarefa removida.')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_tasks', 'delete')[0].filters).toEqual([
        ['eq', 'id', 't1'],
      ]);
      expect(screen.queryByText('A tarefa será removida permanentemente.')).not.toBeInTheDocument();
    });

    it('cancelar a confirmação não apaga nada', async () => {
      await abrir();
      fireEvent.click(within(cartao('Montar o chassi')).getAllByRole('button')[2]);

      fireEvent.click(modal().getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByText('A tarefa será removida permanentemente.')).not.toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_tasks', 'delete')).toHaveLength(0);
    });

    it('conta sem permissão só vê o quadro: sem criar, mover, editar, apagar nem marcar o checklist', async () => {
      await abrir('public');

      expect(screen.queryByRole('button', { name: /Nova Tarefa/ })).not.toBeInTheDocument();
      const chassi = within(cartao('Montar o chassi'));
      expect(chassi.queryByTitle('Marcar como concluída')).not.toBeInTheDocument();
      expect(chassi.queryByRole('button', { name: /Em Andamento/ })).not.toBeInTheDocument();
      fireEvent.click(chassi.getByText('Soldar'));
      expect(fakeSupabase.callsTo('project_tasks', 'update')).toHaveLength(0);
    });
  });

  describe('modal de tarefa', () => {
    const salvar = (nome: RegExp) => modal().getByRole('button', { name: nome });
    const campoTitulo = () => modal().getByPlaceholderText('Título da tarefa *');
    const campoItem = () => modal().getByPlaceholderText('Adicionar item ao checklist...');
    const campoPrazo = () => camada().querySelector('input[type="date"]') as HTMLInputElement;

    async function abrirNova() {
      await abrir();
      fireEvent.click(screen.getByRole('button', { name: /Nova Tarefa/ }));
    }

    async function abrirEdicao(titulo: string) {
      await abrir();
      // Os botões do cartão: concluir, editar, apagar
      fireEvent.click(within(cartao(titulo)).getAllByRole('button')[1]);
    }

    it('cria a tarefa com tipo, prioridade, pessoa, horas, prazo e checklist', async () => {
      await abrirNova();

      expect(modal().getByRole('heading', { name: /Nova Tarefa/ })).toBeInTheDocument();
      expect(salvar(/Criar Tarefa/)).toBeDisabled();

      fireEvent.change(campoTitulo(), { target: { value: 'Soldar os terminais' } });
      fireEvent.change(modal().getByPlaceholderText('Descrição (opcional)'), {
        target: { value: 'Usar estanho' },
      });
      fireEvent.click(modal().getByRole('button', { name: '🐛 Bug' }));
      fireEvent.click(modal().getByRole('button', { name: '🔴 Alta' }));
      fireEvent.click(modal().getByRole('button', { name: 'Ana' }));
      fireEvent.change(modal().getByRole('spinbutton'), { target: { value: '2.5' } });
      fireEvent.change(campoPrazo(), { target: { value: '2026-12-10' } });
      fireEvent.change(campoItem(), { target: { value: 'Limpar a ponta' } });
      fireEvent.keyDown(campoItem(), { key: 'Enter' });
      fireEvent.change(campoItem(), { target: { value: 'Aplicar o estanho' } });
      fireEvent.click(campoItem().nextElementSibling as HTMLElement);

      expect(salvar(/Criar Tarefa/)).toBeEnabled();
      fireEvent.click(salvar(/Criar Tarefa/));

      expect(await screen.findByText('Tarefa criada! 📋')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_tasks', 'insert')[0].payload).toEqual({
        title: 'Soldar os terminais',
        description: 'Usar estanho',
        priority: 'alta',
        assigned_to: null,
        assigned_to_name: null,
        assigned_users: [{ id: 'u-ana', name: 'Ana Lima' }],
        assigned_cargo: null,
        estimated_hours: 2.5,
        due_date: '2026-12-10',
        task_type: 'bug',
        checklist: [
          { id: expect.any(String), text: 'Limpar a ponta', done: false },
          { id: expect.any(String), text: 'Aplicar o estanho', done: false },
        ],
        project_id: 'p1',
        status: 'pendente',
      });
      expect(document.querySelector('div.fixed.inset-0')).toBeNull();
      await waitFor(() => expect(buscasFeitas('project_tasks')).toBe(2));
    });

    it('o que fica em branco vai para o banco como nulo, com tipo "tarefa" e prioridade "média"', async () => {
      await abrirNova();

      fireEvent.change(campoTitulo(), { target: { value: 'Só o título' } });
      fireEvent.click(salvar(/Criar Tarefa/));

      expect(await screen.findByText('Tarefa criada! 📋')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_tasks', 'insert')[0].payload).toEqual({
        title: 'Só o título',
        description: null,
        priority: 'media',
        assigned_to: null,
        assigned_to_name: null,
        assigned_users: [],
        assigned_cargo: null,
        estimated_hours: null,
        due_date: null,
        task_type: 'tarefa',
        checklist: [],
        project_id: 'p1',
        status: 'pendente',
      });
    });

    it('o checklist do formulário conta os itens feitos, marca, desmarca e remove', async () => {
      await abrirNova();

      fireEvent.change(campoItem(), { target: { value: 'Cortar' } });
      fireEvent.keyDown(campoItem(), { key: 'Enter' });
      fireEvent.change(campoItem(), { target: { value: 'Soldar' } });
      fireEvent.keyDown(campoItem(), { key: 'Enter' });
      expect(modal().getByText('0/2')).toBeInTheDocument();
      expect(campoItem()).toHaveValue('');

      fireEvent.click(modal().getAllByRole('checkbox')[0]);
      expect(modal().getByText('1/2')).toBeInTheDocument();
      expect(modal().getByText('Cortar')).toHaveClass('line-through');

      // O X de cada item é o botão que vem depois do texto
      fireEvent.click(modal().getByText('Soldar').nextElementSibling as HTMLElement);
      expect(modal().queryByText('Soldar')).not.toBeInTheDocument();
      expect(modal().getByText('1/1')).toBeInTheDocument();
    });

    it('item em branco não entra no checklist', async () => {
      await abrirNova();

      fireEvent.change(campoItem(), { target: { value: '   ' } });
      fireEvent.keyDown(campoItem(), { key: 'Enter' });

      expect(modal().queryAllByRole('checkbox')).toHaveLength(0);
    });

    it('"Equipe Toda" escolhe todos os membros; cargo e pessoas se excluem', async () => {
      await abrirNova();
      const lucas = () => modal().getByRole('button', { name: 'Lucas' });
      const ana = () => modal().getByRole('button', { name: 'Ana' });
      const cargo = () => modal().getByRole('combobox');

      expect(
        within(cargo())
          .getAllByRole('option')
          .map(opcao => opcao.textContent),
      ).toEqual(['— Nenhum cargo —', 'Elétrica · Baterias e inversor', 'Mecânica']);

      fireEvent.click(modal().getByRole('button', { name: 'Equipe Toda' }));
      expect(lucas()).toHaveClass('text-ohmega-green');
      expect(ana()).toHaveClass('text-ohmega-green');

      fireEvent.click(ana());
      expect(ana()).not.toHaveClass('text-ohmega-green');
      expect(lucas()).toHaveClass('text-ohmega-green');

      fireEvent.change(cargo(), { target: { value: 'Mecânica' } });
      expect(lucas()).not.toHaveClass('text-ohmega-green');
      expect(cargo()).toHaveValue('Mecânica');
      expect(modal().getByText(/Todos com cargo "Mecânica" serão notificados/)).toBeInTheDocument();

      fireEvent.click(lucas());
      expect(cargo()).toHaveValue('');
      expect(modal().queryByText(/serão notificados/)).not.toBeInTheDocument();
    });

    it('tarefa para um cargo grava o cargo e nenhuma pessoa', async () => {
      await abrirNova();

      fireEvent.change(campoTitulo(), { target: { value: 'Revisar a bateria' } });
      fireEvent.click(modal().getByRole('button', { name: 'Ana' }));
      fireEvent.change(modal().getByRole('combobox'), { target: { value: 'Elétrica' } });
      fireEvent.click(salvar(/Criar Tarefa/));

      expect(await screen.findByText('Tarefa criada! 📋')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_tasks', 'insert')[0].payload).toMatchObject({
        assigned_cargo: 'Elétrica',
        assigned_users: [],
        assigned_to: null,
      });
    });

    it('editar abre com os dados da tarefa e grava só essa tarefa', async () => {
      await abrirEdicao('Montar o chassi');

      expect(modal().getByRole('heading', { name: /Editar Tarefa/ })).toBeInTheDocument();
      expect(campoTitulo()).toHaveValue('Montar o chassi');
      expect(modal().getByPlaceholderText('Descrição (opcional)')).toHaveValue('Aço 1020');
      expect(modal().getByRole('spinbutton')).toHaveValue(3);
      expect(campoPrazo()).toHaveValue('2026-11-30');
      expect(modal().getByText('1/2')).toBeInTheDocument();
      expect(modal().getByRole('button', { name: 'Ana' })).toHaveClass('text-ohmega-green');
      expect(modal().getByRole('button', { name: '🐛 Bug' })).toHaveClass('border-current');
      expect(modal().getByRole('button', { name: '🔴 Alta' })).toHaveClass('border-current');

      fireEvent.change(campoTitulo(), { target: { value: 'Montar o chassi do carro' } });
      fireEvent.click(salvar(/Salvar Alterações/));

      expect(await screen.findByText('Tarefa atualizada! ✏️')).toBeInTheDocument();
      const update = fakeSupabase.callsTo('project_tasks', 'update')[0];
      expect(update.filters).toEqual([['eq', 'id', 't1']]);
      expect(update.payload).toEqual({
        title: 'Montar o chassi do carro',
        description: 'Aço 1020',
        priority: 'alta',
        assigned_to: null,
        assigned_to_name: null,
        assigned_users: [{ id: 'u-ana', name: 'Ana Lima' }],
        assigned_cargo: null,
        estimated_hours: 3,
        due_date: '2026-11-30',
        task_type: 'bug',
        checklist: [
          { id: 'k1', text: 'Cortar', done: true },
          { id: 'k2', text: 'Soldar', done: false },
        ],
      });
      expect(fakeSupabase.callsTo('project_tasks', 'insert')).toHaveLength(0);
      await waitFor(() => expect(buscasFeitas('project_tasks')).toBe(2));
    });

    it('tarefa de uma pessoa só abre com ela como responsável e mantém o nome ao salvar', async () => {
      await abrirEdicao('Programar o inversor');

      fireEvent.click(salvar(/Salvar Alterações/));

      expect(await screen.findByText('Tarefa atualizada! ✏️')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_tasks', 'update')[0].payload).toMatchObject({
        assigned_to: 'u-me',
        assigned_to_name: 'Lucas Souza',
        assigned_users: [],
      });
    });

    it('depois de editar, "Nova Tarefa" abre em branco', async () => {
      await abrirEdicao('Montar o chassi');
      fireEvent.click(modal().getAllByRole('button')[0]);
      expect(document.querySelector('div.fixed.inset-0')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: /Nova Tarefa/ }));

      expect(modal().getByRole('heading', { name: /Nova Tarefa/ })).toBeInTheDocument();
      expect(campoTitulo()).toHaveValue('');
      expect(modal().queryAllByRole('checkbox')).toHaveLength(0);
      expect(modal().getByRole('button', { name: '📋 Tarefa' })).toHaveClass('border-current');
      expect(modal().getByRole('button', { name: '🟡 Média' })).toHaveClass('border-current');
    });

    it('se o salvamento falha, mostra o erro e mantém o modal aberto com o que foi digitado', async () => {
      falhaEm = 'project_tasks:insert';
      await abrirNova();
      fireEvent.change(campoTitulo(), { target: { value: 'Soldar' } });

      fireEvent.click(salvar(/Criar Tarefa/));

      expect(await screen.findByText('⚡ Curto-circuito! rede caiu')).toBeInTheDocument();
      expect(campoTitulo()).toHaveValue('Soldar');
      expect(salvar(/Criar Tarefa/)).toBeEnabled();
      expect(buscasFeitas('project_tasks')).toBe(1);
    });

    it('enquanto grava, o botão mostra "Salvando..." e não deixa enviar de novo', async () => {
      let liberar: () => void = () => {};
      const segurada = new Promise<FakeResult>(resolve => {
        liberar = () => resolve({});
      });
      await abrirNova();
      fakeSupabase.setTable('project_tasks', call =>
        call.op === 'insert' ? segurada : { data: banco.tarefas },
      );
      fireEvent.change(campoTitulo(), { target: { value: 'Soldar' } });

      fireEvent.click(salvar(/Criar Tarefa/));

      expect(await modal().findByRole('button', { name: /Salvando/ })).toBeDisabled();
      await act(async () => {
        liberar();
      });
      expect(await screen.findByText('Tarefa criada! 📋')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_tasks', 'insert')).toHaveLength(1);
    });

    it('clicar no fundo fecha o modal sem gravar', async () => {
      await abrirNova();
      fireEvent.change(campoTitulo(), { target: { value: 'Rascunho' } });

      fireEvent.click(camada());

      expect(document.querySelector('div.fixed.inset-0')).toBeNull();
      expect(fakeSupabase.callsTo('project_tasks', 'insert')).toHaveLength(0);
    });
  });

  describe('aba Membros', () => {
    const linhaMembro = (nome: string) =>
      screen.getByText(nome, { selector: 'p' }).closest('div.rounded-2xl') as HTMLElement;

    async function abrirAbaMembros(role = 'member') {
      await abrir(role);
      fireEvent.click(aba('Membros'));
    }

    it('lista os membros com a função e as horas registradas de cada um', async () => {
      await abrirAbaMembros();

      expect(screen.getByText('Membros do Projeto (2)')).toBeInTheDocument();
      const lucas = within(linhaMembro('Lucas Souza'));
      expect(lucas.getByText('lider')).toBeInTheDocument();
      expect(lucas.getByText('2h registradas')).toBeInTheDocument();
      const ana = within(linhaMembro('Ana Lima'));
      expect(ana.getByText('membro')).toBeInTheDocument();
      expect(ana.getByText('1.5h registradas')).toBeInTheDocument();
    });

    it('sem membros, mostra o aviso', async () => {
      banco.membros = [];
      await abrirAbaMembros();

      expect(screen.getByText('Membros do Projeto (0)')).toBeInTheDocument();
      expect(screen.getByText('Nenhum membro adicionado ainda.')).toBeInTheDocument();
    });

    it('conta sem permissão não vê "Adicionar" nem a lixeira', async () => {
      await abrirAbaMembros('public');

      expect(screen.queryByRole('button', { name: /Adicionar/ })).not.toBeInTheDocument();
      expect(within(linhaMembro('Ana Lima')).queryByRole('button')).not.toBeInTheDocument();
    });

    it('adicionar oferece só quem ainda não está no projeto, grava, audita e recarrega', async () => {
      await abrirAbaMembros();

      fireEvent.click(screen.getByRole('button', { name: /Adicionar/ }));
      expect(modal().getByRole('heading', { name: 'Adicionar Membro' })).toBeInTheDocument();
      const conta = modal().getByRole('combobox');
      expect(
        within(conta)
          .getAllByRole('option')
          .map(opcao => opcao.textContent),
      ).toEqual(['Selecione...', 'Bia Costa']);
      expect(modal().getByRole('button', { name: /Adicionar Membro/ })).toBeDisabled();
      expect(modal().getByRole('button', { name: 'membro' })).toHaveClass('text-ohmega-green');

      fireEvent.change(conta, { target: { value: 'u-bia' } });
      fireEvent.click(modal().getByRole('button', { name: 'auxiliar' }));
      fireEvent.click(modal().getByRole('button', { name: /Adicionar Membro/ }));

      expect(await screen.findByText('Bia Costa adicionado ao projeto! ⚡')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_members', 'insert')[0].payload).toEqual({
        project_id: 'p1',
        user_id: 'u-bia',
        role: 'auxiliar',
      });
      expect(logAudit).toHaveBeenCalledWith(
        'Adicionou membro ao projeto',
        'Bia Costa → Carro elétrico',
        'project',
        'p1',
      );
      expect(document.querySelector('div.fixed.inset-0')).toBeNull();
      await waitFor(() => expect(buscasFeitas('project_members')).toBe(2));
    });

    it('o modal reaberto começa sem conta escolhida e com a função "membro"', async () => {
      await abrirAbaMembros();
      fireEvent.click(screen.getByRole('button', { name: /Adicionar/ }));
      fireEvent.change(modal().getByRole('combobox'), { target: { value: 'u-bia' } });
      fireEvent.click(modal().getByRole('button', { name: 'lider' }));
      fireEvent.click(modal().getByRole('button', { name: /Adicionar Membro/ }));
      await screen.findByText('Bia Costa adicionado ao projeto! ⚡');

      fireEvent.click(screen.getByRole('button', { name: /Adicionar/ }));

      expect(modal().getByRole('combobox')).toHaveValue('');
      expect(modal().getByRole('button', { name: 'membro' })).toHaveClass('text-ohmega-green');
      expect(modal().getByRole('button', { name: 'lider' })).not.toHaveClass('text-ohmega-green');
    });

    it('se a gravação falha, mostra o erro, mantém o modal e não audita', async () => {
      falhaEm = 'project_members:insert';
      await abrirAbaMembros();
      fireEvent.click(screen.getByRole('button', { name: /Adicionar/ }));
      fireEvent.change(modal().getByRole('combobox'), { target: { value: 'u-bia' } });

      fireEvent.click(modal().getByRole('button', { name: /Adicionar Membro/ }));

      expect(await screen.findByText('🔥 Fusível queimado! rede caiu')).toBeInTheDocument();
      expect(modal().getByRole('heading', { name: 'Adicionar Membro' })).toBeInTheDocument();
      expect(logAudit).not.toHaveBeenCalled();
    });

    it('remover apaga só aquele membro, avisa e recarrega', async () => {
      await abrirAbaMembros();

      fireEvent.click(within(linhaMembro('Ana Lima')).getByRole('button'));

      expect(await screen.findByText('Membro removido.')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_members', 'delete')[0].filters).toEqual([
        ['eq', 'id', 'm2'],
      ]);
      await waitFor(() => expect(buscasFeitas('project_members')).toBe(2));
    });
  });

  describe('aba Arquivos', () => {
    const cartaoArquivo = (nome: string) =>
      screen.getAllByRole('link', { name: nome })[0].closest('div.group') as HTMLElement;
    const entrada = () => document.querySelector('input[type="file"]') as HTMLInputElement;

    async function abrirAbaArquivos(role = 'member') {
      await abrir(role);
      fireEvent.click(aba('Arquivos'));
    }

    it('lista os arquivos: imagem com miniatura, os outros com ícone, e quem enviou', async () => {
      await abrirAbaArquivos();

      expect(screen.getByText('Arquivos (2)')).toBeInTheDocument();
      const pdf = screen.getByRole('link', { name: 'esquema.pdf' });
      expect(pdf).toHaveAttribute('href', 'https://arquivos.test/esquema.pdf');
      expect(pdf).toHaveAttribute('target', '_blank');
      expect(within(cartaoArquivo('esquema.pdf')).queryByRole('img')).not.toBeInTheDocument();
      expect(screen.getAllByRole('link', { name: 'foto.png' })).toHaveLength(2);
      expect(screen.getByRole('img', { name: 'foto.png' })).toHaveAttribute(
        'src',
        'https://arquivos.test/foto.png',
      );
      expect(screen.getByText('Ana Lima · 20/11/2026')).toBeInTheDocument();
      expect(screen.getByText('Lucas Souza · 21/11/2026')).toBeInTheDocument();
    });

    it('sem arquivos, mostra o aviso', async () => {
      banco.arquivos = [];
      await abrirAbaArquivos();

      expect(screen.getByText('Arquivos (0)')).toBeInTheDocument();
      expect(screen.getByText('Nenhum arquivo enviado ainda.')).toBeInTheDocument();
    });

    it('conta sem permissão não vê "Enviar Arquivo" nem a lixeira', async () => {
      await abrirAbaArquivos('public');

      expect(screen.queryByText('Enviar Arquivo')).not.toBeInTheDocument();
      expect(within(cartaoArquivo('esquema.pdf')).queryByRole('button')).not.toBeInTheDocument();
    });

    it('enviar manda para o bucket, grava o registro com o endereço público e avisa', async () => {
      await abrirAbaArquivos();
      const arquivo = new File(['conteúdo'], 'planta.final.png', { type: 'image/png' });

      fireEvent.change(entrada(), { target: { files: [arquivo] } });

      expect(await screen.findByText('Arquivo enviado! 📎')).toBeInTheDocument();
      expect(fakeSupabase.uploads).toHaveLength(1);
      const { bucket, path, file, options } = fakeSupabase.uploads[0];
      expect(bucket).toBe('project-files');
      expect(path).toMatch(/^p1\/\d+-planta\.final\.png$/);
      expect(file).toBe(arquivo);
      expect(options).toEqual({ upsert: true });
      expect(fakeSupabase.callsTo('project_files', 'insert')[0].payload).toEqual({
        project_id: 'p1',
        name: 'planta.final.png',
        file_url: `https://arquivos.test/project-files/${path}`,
        file_type: 'png',
        uploaded_by: 'u-me',
        uploaded_by_name: 'Lucas Souza',
      });
      await waitFor(() => expect(buscasFeitas('project_files')).toBe(2));
    });

    it('enquanto envia, o botão mostra "Enviando..." e o campo fica desligado', async () => {
      let liberar: () => void = () => {};
      const segurada = new Promise<FakeResult>(resolve => {
        liberar = () => resolve({});
      });
      await abrirAbaArquivos();
      fakeSupabase.setTable('project_files', call =>
        call.op === 'insert' ? segurada : { data: banco.arquivos },
      );

      fireEvent.change(entrada(), { target: { files: [new File(['x'], 'a.pdf')] } });

      expect(await screen.findByText('Enviando...')).toBeInTheDocument();
      expect(entrada()).toBeDisabled();
      await act(async () => {
        liberar();
      });
      expect(await screen.findByText('Arquivo enviado! 📎')).toBeInTheDocument();
      expect(screen.getByText('Enviar Arquivo')).toBeInTheDocument();
      expect(entrada()).toBeEnabled();
    });

    it('se o envio ao storage falha, avisa e não grava o registro', async () => {
      fakeSupabase.failUploadsWith({ message: 'Bucket cheio' });
      await abrirAbaArquivos();

      fireEvent.change(entrada(), { target: { files: [new File(['x'], 'a.pdf')] } });

      expect(await screen.findByText('🔥 Fusível queimado! Bucket cheio')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_files', 'insert')).toHaveLength(0);
      expect(screen.getByText('Enviar Arquivo')).toBeInTheDocument();
    });

    it('fechar a janela de escolha sem arquivo não faz nada', async () => {
      await abrirAbaArquivos();

      fireEvent.change(entrada(), { target: { files: [] } });

      expect(fakeSupabase.uploads).toHaveLength(0);
      expect(screen.queryByText('Enviando...')).not.toBeInTheDocument();
    });

    it('apagar remove só aquele registro, avisa e recarrega a lista', async () => {
      await abrirAbaArquivos();

      fireEvent.click(within(cartaoArquivo('esquema.pdf')).getByRole('button'));

      expect(await screen.findByText('Arquivo removido.')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('project_files', 'delete')[0].filters).toEqual([
        ['eq', 'id', 'f1'],
      ]);
      await waitFor(() => expect(buscasFeitas('project_files')).toBe(2));
    });
  });

  describe('aba Comentários', () => {
    const campo = () => screen.getByPlaceholderText('Escreva um comentário...');
    const enviar = () => campo().nextElementSibling as HTMLButtonElement;

    async function abrirAbaComentarios() {
      await abrir();
      fireEvent.click(aba('Comentários'));
    }

    it('lista os comentários com autor, data e texto', async () => {
      await abrirAbaComentarios();

      expect(screen.getByText('Comentários (1)')).toBeInTheDocument();
      expect(screen.getByText('Ana Lima')).toBeInTheDocument();
      expect(screen.getByText('Bora testar amanhã')).toBeInTheDocument();
      const quando = new Date('2026-12-01T15:30:00Z').toLocaleString('pt-BR', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
      expect(screen.getByText(quando)).toBeInTheDocument();
    });

    it('sem comentários, convida a escrever o primeiro', async () => {
      banco.comentarios = [];
      await abrirAbaComentarios();

      expect(screen.getByText('Comentários (0)')).toBeInTheDocument();
      expect(screen.getByText('Nenhum comentário ainda. Seja o primeiro! 💬')).toBeInTheDocument();
    });

    it('o botão de enviar fica desligado sem texto ou só com espaços', async () => {
      await abrirAbaComentarios();
      expect(enviar()).toBeDisabled();

      fireEvent.change(campo(), { target: { value: '   ' } });
      expect(enviar()).toBeDisabled();

      fireEvent.change(campo(), { target: { value: 'oi' } });
      expect(enviar()).toBeEnabled();
    });

    it('envia o comentário sem os espaços das pontas, limpa o campo e recarrega', async () => {
      await abrirAbaComentarios();

      fireEvent.change(campo(), { target: { value: '  Ótimo trabalho!  ' } });
      fireEvent.click(enviar());

      await waitFor(() => expect(campo()).toHaveValue(''));
      expect(fakeSupabase.callsTo('project_comments', 'insert')[0].payload).toEqual({
        project_id: 'p1',
        user_id: 'u-me',
        user_name: 'Lucas Souza',
        content: 'Ótimo trabalho!',
      });
      await waitFor(() => expect(buscasFeitas('project_comments')).toBe(2));
    });
  });

  describe('tempo real', () => {
    const emitir = (evento: string, tabela: string, payload: unknown) =>
      act(() => {
        fakeSupabase.emitRealtime(evento, tabela, payload);
      });

    it('assina os comentários e as tarefas do projeto e cancela ao sair da página', async () => {
      const { unmount } = await abrir();
      expect(fakeSupabase.activeSubscriptions).toBe(2);

      unmount();

      expect(fakeSupabase.activeSubscriptions).toBe(0);
    });

    it('tarefa criada, movida e apagada por outra pessoa muda o quadro sem buscar de novo', async () => {
      await abrir();
      const nova = tarefa('t5', { title: 'Calibrar o sensor', status: 'pendente' });

      emitir('INSERT', 'project_tasks', { new: nova });
      expect(within(coluna('Pendente')).getByText('Calibrar o sensor')).toBeInTheDocument();

      emitir('UPDATE', 'project_tasks', {
        new: { ...nova, status: 'em_andamento' },
        old: { id: 't5' },
      });
      expect(within(coluna('Em Andamento')).getByText('Calibrar o sensor')).toBeInTheDocument();
      expect(within(coluna('Pendente')).queryByText('Calibrar o sensor')).not.toBeInTheDocument();

      emitir('DELETE', 'project_tasks', { old: { id: 't5' } });
      expect(screen.queryByText('Calibrar o sensor')).not.toBeInTheDocument();
      expect(buscasFeitas('project_tasks')).toBe(1);
    });

    it('avisa quando uma tarefa atualizada está com você', async () => {
      await abrir();

      emitir('UPDATE', 'project_tasks', { new: TAREFAS[1], old: { id: 't2' } });

      expect(
        await screen.findByText('⚡ Você foi atribuído à tarefa: "Programar o inversor"'),
      ).toBeInTheDocument();
    });

    it('não avisa quando a tarefa atualizada é de outra pessoa, nem quando uma tarefa sua é criada ou apagada', async () => {
      await abrir();

      emitir('UPDATE', 'project_tasks', { new: TAREFAS[0], old: { id: 't1' } });
      emitir('INSERT', 'project_tasks', {
        new: tarefa('t6', { title: 'Minha nova', assigned_to: 'u-me' }),
      });
      emitir('DELETE', 'project_tasks', { old: { id: 't2' } });

      expect(screen.getByText('Minha nova')).toBeInTheDocument();
      expect(screen.queryByText(/Você foi atribuído/)).not.toBeInTheDocument();
    });

    it('comentário novo entra na lista mesmo com outra aba aberta, e uma vez só', async () => {
      await abrir();
      const chegou = {
        id: 'c2',
        project_id: 'p1',
        user_id: 'u-bia',
        user_name: 'Bia Costa',
        content: 'Chegou agora',
        created_at: '2026-12-02T11:00:00Z',
      };

      emitir('INSERT', 'project_comments', { new: chegou });
      emitir('INSERT', 'project_comments', { new: chegou });
      fireEvent.click(aba('Comentários'));

      expect(screen.getByText('Comentários (2)')).toBeInTheDocument();
      expect(screen.getAllByText('Chegou agora')).toHaveLength(1);
    });
  });

  describe('aviso por e-mail ao criar tarefa para outra pessoa', () => {
    const DADOS_PROJETO = PROJETO as ProjetoDetalhado;
    const CONSULTA_AVISO = 'email, name, notif_email';

    function montar(profileId = 'u-me') {
      return renderHook(() =>
        useTarefasProjeto({
          id: 'p1',
          project: DADOS_PROJETO,
          profileId,
          allUsers: USUARIOS,
          tasks: [],
          setTasks: vi.fn(),
          addToast: vi.fn(),
          reload: vi.fn(async () => {}),
        }),
      );
    }

    /** Abre o formulário de nova tarefa, preenche e salva. */
    async function criar(
      hook: ReturnType<typeof montar>,
      responsavel: string,
      prazo = '2026-12-10',
    ) {
      act(() => hook.result.current.openCreateTask());
      act(() =>
        hook.result.current.setTaskForm(form => ({
          ...form,
          title: 'Soldar',
          assigned_to: responsavel,
          due_date: prazo,
        })),
      );
      await act(async () => {
        await hook.result.current.handleSaveTask();
      });
    }

    /** A conta que recebe a tarefa, como o banco a devolve na consulta do aviso. */
    function contaAvisada(conta: {
      email: string | null;
      name: string | null;
      notif_email: boolean;
    }) {
      fakeSupabase.setTable('users', call =>
        call.columns === CONSULTA_AVISO ? { data: [conta] } : { data: USUARIOS },
      );
    }

    const consultasDeAviso = () =>
      fakeSupabase.callsTo('users', 'select').filter(call => call.columns === CONSULTA_AVISO);

    it('manda o e-mail com o endereço, o nome, o título, o projeto, o link e o prazo', async () => {
      vi.mocked(isEmailConfigured).mockReturnValue(true);
      contaAvisada({ email: 'ana@ohmega.dev', name: 'Ana Lima', notif_email: true });
      const hook = montar();

      await criar(hook, 'u-ana');

      expect(consultasDeAviso()).toHaveLength(1);
      expect(consultasDeAviso()[0].filters).toEqual([['eq', 'id', 'u-ana']]);
      expect(sendTaskAssignedEmail).toHaveBeenCalledTimes(1);
      expect(sendTaskAssignedEmail).toHaveBeenCalledWith(
        'ana@ohmega.dev',
        'Ana Lima',
        'Soldar',
        'Carro elétrico',
        'p1',
        '2026-12-10',
      );
    });

    it('sem prazo o e-mail vai sem data, e sem nome na conta o nome é "Membro"', async () => {
      vi.mocked(isEmailConfigured).mockReturnValue(true);
      contaAvisada({ email: 'ana@ohmega.dev', name: null, notif_email: true });
      const hook = montar();

      await criar(hook, 'u-ana', '');

      expect(sendTaskAssignedEmail).toHaveBeenCalledWith(
        'ana@ohmega.dev',
        'Membro',
        'Soldar',
        'Carro elétrico',
        'p1',
        undefined,
      );
    });

    it('não manda se a pessoa desligou os e-mails ou a conta não tem endereço', async () => {
      vi.mocked(isEmailConfigured).mockReturnValue(true);
      contaAvisada({ email: 'ana@ohmega.dev', name: 'Ana Lima', notif_email: false });
      await criar(montar(), 'u-ana');
      contaAvisada({ email: null, name: 'Ana Lima', notif_email: true });
      await criar(montar(), 'u-ana');

      expect(consultasDeAviso()).toHaveLength(2);
      expect(sendTaskAssignedEmail).not.toHaveBeenCalled();
    });

    it('não consulta nem manda com o serviço de e-mail desligado', async () => {
      contaAvisada({ email: 'ana@ohmega.dev', name: 'Ana Lima', notif_email: true });

      await criar(montar(), 'u-ana');

      expect(consultasDeAviso()).toHaveLength(0);
      expect(sendTaskAssignedEmail).not.toHaveBeenCalled();
    });

    it('não consulta nem manda quando a tarefa é para quem está criando', async () => {
      vi.mocked(isEmailConfigured).mockReturnValue(true);
      contaAvisada({ email: 'lucas@ohmega.dev', name: 'Lucas Souza', notif_email: true });

      await criar(montar('u-me'), 'u-me');

      expect(consultasDeAviso()).toHaveLength(0);
      expect(sendTaskAssignedEmail).not.toHaveBeenCalled();
    });

    it('não manda ao editar uma tarefa, só ao criar', async () => {
      vi.mocked(isEmailConfigured).mockReturnValue(true);
      contaAvisada({ email: 'ana@ohmega.dev', name: 'Ana Lima', notif_email: true });
      const hook = montar();

      act(() => hook.result.current.openEditTask(tarefa('t9', { assigned_to: 'u-ana' })));
      await act(async () => {
        await hook.result.current.handleSaveTask();
      });

      expect(fakeSupabase.callsTo('project_tasks', 'update')).toHaveLength(1);
      expect(consultasDeAviso()).toHaveLength(0);
      expect(sendTaskAssignedEmail).not.toHaveBeenCalled();
    });
  });
});
