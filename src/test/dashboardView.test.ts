import { describe, it, expect } from 'vitest';
import type { EventoBase, ProjetoNaAgenda } from '../features/agenda/types';
import type { MarcaEvento, TarefaDashboard } from '../features/dashboard/types';
import {
  ACTION_ICONS,
  buildProjectMap,
  buildResumo,
  computeWeeklyComparison,
  filterMyTasks,
  getDaysLate,
  timeAgo,
} from '../features/dashboard/view';

function evento(overrides: Partial<EventoBase> & { id: string }): EventoBase {
  return {
    title: 'Evento',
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

function tarefa(overrides: Partial<TarefaDashboard> & { id: string }): TarefaDashboard {
  return {
    title: 'Tarefa',
    status: 'pendente',
    priority: 'media',
    assigned_to: null,
    assigned_users: [],
    project_id: 'p1',
    due_date: null,
    projects: null,
    ...overrides,
  };
}

describe('timeAgo', () => {
  const now = new Date('2026-12-02T12:00:00Z').getTime();
  const ago = (seconds: number) => new Date(now - seconds * 1000).toISOString();

  it('"agora", minutos, horas e dias até uma semana', () => {
    expect(timeAgo(ago(30), now)).toBe('agora');
    expect(timeAgo(ago(5 * 60), now)).toBe('há 5min');
    expect(timeAgo(ago(3 * 3600), now)).toBe('há 3h');
    expect(timeAgo(ago(2 * 86400), now)).toBe('há 2d');
  });

  it('depois de uma semana mostra a data curta', () => {
    expect(timeAgo(ago(10 * 86400), now)).toMatch(/22/);
    expect(timeAgo(ago(10 * 86400), now)).not.toMatch(/^há/);
  });
});

describe('computeWeeklyComparison', () => {
  const now = new Date('2026-12-02T12:00:00Z').getTime();
  const daysAgo = (days: number) => ({ created_at: new Date(now - days * 86400000).toISOString() });

  it('separa as ações dos últimos 7 dias das dos 7 anteriores', () => {
    const rows = [daysAgo(1), daysAgo(3), daysAgo(6), daysAgo(8), daysAgo(13)];
    expect(computeWeeklyComparison(rows, now)).toEqual({ thisWeek: 3, lastWeek: 2 });
  });

  it('sem ações, zeros', () => {
    expect(computeWeeklyComparison([], now)).toEqual({ thisWeek: 0, lastWeek: 0 });
  });
});

describe('filterMyTasks', () => {
  it('pega a tarefa atribuída direto ou pela lista de atribuídos', () => {
    const tasks = [
      tarefa({ id: 'a', assigned_to: 'u1' }),
      tarefa({ id: 'b', assigned_users: [{ id: 'u2' }, { id: 'u1' }] }),
      tarefa({ id: 'c', assigned_to: 'u2', assigned_users: [{ id: 'u2' }] }),
      tarefa({ id: 'd', assigned_users: null }),
      tarefa({ id: 'e', assigned_users: [{}] }),
    ];
    expect(filterMyTasks(tasks, 'u1').map(t => t.id)).toEqual(['a', 'b']);
  });
});

describe('buildProjectMap', () => {
  it('guarda o título de cada projeto pelo id', () => {
    expect(
      buildProjectMap([
        { id: 'p1', title: 'Carro' },
        { id: 'p2', title: 'Moto' },
      ]),
    ).toEqual({ p1: 'Carro', p2: 'Moto' });
  });
});

describe('getDaysLate', () => {
  it('conta os dias entre a data do evento e hoje', () => {
    expect(getDaysLate('2026-12-02', '2026-12-01')).toBe(1);
    expect(getDaysLate('2026-12-02', '2026-11-22')).toBe(10);
    expect(getDaysLate('2026-12-02', '2026-12-02')).toBe(0);
  });
});

describe('ACTION_ICONS', () => {
  it('cada ação conhecida tem um ícone', () => {
    expect(ACTION_ICONS['Criou evento']).toBe('📅');
    expect(ACTION_ICONS['Alterou role']).toBe('🛡️');
    expect(ACTION_ICONS['Ação inventada']).toBeUndefined();
  });
});

describe('buildResumo', () => {
  const todayStr = '2026-12-02';
  const currentDate = new Date(2026, 11, 2);
  const projetos: ProjetoNaAgenda[] = [
    {
      id: 'p1',
      title: 'Carro',
      start_date: '2026-11-01',
      end_date: '2026-12-20',
      status: 'ativo',
      priority: 'alta',
      cover_color: null,
    },
    {
      id: 'p2',
      title: 'Moto',
      start_date: null,
      end_date: '2026-11-10',
      status: 'ativo',
      priority: null,
      cover_color: null,
    },
  ];
  const eventos = [
    evento({ id: 'e1', title: 'Passado pendente', event_date: '2026-11-25' }),
    evento({ id: 'e2', title: 'Passado concluído', event_date: '2026-11-26', status: 'concluido' }),
    evento({ id: 'e3', title: 'Hoje', event_date: '2026-12-02' }),
    evento({ id: 'e4', title: 'Daqui a pouco', event_date: '2026-12-05' }),
    evento({ id: 'e5', title: 'Mais pra frente', event_date: '2026-12-30' }),
  ];
  const resumo = (overrides = {}) =>
    buildResumo({
      rawEvents: eventos,
      projects: projetos,
      myEventMembers: [],
      currentDate,
      todayStr,
      ...overrides,
    });

  it('os próximos eventos são os de hoje em diante, em ordem, e o primeiro é o próximo', () => {
    const r = resumo();
    expect(r.sortedFuture.map(e => e.id)).toEqual(['e3', 'e4', 'e5']);
    expect(r.nextEvent?.id).toBe('e3');
    expect(resumo({ rawEvents: [] }).nextEvent).toBeUndefined();
  });

  it('os atrasados juntam eventos da agenda e dos projetos que passaram sem concluir', () => {
    const r = resumo();
    // e1 (pendente) + a entrega do projeto Moto (10/11) + o início do Carro já passou (concluído, fora)
    expect(r.overdueList.map(e => e.id)).toEqual(['e1', 'proj_end_p2']);
    expect(r.overdueEvents).toBe(2);
  });

  it('conta os eventos do mês mostrado, com os dos projetos', () => {
    // Dezembro: e3, e4, e5 + entrega do Carro (20/12)
    expect(resumo().eventsThisMonth).toBe(4);
    // Novembro: e1, e2 + início do Carro (01/11) + entrega da Moto (10/11)
    expect(resumo({ currentDate: new Date(2026, 10, 15) }).eventsThisMonth).toBe(4);
    // Outubro não tem nada
    expect(resumo({ currentDate: new Date(2026, 9, 15) }).eventsThisMonth).toBe(0);
  });

  it('os eventos do mês incluem as repetições expandidas', () => {
    const semanal = evento({
      id: 'w',
      event_date: '2026-12-01',
      recurrence_type: 'weekly',
      recurrence_end_date: '2026-12-22',
    });
    const r = resumo({ rawEvents: [semanal] });
    expect(r.allEvents.filter(e => e._isRecurrence).map(e => e.event_date)).toEqual([
      '2026-12-01',
      '2026-12-08',
      '2026-12-15',
      '2026-12-22',
    ]);
  });

  it('"minha agenda" são os próximos 5 eventos das marcas pendentes', () => {
    const muitos = Array.from({ length: 7 }, (_, i) =>
      evento({ id: `m${i}`, event_date: `2026-12-${String(10 + i).padStart(2, '0')}` }),
    );
    const marcas: MarcaEvento[] = [
      ...muitos.map(e => ({ event_id: e.id, completed: false })),
      { event_id: 'e4', completed: true },
    ];

    const r = resumo({ rawEvents: [...eventos, ...muitos], myEventMembers: marcas });

    expect(r.myPending).toHaveLength(7);
    expect(r.myUpcomingEvents.map(e => e.id)).toEqual(['m0', 'm1', 'm2', 'm3', 'm4']);
  });

  it('marca já concluída não entra nem nos pendentes nem na agenda', () => {
    const r = resumo({ myEventMembers: [{ event_id: 'e4', completed: true }] });
    expect(r.myPending).toEqual([]);
    expect(r.myUpcomingEvents).toEqual([]);
  });
});
