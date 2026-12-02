import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, screen, within } from '@testing-library/react';

const { mockNavigate } = vi.hoisted(() => ({ mockNavigate: vi.fn() }));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});
vi.mock('../lib/supabase', async () => {
  const { fakeSupabase } = await import('./fakeSupabase');
  return { supabase: fakeSupabase.client, isSupabaseConfigured: true };
});
vi.mock('../features/auth/useAuth', async () => {
  const { fakeAuthModule } = await import('./pageTestUtils');
  return fakeAuthModule();
});
// A frase do dia é sorteada: aqui ela é fixa para o teste poder conferir o texto.
vi.mock('../lib/funMessages', async importOriginal => ({
  ...(await importOriginal<typeof import('../lib/funMessages')>()),
  getMotivationalMessage: () => 'Frase do dia de teste.',
}));

import Dashboard from '../pages/Dashboard';
import { changelog } from '../data/changelog';
import { fakeSupabase } from './fakeSupabase';
import { makeProfile, renderPage, testAuth } from './pageTestUtils';

const NOW = new Date('2026-12-02T12:00:00Z');
const agora = (offsetMs: number) => new Date(NOW.getTime() - offsetMs).toISOString();

function evento(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: `Evento ${id}`,
    event_date: '2026-12-10',
    start_time: null,
    end_time: null,
    event_type: 'geral',
    custom_emoji: null,
    custom_color: null,
    recurrence_type: 'none',
    recurrence_end_date: null,
    status: 'pendente',
    ...overrides,
  };
}

const EVENTOS = [
  evento('e0', {
    title: 'Daily do laboratório',
    event_date: '2026-12-02',
    start_time: '09:00:00',
    end_time: '09:30:00',
    event_type: 'reuniao',
  }),
  evento('e1', { title: 'Reunião de planejamento', event_date: '2026-12-05' }),
  evento('e2', { title: 'Entrega do relatório', event_date: '2026-11-28' }),
  evento('e3', { title: 'Visita antiga', event_date: '2026-11-20', status: 'concluido' }),
  evento('e4', { title: 'Competição final', event_date: '2026-12-20' }),
];
const PROJETOS = [
  {
    id: 'p1',
    title: 'Carro elétrico',
    start_date: '2026-11-01',
    end_date: '2026-12-15',
    status: 'ativo',
    priority: 'alta',
    cover_color: null,
  },
  {
    id: 'p2',
    title: 'Moto elétrica',
    start_date: null,
    end_date: '2026-11-20',
    status: 'ativo',
    priority: 'media',
    cover_color: null,
  },
];
const TAREFAS = [
  {
    id: 't1',
    title: 'Montar o inversor',
    status: 'em_andamento',
    priority: 'alta',
    assigned_to: 'u-me',
    assigned_users: [],
    project_id: 'p1',
    due_date: '2026-12-10',
    projects: { title: 'Carro elétrico' },
  },
  {
    id: 't2',
    title: 'Revisar o esquemático',
    status: 'revisao',
    priority: 'baixa',
    assigned_to: null,
    assigned_users: [{ id: 'u-me' }],
    project_id: 'p2',
    due_date: null,
    projects: null,
  },
  {
    id: 't3',
    title: 'Tarefa de outra pessoa',
    status: 'pendente',
    priority: 'media',
    assigned_to: 'u-outra',
    assigned_users: [],
    project_id: 'p1',
    due_date: null,
    projects: null,
  },
];
const FEED = [
  {
    id: 'a1',
    user_name: 'Ana',
    action: 'Criou evento',
    details: 'Evento: Daily',
    created_at: agora(5 * 60 * 1000),
  },
  {
    id: 'a2',
    user_name: 'Bia',
    action: 'Ação inventada',
    details: null,
    created_at: agora(3 * 3600 * 1000),
  },
];

function configurarBanco() {
  fakeSupabase.setTable('events', { data: EVENTOS });
  fakeSupabase.setTable('event_members', call =>
    call.filters.some(f => f[0] === 'eq' && f[1] === 'user_id')
      ? {
          data: [
            { event_id: 'e1', completed: false },
            { event_id: 'e4', completed: true },
          ],
        }
      : {
          data: [
            { event_id: 'e1', completed: true },
            { event_id: 'e1', completed: false },
          ],
        },
  );
  fakeSupabase.setTable('audit_log', call => {
    if (call.columns === 'created_at') {
      return {
        data: [
          { created_at: agora(1 * 86400000) },
          { created_at: agora(2 * 86400000) },
          { created_at: agora(9 * 86400000) },
        ],
      };
    }
    if (call.columns === 'user_name, action, details') {
      return {
        data: [
          { user_name: 'Ana', action: 'Criou evento', details: 'Evento: Daily' },
          { user_name: 'Bia', action: 'Fez login', details: null },
        ],
      };
    }
    return { data: FEED };
  });
  fakeSupabase.setTable('projects', call =>
    call.columns === 'id' ? { data: [{ id: 'p1' }, { id: 'p2' }] } : { data: PROJETOS },
  );
  fakeSupabase.setTable('project_tasks', { data: TAREFAS });
}

async function abrir(overrides: Parameters<typeof makeProfile>[0] = {}) {
  testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas Cites', role: 'member', ...overrides });
  renderPage(<Dashboard />);
  await screen.findByRole('heading', { name: 'Painel de Controle' });
}

const valorDa = (rotulo: string) =>
  screen.getByText(rotulo).parentElement?.querySelector('p:last-child')?.textContent;

describe('página Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fakeSupabase.reset();
    configurarBanco();
    vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra o carregamento e depois o painel, com a saudação pelo primeiro nome', async () => {
    testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas Cites', role: 'member' });
    renderPage(<Dashboard />);
    expect(screen.getByText('Energizando o sistema...')).toBeInTheDocument();

    expect(await screen.findByRole('heading', { name: 'Painel de Controle' })).toBeInTheDocument();
    expect(screen.getByText('Lucas', { selector: 'span.font-bold' })).toBeInTheDocument();
  });

  it('só pede as colunas usadas (nunca select *)', async () => {
    await abrir();

    const selects = fakeSupabase.calls.filter(call => call.op === 'select');
    expect(selects.length).toBeGreaterThanOrEqual(9);
    expect(selects.every(call => call.columns && !call.columns.startsWith('*'))).toBe(true);
    expect(selects.every(call => call.columns !== '*')).toBe(true);
  });

  it('as quatro métricas: eventos do mês, próximos, atrasados e projetos ativos', async () => {
    await abrir();

    // Dezembro: e0, e1, e4 + a entrega do Carro (15/12)
    expect(valorDa('Eventos este mês')).toBe('4');
    expect(valorDa('Próximos eventos')).toBe('3');
    // Atrasados: o relatório (28/11) e a entrega da Moto (20/11)
    expect(valorDa('Atrasados')).toBe('2');
    expect(valorDa('Projetos ativos')).toBe('2');
  });

  it('o próximo evento mostra a data e o horário e leva para a Agenda', async () => {
    await abrir();

    const cartao = screen.getByText('Próximo Evento').closest('div.rounded-2xl') as HTMLElement;
    expect(within(cartao).getByText(/Daily do laboratório/)).toBeInTheDocument();
    expect(within(cartao).getByText(/quarta-feira, 2 de dezembro/)).toBeInTheDocument();
    expect(within(cartao).getByText('09:00 às 09:30')).toBeInTheDocument();

    fireEvent.click(within(cartao).getByRole('button', { name: /Ver na Agenda/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/agenda');
  });

  it('sem nenhum evento futuro, convida a ir para a Agenda', async () => {
    fakeSupabase.setTable('events', {
      data: [evento('e3', { event_date: '2026-11-20', status: 'concluido' })],
    });
    await abrir();

    expect(screen.getByText('Nenhum evento agendado')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ir para Agenda/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/agenda');
  });

  it('"Minha Agenda" lista os eventos em que a pessoa está marcada, com o progresso do grupo', async () => {
    await abrir();

    const caixa = screen.getByText('Minha Agenda').closest('div.rounded-2xl') as HTMLElement;
    expect(within(caixa).getByText('1 pendente')).toBeInTheDocument();
    expect(within(caixa).getByText(/Reunião de planejamento/)).toBeInTheDocument();
    // O evento já concluído por ela (e4) não aparece
    expect(within(caixa).queryByText(/Competição final/)).not.toBeInTheDocument();
    // Metade do grupo concluiu o e1
    const barra = within(caixa)
      .getByText(/Reunião de planejamento/)
      .closest('div')
      ?.querySelector('div[style*="width"]');
    expect(barra).toHaveStyle({ width: '50%' });
  });

  it('o sino avisa dos atrasos e o painel lista cada um com os dias de atraso', async () => {
    await abrir();
    const sino = document.querySelector('header button.relative') as HTMLElement;
    expect(within(sino).getByText('2')).toBeInTheDocument();

    fireEvent.click(sino);

    expect(screen.getByText('2 em atraso')).toBeInTheDocument();
    const painel = screen.getByText('Notificações').closest('div.absolute') as HTMLElement;
    const itens = within(painel)
      .getAllByRole('button')
      .filter(b => b.className.includes('border-l-4'));
    // Do mais recente para o mais antigo: o relatório (4 dias) e a Moto (12 dias)
    expect(itens.map(b => b.textContent)).toEqual([
      expect.stringContaining('Entrega do relatório'),
      expect.stringContaining('Moto elétrica'),
    ]);
    expect(within(itens[0]).getByText('4 dias de atraso')).toBeInTheDocument();
    expect(within(itens[1]).getByText('12 dias de atraso')).toBeInTheDocument();

    fireEvent.click(within(painel).getByRole('button', { name: /Abrir Agenda/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/agenda');
    expect(screen.queryByText('2 em atraso')).not.toBeInTheDocument();
  });

  it('sem atrasos o painel diz que está tudo em dia e o sino não tem número', async () => {
    fakeSupabase.setTable('events', { data: [evento('e1', { event_date: '2026-12-05' })] });
    fakeSupabase.setTable('projects', call =>
      call.columns === 'id' ? { data: [] } : { data: [] },
    );
    await abrir();
    const sino = document.querySelector('header button.relative') as HTMLElement;
    expect(sino.querySelector('span')).toBeNull();

    fireEvent.click(sino);

    expect(screen.getByText(/Tudo em dia! Sem atrasos/)).toBeInTheDocument();
    expect(screen.queryByText(/Eventos em Atraso/)).not.toBeInTheDocument();
  });

  it('o quadro "Eventos em Atraso" mostra a contagem e cada evento', async () => {
    await abrir();

    const quadro = screen
      .getByText('Eventos em Atraso (2)')
      .closest('div.rounded-2xl') as HTMLElement;
    expect(within(quadro).getByText(/Entrega do relatório/)).toBeInTheDocument();
    expect(within(quadro).getByText('28 de nov. de 2026')).toBeInTheDocument();
    fireEvent.click(within(quadro).getByText(/Entrega do relatório/));
    expect(mockNavigate).toHaveBeenCalledWith('/agenda');
  });

  it('"Próximos Eventos" lista os 6 que vêm a seguir, em ordem', async () => {
    await abrir();

    const quadro = screen
      .getByRole('heading', { name: 'Próximos Eventos' })
      .closest('div.rounded-2xl') as HTMLElement;
    const titulos = within(quadro)
      .getAllByText(/^\W*\s*Evento|Daily|Reunião|Competição/)
      .map(el => el.textContent);
    expect(titulos.join('|')).toMatch(
      /Daily do laboratório.*Reunião de planejamento.*Competição final/,
    );
    fireEvent.click(within(quadro).getByRole('button', { name: /Ver todos/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/agenda');
  });

  describe('calendário do mês', () => {
    it('mostra o mês, os eventos de cada dia (com "+N" quando passam de 2) e abre a Agenda ao clicar', async () => {
      fakeSupabase.setTable('events', {
        data: [
          evento('a', { title: 'Primeiro', event_date: '2026-12-10' }),
          evento('b', { title: 'Segundo', event_date: '2026-12-10' }),
          evento('c', { title: 'Terceiro', event_date: '2026-12-10' }),
        ],
      });
      await abrir();

      expect(screen.getByText('Agenda • Dezembro 2026')).toBeInTheDocument();
      expect(screen.getAllByText(/Primeiro/).length).toBeGreaterThan(0);
      expect(screen.getByText('+1')).toBeInTheDocument();
      const dia10 = screen
        .getAllByText('10')
        .find(el => el.className.includes('text-right')) as HTMLElement;

      fireEvent.click(dia10.closest('div.cursor-pointer') as HTMLElement);

      expect(mockNavigate).toHaveBeenCalledWith('/agenda');
    });

    it('os botões mudam o mês e "Hoje" volta para o atual', async () => {
      await abrir();
      const calendario = screen
        .getByText('Agenda • Dezembro 2026')
        .closest('div.rounded-2xl') as HTMLElement;
      const [anterior, hoje, proximo] = within(calendario).getAllByRole('button').slice(0, 3);

      fireEvent.click(anterior);
      expect(screen.getByText('Agenda • Novembro 2026')).toBeInTheDocument();
      fireEvent.click(proximo);
      fireEvent.click(proximo);
      expect(screen.getByText('Agenda • Janeiro 2027')).toBeInTheDocument();

      fireEvent.click(hoje);
      expect(screen.getByText('Agenda • Dezembro 2026')).toBeInTheDocument();
    });
  });

  describe('feed de atividade', () => {
    it('mostra quem fez o quê, o ícone da ação e há quanto tempo', async () => {
      await abrir();

      const feed = screen.getByText('Atividade Recente').closest('div.rounded-2xl') as HTMLElement;
      expect(within(feed).getByText('Ana')).toBeInTheDocument();
      expect(within(feed).getByText('criou evento')).toBeInTheDocument();
      expect(within(feed).getByText('Evento: Daily')).toBeInTheDocument();
      expect(within(feed).getByText('📅')).toBeInTheDocument();
      expect(within(feed).getByText('há 5min')).toBeInTheDocument();
      expect(within(feed).getByText('há 3h')).toBeInTheDocument();
      // Ação que não está na tabela de ícones usa o bloco de notas
      expect(within(feed).getByText('📝')).toBeInTheDocument();

      fireEvent.click(within(feed).getByRole('button', { name: /Ver auditoria completa/ }));
      expect(mockNavigate).toHaveBeenCalledWith('/auditoria');
    });

    it('uma ação nova chega ao vivo no topo e o feed guarda só as 10 últimas', async () => {
      const dez = Array.from({ length: 10 }, (_, i) => ({
        id: `x${i}`,
        user_name: `Pessoa ${i}`,
        action: 'Criou evento',
        details: null,
        created_at: agora(60000),
      }));
      fakeSupabase.setTable('audit_log', call =>
        call.columns === 'id, user_name, action, details, created_at'
          ? { data: dez }
          : { data: [] },
      );
      await abrir();
      expect(fakeSupabase.activeSubscriptions).toBe(1);

      act(() => {
        fakeSupabase.emitRealtime('INSERT', 'audit_log', {
          new: {
            id: 'novo',
            user_name: 'Recém-chegada',
            action: 'Fez login',
            details: null,
            created_at: agora(1000),
          },
        });
      });

      const feed = screen.getByText('Atividade Recente').closest('div.rounded-2xl') as HTMLElement;
      expect(within(feed).getByText('Recém-chegada')).toBeInTheDocument();
      expect(within(feed).queryByText('Pessoa 9')).not.toBeInTheDocument();
      expect(within(feed).getByText('Pessoa 0')).toBeInTheDocument();
    });

    it('sem registros, avisa; e ao sair da página cancela a assinatura', async () => {
      fakeSupabase.setTable('audit_log', { data: [] });
      testAuth.profile = makeProfile({ id: 'u-me', role: 'member' });
      const view = renderPage(<Dashboard />);
      await screen.findByRole('heading', { name: 'Painel de Controle' });
      expect(screen.getByText('Nenhuma atividade registrada ainda.')).toBeInTheDocument();

      view.unmount();

      expect(fakeSupabase.activeSubscriptions).toBe(0);
    });
  });

  it('"Minhas Tarefas" mostra só as da pessoa, com o status, o projeto e o prazo, e abre o projeto', async () => {
    await abrir();

    const quadro = screen.getByText('Minhas Tarefas').closest('div.rounded-2xl') as HTMLElement;
    expect(within(quadro).getByText('2 pendentes')).toBeInTheDocument();
    expect(within(quadro).getByText('Montar o inversor')).toBeInTheDocument();
    expect(within(quadro).getByText('Em andamento')).toBeInTheDocument();
    expect(within(quadro).getByText('Carro elétrico')).toBeInTheDocument();
    expect(within(quadro).getByText('10 de dez.')).toBeInTheDocument();
    // A tarefa sem o projeto embutido pega o título do mapa de projetos
    expect(within(quadro).getByText('Moto elétrica')).toBeInTheDocument();
    expect(within(quadro).getByText('Revisão')).toBeInTheDocument();
    expect(within(quadro).queryByText('Tarefa de outra pessoa')).not.toBeInTheDocument();

    fireEvent.click(within(quadro).getByText('Montar o inversor'));
    expect(mockNavigate).toHaveBeenCalledWith('/projetos/p1');
    fireEvent.click(within(quadro).getByRole('button', { name: /Ver projetos/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/projetos');
  });

  it('sem tarefas atribuídas, avisa', async () => {
    fakeSupabase.setTable('project_tasks', { data: [TAREFAS[2]] });
    await abrir();

    expect(screen.getByText('Nenhuma tarefa atribuída a você')).toBeInTheDocument();
  });

  it('o comparativo da semana mostra a diferença para a semana passada', async () => {
    await abrir();

    // Duas ações nesta semana e uma na anterior
    expect(screen.getByText('Sua atividade esta semana')).toBeInTheDocument();
    expect(screen.getByText(/↑\s*1 vs semana passada/)).toBeInTheDocument();
  });

  it('"Atividade de hoje" e "Última Atualização" fecham a página', async () => {
    await abrir();

    const hoje = screen.getByText('Atividade de hoje').closest('div.rounded-2xl') as HTMLElement;
    expect(within(hoje).getByText('2 ações')).toBeInTheDocument();
    expect(within(hoje).getByText(/Evento: Daily/)).toBeInTheDocument();

    const ultima = screen.getByText('Última Atualização').closest('div.rounded-2xl') as HTMLElement;
    expect(within(ultima).getByText(`v${changelog[0].version}`)).toBeInTheDocument();
    expect(within(ultima).getByText(changelog[0].title)).toBeInTheDocument();
    expect(within(ultima).getByText('Frase do dia de teste.')).toBeInTheDocument();
    fireEvent.click(within(ultima).getByRole('button', { name: /Ver todas as atualizações/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/atualizacoes');
  });

  it('o canto do topo mostra o nome e o cargo e leva ao perfil', async () => {
    await abrir({ role: 'admin' });

    const perfil = screen
      .getByText('Lucas Cites', { selector: 'p.font-bold' })
      .closest('button') as HTMLElement;
    expect(within(perfil).getByText('Administrador')).toBeInTheDocument();
    expect(within(perfil).getByText('L')).toBeInTheDocument();

    fireEvent.click(perfil);
    expect(mockNavigate).toHaveBeenCalledWith('/profile');
  });

  it('conta pendente vê só o aviso de que está em análise', async () => {
    testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas', role: 'public' });
    renderPage(<Dashboard />);

    expect(await screen.findByText('Conta em Análise')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Painel de Controle' })).not.toBeInTheDocument();
    expect(screen.queryByText('Minhas Tarefas')).not.toBeInTheDocument();
  });
});
