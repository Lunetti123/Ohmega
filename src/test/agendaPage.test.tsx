import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';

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
vi.mock('../lib/audit', () => ({ logAudit: vi.fn() }));

import Agenda from '../pages/Agenda';
import { logAudit } from '../lib/audit';
import { fakeSupabase } from './fakeSupabase';
import { makeProfile, renderPage, testAuth } from './pageTestUtils';

const NOW = new Date('2026-12-02T12:00:00Z');

function evento(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: `Evento ${id}`,
    description: null,
    event_date: '2026-12-10',
    start_time: null,
    end_time: null,
    event_type: 'geral',
    custom_emoji: null,
    custom_color: null,
    recurrence_type: 'none',
    recurrence_end_date: null,
    location: null,
    priority: 'media',
    status: 'pendente',
    created_by: 'u-outra',
    created_by_name: 'Marta',
    notify_1week: false,
    notify_1day: false,
    ...overrides,
  };
}

const EVENTOS = [
  evento('e1', {
    title: 'Reunião de planejamento',
    description: 'Pauta do semestre',
    event_date: '2026-12-05',
    start_time: '14:00:00',
    end_time: '15:30:00',
    event_type: 'reuniao',
    priority: 'alta',
    location: 'Sala 12',
    created_by: 'u-me',
    created_by_name: 'Lucas',
  }),
  evento('e2', { title: 'Prova de circuitos', event_date: '2026-12-05', event_type: 'prova' }),
  evento('e3', {
    title: 'Treino semanal',
    event_date: '2026-12-01',
    event_type: 'atividade',
    recurrence_type: 'weekly',
    recurrence_end_date: '2026-12-22',
    created_by: 'u-me',
    created_by_name: 'Lucas',
  }),
  evento('e4', { title: 'Entrega atrasada', event_date: '2026-11-28' }),
  evento('e5', { title: 'Visita concluída', event_date: '2026-12-03', status: 'concluido' }),
];
const PROJETOS = [
  {
    id: 'p1',
    title: 'Carro elétrico',
    status: 'ativo',
    type: 'projeto',
    start_date: '2026-11-01',
    end_date: '2026-12-18',
    cover_color: null,
    priority: 'alta',
  },
];
const USUARIOS = [
  { id: 'u-me', name: 'Lucas', email: 'lucas@ohmega.dev', role: 'member', avatar_url: null },
  { id: 'u-ana', name: 'Ana Souza', email: 'ana@ohmega.dev', role: 'member', avatar_url: null },
  { id: 'u-bia', name: 'Bia Lima', email: 'bia@ohmega.dev', role: 'member', avatar_url: null },
];
const MARCAS = [
  { id: 'm1', event_id: 'e1', user_id: 'u-me', completed: false },
  { id: 'm2', event_id: 'e1', user_id: 'u-ana', completed: true },
];

function configurarBanco() {
  fakeSupabase.setTable('events', call =>
    call.op === 'select' ? { data: EVENTOS } : { data: { id: 'novo' } },
  );
  fakeSupabase.setTable('users', { data: USUARIOS });
  fakeSupabase.setTable('event_members', call => (call.op === 'select' ? { data: MARCAS } : {}));
  fakeSupabase.setTable('projects', { data: PROJETOS });
}

async function abrir(role: 'member' | 'admin' = 'member') {
  testAuth.profile = makeProfile({ id: 'u-me', name: 'Lucas', role });
  renderPage(<Agenda />);
  await screen.findByRole('heading', { name: /Agenda Oficial/ });
}

/** O cartão do calendário: o mês e a grade (o painel lateral repete os títulos dos eventos). */
const calendario = () =>
  screen.getByRole('heading', { name: /^\w+ \d{4}$/ }).closest('div.rounded-2xl') as HTMLElement;

/** O modal que está aberto (detalhes, criar ou editar). */
const modal = () => within(document.querySelector('div.fixed.inset-0') as HTMLElement);

function abrirDetalhes(titulo: string | RegExp) {
  fireEvent.click(within(calendario()).getAllByText(titulo)[0]);
}

describe('página Agenda', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    fakeSupabase.reset();
    configurarBanco();
    vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra o carregamento e depois o mês de hoje com os eventos nos dias certos', async () => {
    testAuth.profile = makeProfile({ id: 'u-me', role: 'member' });
    renderPage(<Agenda />);
    expect(screen.getByText('Carregando o circuito da agenda...')).toBeInTheDocument();

    expect(await screen.findByRole('heading', { name: /Agenda Oficial/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dezembro 2026' })).toBeInTheDocument();
    const grade = within(calendario());
    expect(grade.getByText(/Reunião de planejamento/)).toBeInTheDocument();
    expect(grade.getByText(/Prova de circuitos/)).toBeInTheDocument();
    // O evento semanal aparece em cada semana, e o do mês passado não está nesta grade
    expect(grade.getAllByText(/Treino semanal/)).toHaveLength(4);
    expect(grade.queryByText(/Entrega atrasada/)).not.toBeInTheDocument();
  });

  it('pede só as colunas usadas e fala com as quatro tabelas', async () => {
    await abrir();

    const selects = fakeSupabase.calls.filter(call => call.op === 'select');
    expect(selects.map(call => call.table).sort()).toEqual([
      'event_members',
      'events',
      'projects',
      'users',
    ]);
    expect(selects.every(call => call.columns && !call.columns.includes('*'))).toBe(true);
  });

  it('os botões mudam o mês e "Hoje" volta para o atual', async () => {
    await abrir();
    const [anterior, hoje, proximo] = within(calendario()).getAllByRole('button').slice(0, 3);

    fireEvent.click(anterior);
    expect(screen.getByRole('heading', { name: 'Novembro 2026' })).toBeInTheDocument();
    expect(within(calendario()).getByText(/Entrega atrasada/)).toBeInTheDocument();

    fireEvent.click(proximo);
    fireEvent.click(proximo);
    expect(screen.getByRole('heading', { name: 'Janeiro 2027' })).toBeInTheDocument();

    fireEvent.click(hoje);
    expect(screen.getByRole('heading', { name: 'Dezembro 2026' })).toBeInTheDocument();
  });

  describe('dia selecionado', () => {
    it('clicar num dia lista os eventos dele ao lado e clicar de novo desmarca', async () => {
      await abrir();
      expect(screen.getByText('Selecione um dia')).toBeInTheDocument();
      const dia5 = within(calendario()).getByText('5', { selector: 'span' });

      fireEvent.click(dia5);

      const painel = screen
        .getByText(/sábado, 5 de dezembro/)
        .closest('div.rounded-2xl') as HTMLElement;
      expect(within(painel).getByText(/Reunião de planejamento/)).toBeInTheDocument();
      expect(within(painel).getByText(/Prova de circuitos/)).toBeInTheDocument();
      expect(within(painel).getByText('14:00 - 15:30')).toBeInTheDocument();

      fireEvent.click(dia5);
      expect(screen.getByText('Selecione um dia')).toBeInTheDocument();
    });

    it('um dia vazio oferece "+ Criar", que abre o formulário já com a data', async () => {
      await abrir();

      fireEvent.click(within(calendario()).getByText('9', { selector: 'span' }));
      expect(screen.getByText(/Nenhum evento\./)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: '+ Criar' }));

      expect(modal().getByText(/Criar Evento/, { selector: 'h2' })).toBeInTheDocument();
      expect((document.querySelector('input[type="date"]') as HTMLInputElement).value).toBe(
        '2026-12-09',
      );
    });

    it('o evento atrasado aparece marcado no painel', async () => {
      await abrir();
      fireEvent.click(within(calendario()).getAllByRole('button')[0]);

      fireEvent.click(within(calendario()).getByText('28', { selector: 'span' }));

      const painel = screen
        .getByText(/sábado, 28 de novembro/)
        .closest('div.rounded-2xl') as HTMLElement;
      expect(within(painel).getByText('⚠️ Atrasado')).toBeInTheDocument();
    });
  });

  describe('próximos eventos', () => {
    it('lista os de hoje em diante, em ordem, e leva o calendário até o dia do que foi clicado', async () => {
      await abrir();
      const proximos = screen
        .getByRole('heading', { name: 'Próximos Eventos' })
        .closest('div.rounded-2xl') as HTMLElement;
      const titulos = within(proximos)
        .getAllByRole('heading', { level: 5 })
        .map(h => h.textContent);
      expect(titulos).toHaveLength(4);
      expect(titulos[0]).toContain('Visita concluída');
      expect(titulos[1]).toContain('Reunião de planejamento');
      expect(titulos[2]).toContain('Prova de circuitos');
      expect(titulos[3]).toContain('Carro elétrico');
      // Comportamento antigo: a repetição semanal não entra aqui, só a data-base (1 de dezembro)
      expect(titulos.some(t => t?.includes('Treino semanal'))).toBe(false);

      fireEvent.click(within(proximos).getByText(/Visita concluída/));

      expect(screen.getByRole('dialog', { name: 'Detalhes do evento' })).toBeInTheDocument();
      expect(
        screen.getByText(/quinta-feira, 3 de dezembro/, { selector: 'h3' }),
      ).toBeInTheDocument();
    });

    it('o prazo de um projeto leva ao projeto', async () => {
      await abrir();
      const proximos = screen
        .getByRole('heading', { name: 'Próximos Eventos' })
        .closest('div.rounded-2xl') as HTMLElement;

      fireEvent.click(within(proximos).getByText(/Carro elétrico/));

      expect(mockNavigate).toHaveBeenCalledWith('/projetos/p1');
      expect(screen.queryByRole('dialog', { name: 'Detalhes do evento' })).not.toBeInTheDocument();
    });
  });

  describe('projetos na agenda', () => {
    it('o botão mostra quantos projetos há e liga e desliga os prazos deles', async () => {
      await abrir();
      expect(within(calendario()).getAllByText(/Carro elétrico/).length).toBeGreaterThan(0);

      const botao = screen.getByRole('button', { name: /Projetos \(1\)/ });
      fireEvent.click(botao);
      expect(within(calendario()).queryByText(/Carro elétrico/)).not.toBeInTheDocument();

      fireEvent.click(botao);
      expect(within(calendario()).getAllByText(/Carro elétrico/).length).toBeGreaterThan(0);
    });

    it('clicar no prazo de um projeto na grade abre o projeto, não os detalhes', async () => {
      await abrir();

      fireEvent.click(within(calendario()).getByText(/Carro elétrico/, { selector: 'div.italic' }));

      expect(mockNavigate).toHaveBeenCalledWith('/projetos/p1');
      expect(screen.queryByRole('dialog', { name: 'Detalhes do evento' })).not.toBeInTheDocument();
    });
  });

  describe('filtros', () => {
    it('o painel abre e fecha, filtra a grade e o "Limpar" desfaz', async () => {
      await abrir();
      expect(screen.queryByText('Todos os tipos')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));
      fireEvent.change(screen.getByDisplayValue('Todos os tipos'), { target: { value: 'prova' } });

      expect(within(calendario()).getByText(/Prova de circuitos/)).toBeInTheDocument();
      expect(within(calendario()).queryByText(/Reunião de planejamento/)).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
      expect(within(calendario()).getByText(/Reunião de planejamento/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));
      expect(screen.queryByText('Todos os tipos')).not.toBeInTheDocument();
    });

    it('filtra por status e por prioridade', async () => {
      await abrir();
      fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));

      fireEvent.change(screen.getByDisplayValue('Todos os status'), {
        target: { value: 'concluido' },
      });
      expect(within(calendario()).getByText(/Visita concluída/)).toBeInTheDocument();
      expect(within(calendario()).queryByText(/Reunião de planejamento/)).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
      fireEvent.change(screen.getByDisplayValue('Todas prioridades'), {
        target: { value: 'alta' },
      });
      expect(within(calendario()).getByText(/Reunião de planejamento/)).toBeInTheDocument();
      expect(within(calendario()).queryByText(/Prova de circuitos/)).not.toBeInTheDocument();
    });
  });

  describe('modo lista', () => {
    it('agrupa por mês, marca os atrasados e mostra local, responsáveis e progresso', async () => {
      await abrir();

      fireEvent.click(screen.getByRole('button', { name: 'Lista' }));

      expect(screen.getByRole('heading', { name: 'Novembro 2026' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Dezembro 2026' })).toBeInTheDocument();
      const atrasada = screen
        .getByText('Entrega atrasada')
        .closest('div.border-l-4') as HTMLElement;
      expect(within(atrasada).getByText('⚠️ Atrasado')).toBeInTheDocument();
      const reuniao = screen
        .getByText('Reunião de planejamento')
        .closest('div.border-l-4') as HTMLElement;
      expect(within(reuniao).getByText('Sala 12')).toBeInTheDocument();
      expect(within(reuniao).getByText('2 membros')).toBeInTheDocument();
      expect(within(reuniao).getByText('50% (1/2)')).toBeInTheDocument();
      expect(within(reuniao).getByText(/Alta/)).toBeInTheDocument();
    });

    it('clicar numa linha abre os detalhes; sem resultado, avisa', async () => {
      await abrir();
      fireEvent.click(screen.getByRole('button', { name: 'Lista' }));

      fireEvent.click(screen.getByText('Reunião de planejamento'));
      expect(screen.getByRole('dialog', { name: 'Detalhes do evento' })).toBeInTheDocument();
      fireEvent.click(modal().getAllByRole('button')[0]);

      fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));
      fireEvent.change(screen.getByDisplayValue('Todos os tipos'), { target: { value: 'visita' } });
      expect(screen.getByText('Nenhum evento encontrado')).toBeInTheDocument();
    });
  });

  describe('detalhes do evento', () => {
    it('mostra os dados, o status, os responsáveis com o progresso e o botão de concluir só para a própria pessoa', async () => {
      await abrir();

      abrirDetalhes(/Reunião de planejamento/);

      const detalhes = modal();
      expect(
        detalhes.getByRole('heading', { name: 'Reunião de planejamento' }),
      ).toBeInTheDocument();
      expect(detalhes.getByText('Reunião', { selector: 'span.rounded-full' })).toBeInTheDocument();
      expect(detalhes.getByText('Pauta do semestre')).toBeInTheDocument();
      expect(detalhes.getByText('14:00 - 15:30')).toBeInTheDocument();
      expect(detalhes.getByText('Sala 12')).toBeInTheDocument();
      expect(detalhes.getByText('Lucas', { selector: 'p.text-white' })).toBeInTheDocument();
      expect(detalhes.getByText('1/2 concluídos (50%)')).toBeInTheDocument();
      expect(detalhes.getByText('Ana Souza')).toBeInTheDocument();
      expect(detalhes.getAllByRole('button', { name: /Concluir/ })).toHaveLength(1);
    });

    it('quem criou o evento vê Editar e Apagar; quem não criou, não', async () => {
      await abrir();

      abrirDetalhes(/Reunião de planejamento/);
      expect(modal().getByRole('button', { name: /Editar/ })).toBeInTheDocument();
      expect(modal().getByRole('button', { name: /Apagar/ })).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'Escape' });
      fireEvent.click(modal().getAllByRole('button')[0]);

      abrirDetalhes(/Prova de circuitos/);
      expect(modal().queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
      expect(modal().queryByRole('button', { name: /Apagar/ })).not.toBeInTheDocument();
    });

    it('o administrador pode editar e apagar o evento dos outros', async () => {
      await abrir('admin');

      abrirDetalhes(/Prova de circuitos/);

      expect(modal().getByRole('button', { name: /Editar/ })).toBeInTheDocument();
      expect(modal().getByRole('button', { name: /Apagar/ })).toBeInTheDocument();
    });

    it('troca o status, grava, audita e o modal já mostra o novo', async () => {
      await abrir();
      abrirDetalhes(/Reunião de planejamento/);

      fireEvent.click(modal().getByRole('button', { name: 'Concluído' }));

      expect(await screen.findByText('Status atualizado.')).toBeInTheDocument();
      const update = fakeSupabase.callsTo('events', 'update')[0];
      expect(update.payload).toEqual({ status: 'concluido' });
      expect(update.filters).toEqual([['eq', 'id', 'e1']]);
      expect(logAudit).toHaveBeenCalledWith(
        'Alterou status',
        'Novo status: concluido',
        'event',
        'e1',
      );
      expect(modal().getByRole('heading', { name: 'Reunião de planejamento' }).className).toContain(
        'line-through',
      );
    });

    it('"Concluir ✓" marca a parte da pessoa e grava quem e quando', async () => {
      await abrir();
      abrirDetalhes(/Reunião de planejamento/);

      fireEvent.click(modal().getByRole('button', { name: /Concluir/ }));

      expect(await screen.findByText('Marcado como concluído! ✅')).toBeInTheDocument();
      const update = fakeSupabase.callsTo('event_members', 'update')[0];
      expect(update.payload).toMatchObject({ completed: true, completed_by_name: 'Lucas' });
      // O relógio de mentira anda junto com o real (shouldAdvanceTime): aceita alguns milissegundos
      const quando = new Date((update.payload as { completed_at: string }).completed_at).getTime();
      expect(quando).toBeGreaterThanOrEqual(NOW.getTime());
      expect(quando - NOW.getTime()).toBeLessThan(5000);
      expect(update.filters).toEqual([['eq', 'id', 'm1']]);
      expect(logAudit).toHaveBeenCalledWith(
        'Marcou como concluído',
        'Evento ID: e1',
        'event',
        'e1',
      );
    });

    it('quem já concluiu vê "Desmarcar", que tira a marca', async () => {
      fakeSupabase.setTable('event_members', call =>
        call.op === 'select'
          ? { data: [{ id: 'm1', event_id: 'e1', user_id: 'u-me', completed: true }] }
          : {},
      );
      await abrir();
      abrirDetalhes(/Reunião de planejamento/);

      fireEvent.click(modal().getByRole('button', { name: 'Desmarcar' }));

      expect(await screen.findByText('Marcação removida.')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('event_members', 'update')[0].payload).toMatchObject({
        completed: false,
        completed_at: null,
      });
      expect(logAudit).toHaveBeenCalledWith('Desmarcou conclusão', 'Evento ID: e1', 'event', 'e1');
    });

    it('apagar pede confirmação, apaga o evento e fecha os detalhes', async () => {
      await abrir();
      abrirDetalhes(/Reunião de planejamento/);

      fireEvent.click(modal().getByRole('button', { name: /Apagar/ }));
      expect(fakeSupabase.callsTo('events', 'delete')).toHaveLength(0);
      expect(
        screen.getByText(
          'Essa ação apagará o evento e todas as suas repetições. Não dá pra desfazer!',
        ),
      ).toBeInTheDocument();
      const overlays = document.querySelectorAll('div.fixed.inset-0');
      fireEvent.click(
        within(overlays[overlays.length - 1] as HTMLElement).getByRole('button', {
          name: 'Apagar',
        }),
      );

      expect(await screen.findByText('Descarregado com segurança. ⚡')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('events', 'delete')[0].filters).toEqual([['eq', 'id', 'e1']]);
      expect(logAudit).toHaveBeenCalledWith('Apagou evento', 'ID: e1', 'event', 'e1');
      expect(screen.queryByRole('dialog', { name: 'Detalhes do evento' })).not.toBeInTheDocument();
    });

    it('apagar uma repetição apaga o evento original', async () => {
      await abrir();
      // A segunda ocorrência do treino semanal (8 de dezembro)
      fireEvent.click(within(calendario()).getByText('8', { selector: 'span' }));
      const painel = screen
        .getByText(/terça-feira, 8 de dezembro/)
        .closest('div.rounded-2xl') as HTMLElement;
      fireEvent.click(within(painel).getByText(/Treino semanal/));

      fireEvent.click(modal().getByRole('button', { name: /Apagar/ }));
      const overlays = document.querySelectorAll('div.fixed.inset-0');
      fireEvent.click(
        within(overlays[overlays.length - 1] as HTMLElement).getByRole('button', {
          name: 'Apagar',
        }),
      );

      await screen.findByText('Descarregado com segurança. ⚡');
      expect(fakeSupabase.callsTo('events', 'delete')[0].filters).toEqual([['eq', 'id', 'e3']]);
    });
  });

  describe('criar evento', () => {
    async function abrirFormulario() {
      await abrir();
      fireEvent.click(screen.getByRole('button', { name: /Novo Evento/ }));
    }
    const titulo = () => screen.getByPlaceholderText('Título do evento *');

    it('abre com a data de hoje e nada mais preenchido', async () => {
      await abrirFormulario();

      expect(modal().getByRole('heading', { name: /Criar Evento/ })).toBeInTheDocument();
      expect(titulo()).toHaveValue('');
      expect((document.querySelector('input[type="date"]') as HTMLInputElement).value).toBe(
        '2026-12-02',
      );
      expect(modal().getByRole('button', { name: /Criar Evento/ })).toBeDisabled();
    });

    it('cria o evento com as pessoas marcadas, audita e atualiza a agenda', async () => {
      await abrirFormulario();
      fireEvent.change(titulo(), { target: { value: 'Revisão do projeto' } });
      fireEvent.click(modal().getByRole('button', { name: /Reunião/ }));
      fireEvent.click(modal().getByRole('button', { name: /Semanal/ }));
      fireEvent.click(modal().getByRole('button', { name: /Ana Souza/ }));
      fireEvent.click(modal().getByRole('button', { name: /Bia Lima/ }));
      expect(modal().getByText('Membros Responsáveis (2)')).toBeInTheDocument();
      fireEvent.click(modal().getByRole('button', { name: /Criar Evento/ }));

      expect(await screen.findByText('Evento energizado! 📅')).toBeInTheDocument();
      expect(fakeSupabase.callsTo('events', 'insert')[0].payload).toMatchObject({
        title: 'Revisão do projeto',
        event_date: '2026-12-02',
        event_type: 'reuniao',
        custom_emoji: '📋',
        recurrence_type: 'weekly',
        status: 'pendente',
        created_by: 'u-me',
        created_by_name: 'Lucas',
      });
      expect(fakeSupabase.callsTo('event_members', 'insert')[0].payload).toEqual([
        { event_id: 'novo', user_id: 'u-ana' },
        { event_id: 'novo', user_id: 'u-bia' },
      ]);
      expect(logAudit).toHaveBeenCalledWith(
        'Criou evento',
        'Evento: Revisão do projeto',
        'event',
        'novo',
      );
      expect(document.querySelector('div.fixed.inset-0')).toBeNull();
      expect(localStorage.getItem('agenda_evento_rascunho')).toBeNull();
    });

    it('sem ninguém marcado não mexe na tabela de marcas', async () => {
      await abrirFormulario();
      fireEvent.change(titulo(), { target: { value: 'Só eu' } });
      fireEvent.click(modal().getByRole('button', { name: /Criar Evento/ }));

      await screen.findByText('Evento energizado! 📅');
      expect(fakeSupabase.callsTo('event_members', 'insert')).toHaveLength(0);
    });

    it('"Marcar todos" marca todas as contas e, com todas marcadas, desmarca', async () => {
      await abrirFormulario();

      fireEvent.click(modal().getByRole('button', { name: 'Marcar todos' }));
      expect(modal().getByText('Membros Responsáveis (3)')).toBeInTheDocument();
      fireEvent.click(modal().getByRole('button', { name: 'Desmarcar todos' }));
      expect(modal().getByText('Membros Responsáveis (0)')).toBeInTheDocument();
    });

    it('a busca de responsável filtra a lista pelo nome ou e-mail', async () => {
      await abrirFormulario();

      fireEvent.change(screen.getByPlaceholderText('Buscar membro...'), {
        target: { value: 'bia@' },
      });

      expect(modal().getByRole('button', { name: /Bia Lima/ })).toBeInTheDocument();
      expect(modal().queryByRole('button', { name: /Ana Souza/ })).not.toBeInTheDocument();
    });

    it('título curto demais não grava e mostra o motivo', async () => {
      await abrirFormulario();
      fireEvent.change(titulo(), { target: { value: 'a' } });
      fireEvent.click(modal().getByRole('button', { name: /Criar Evento/ }));

      expect(
        await screen.findByText('O título do evento precisa ter pelo menos 2 caracteres.'),
      ).toBeInTheDocument();
      expect(fakeSupabase.callsTo('events', 'insert')).toHaveLength(0);
    });

    it('erro do banco mostra o aviso e mantém o formulário aberto', async () => {
      fakeSupabase.setTable('events', call =>
        call.op === 'select' ? { data: EVENTOS } : { error: { message: 'permissão negada' } },
      );
      await abrirFormulario();
      fireEvent.change(titulo(), { target: { value: 'Sem permissão' } });
      fireEvent.click(modal().getByRole('button', { name: /Criar Evento/ }));

      expect(await screen.findByText('⚡ Curto-circuito! permissão negada')).toBeInTheDocument();
      expect(titulo()).toBeInTheDocument();
      expect(logAudit).not.toHaveBeenCalled();
    });

    it('o rascunho fica no navegador, a tecla Esc fecha e "Novo Evento" começa limpo de novo', async () => {
      await abrirFormulario();
      fireEvent.change(titulo(), { target: { value: 'Rascunho' } });
      expect(JSON.parse(localStorage.getItem('agenda_evento_rascunho') ?? '{}').title).toBe(
        'Rascunho',
      );

      fireEvent.keyDown(window, { key: 'Escape' });
      await waitFor(() => expect(document.querySelector('div.fixed.inset-0')).toBeNull());

      fireEvent.click(screen.getByRole('button', { name: /Novo Evento/ }));
      expect(titulo()).toHaveValue('');
    });

    it('os seletores de emoji e de cor trocam o emoji e a cor, e um fecha o outro', async () => {
      await abrirFormulario();
      // Há dois "Trocar": o primeiro é do emoji, o segundo da cor
      const trocar = () => modal().getAllByText('Trocar', { selector: 'span' });
      const amostras = () =>
        (trocar()[1].closest('div.relative') as HTMLElement).querySelectorAll(
          'button.rounded-full',
        );

      fireEvent.click(trocar()[0]);
      fireEvent.click(modal().getByRole('button', { name: '🚀' }));
      expect(modal().getByRole('heading', { name: /🚀 Criar Evento/ })).toBeInTheDocument();
      expect(modal().queryByRole('button', { name: '🎮' })).not.toBeInTheDocument();

      // Escolher a cor pinta a amostra e fecha o seletor
      fireEvent.click(trocar()[1]);
      fireEvent.click(amostras()[1]);
      expect(trocar()[1].previousElementSibling).toHaveStyle({ backgroundColor: '#EF4444' });
      expect(amostras()).toHaveLength(0);

      // Abrir um seletor fecha o outro
      fireEvent.click(trocar()[0]);
      expect(modal().getByRole('button', { name: '🎮' })).toBeInTheDocument();
      fireEvent.click(trocar()[1]);
      expect(modal().queryByRole('button', { name: '🎮' })).not.toBeInTheDocument();
      expect(amostras().length).toBeGreaterThan(0);
    });

    it('a repetição pede até quando repetir e o preview resume o evento', async () => {
      await abrirFormulario();
      expect(modal().queryByText('Repetir até:')).not.toBeInTheDocument();
      fireEvent.change(titulo(), { target: { value: 'Treino' } });

      fireEvent.click(modal().getByRole('button', { name: /Quinzenal/ }));

      expect(modal().getByText('Repetir até:')).toBeInTheDocument();
      expect(modal().getByText(/Quinzenal/, { selector: 'p.text-xs' })).toBeInTheDocument();
    });
  });

  describe('editar evento', () => {
    it('abre com os dados do evento e as pessoas já marcadas', async () => {
      await abrir();
      abrirDetalhes(/Reunião de planejamento/);

      fireEvent.click(modal().getByRole('button', { name: /Editar/ }));

      expect(screen.queryByRole('dialog', { name: 'Detalhes do evento' })).not.toBeInTheDocument();
      expect(
        modal().getByRole('heading', { name: /Editar: Reunião de planejamento/ }),
      ).toBeInTheDocument();
      expect(screen.getByDisplayValue('Reunião de planejamento')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Sala 12')).toBeInTheDocument();
      expect(screen.getByDisplayValue('2026-12-05')).toBeInTheDocument();
      expect(modal().getByText('Membros Responsáveis (2)')).toBeInTheDocument();
    });

    it('grava os campos, troca as marcas (apaga e marca de novo), audita e avisa', async () => {
      await abrir();
      abrirDetalhes(/Reunião de planejamento/);
      fireEvent.click(modal().getByRole('button', { name: /Editar/ }));

      fireEvent.change(screen.getByDisplayValue('Reunião de planejamento'), {
        target: { value: 'Reunião geral' },
      });
      fireEvent.click(modal().getByRole('button', { name: /Bia Lima/ }));
      fireEvent.click(modal().getByRole('button', { name: /Salvar Alterações/ }));

      expect(await screen.findByText('Circuito atualizado! ✏️')).toBeInTheDocument();
      const update = fakeSupabase.callsTo('events', 'update')[0];
      expect(update.payload).toMatchObject({
        title: 'Reunião geral',
        event_date: '2026-12-05',
        start_time: '14:00:00',
        location: 'Sala 12',
        priority: 'alta',
      });
      expect(update.filters).toEqual([['eq', 'id', 'e1']]);
      expect(fakeSupabase.callsTo('event_members', 'delete')[0].filters).toEqual([
        ['eq', 'event_id', 'e1'],
      ]);
      expect(fakeSupabase.callsTo('event_members', 'insert')[0].payload).toEqual([
        { event_id: 'e1', user_id: 'u-me' },
        { event_id: 'e1', user_id: 'u-ana' },
        { event_id: 'e1', user_id: 'u-bia' },
      ]);
      expect(logAudit).toHaveBeenCalledWith(
        'Editou evento',
        'Evento: Reunião geral',
        'event',
        'e1',
      );
      expect(document.querySelector('div.fixed.inset-0')).toBeNull();
    });

    it('editar uma repetição edita o evento original', async () => {
      await abrir();
      fireEvent.click(within(calendario()).getByText('15', { selector: 'span' }));
      const painel = screen
        .getByText(/terça-feira, 15 de dezembro/)
        .closest('div.rounded-2xl') as HTMLElement;
      fireEvent.click(within(painel).getByText(/Treino semanal/));

      fireEvent.click(modal().getByRole('button', { name: /Editar/ }));

      expect(screen.getByDisplayValue('Treino semanal')).toBeInTheDocument();
      // A data do formulário é a do evento original, não a da ocorrência clicada
      expect(screen.getByDisplayValue('2026-12-01')).toBeInTheDocument();
      fireEvent.click(modal().getByRole('button', { name: /Salvar Alterações/ }));
      await screen.findByText('Circuito atualizado! ✏️');
      expect(fakeSupabase.callsTo('events', 'update')[0].filters).toEqual([['eq', 'id', 'e3']]);
    });
  });
});
