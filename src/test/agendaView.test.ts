import { describe, it, expect } from 'vitest';
import type { EventoAgenda, MembroEvento, UsuarioAgenda } from '../features/agenda/types';
import {
  applyFilters,
  buildEventFields,
  canEditEvent,
  filterUsers,
  findRealEvent,
  formFromEvent,
  getEventMembers,
  getUpcoming,
  groupByMonth,
  groupMembersByEvent,
  toggleAllMembers,
  toggleMember,
} from '../features/agenda/view';
import { EMPTY_EVENT_FORM } from '../features/agenda/eventos';

function evento(overrides: Partial<EventoAgenda> & { id: string }): EventoAgenda {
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
    description: null,
    location: null,
    priority: 'media',
    created_by: 'u1',
    created_by_name: 'Ana',
    notify_1week: false,
    notify_1day: false,
    ...overrides,
  };
}

const todos = { filterType: 'all', filterStatus: 'all', filterPriority: 'all' };

describe('applyFilters', () => {
  const eventos = [
    evento({ id: 'a', event_type: 'reuniao', status: 'pendente', priority: 'alta' }),
    evento({ id: 'b', event_type: 'lab', status: 'concluido', priority: 'baixa' }),
    evento({ id: 'c', event_type: 'reuniao', status: null, priority: null }),
  ];
  const ids = (f: Partial<typeof todos>) =>
    applyFilters(eventos, { ...todos, ...f }).map(e => e.id);

  it('"all" não filtra', () => {
    expect(ids({})).toEqual(['a', 'b', 'c']);
  });

  it('filtra por tipo, status e prioridade', () => {
    expect(ids({ filterType: 'reuniao' })).toEqual(['a', 'c']);
    expect(ids({ filterStatus: 'concluido' })).toEqual(['b']);
    expect(ids({ filterPriority: 'alta' })).toEqual(['a']);
  });

  it('sem status vale "pendente" e sem prioridade vale "média"', () => {
    expect(ids({ filterStatus: 'pendente' })).toEqual(['a', 'c']);
    expect(ids({ filterPriority: 'media' })).toEqual(['c']);
  });

  it('combina os três e não altera a lista recebida', () => {
    expect(
      ids({ filterType: 'reuniao', filterStatus: 'pendente', filterPriority: 'alta' }),
    ).toEqual(['a']);
    expect(eventos).toHaveLength(3);
  });
});

describe('groupByMonth', () => {
  it('agrupa pelo mês e ano, na ordem em que os meses aparecem', () => {
    const grupos = groupByMonth([
      evento({ id: '1', event_date: '2026-11-30' }),
      evento({ id: '2', event_date: '2026-12-01' }),
      evento({ id: '3', event_date: '2026-12-15' }),
      evento({ id: '4', event_date: '2027-01-02' }),
    ]);
    expect(Object.keys(grupos)).toEqual(['Novembro 2026', 'Dezembro 2026', 'Janeiro 2027']);
    expect(grupos['Dezembro 2026'].map(e => e.id)).toEqual(['2', '3']);
  });

  it('lista vazia não tem grupo nenhum', () => {
    expect(groupByMonth([])).toEqual({});
  });
});

describe('marcas de cada evento', () => {
  const marcas: MembroEvento[] = [
    { id: 'm1', event_id: 'e1', user_id: 'u1', completed: false },
    { id: 'm2', event_id: 'e1', user_id: 'u2', completed: true },
    { id: 'm3', event_id: 'e2', user_id: 'u1', completed: null },
  ];

  it('groupMembersByEvent agrupa pelo id do evento', () => {
    const map = groupMembersByEvent(marcas);
    expect(Object.keys(map)).toEqual(['e1', 'e2']);
    expect(map.e1.map(m => m.id)).toEqual(['m1', 'm2']);
  });

  it('getEventMembers usa o evento original quando o id é de uma repetição', () => {
    const map = groupMembersByEvent(marcas);
    expect(getEventMembers(map, 'e1').map(m => m.id)).toEqual(['m1', 'm2']);
    expect(getEventMembers(map, 'e1_2026-12-07').map(m => m.id)).toEqual(['m1', 'm2']);
    expect(getEventMembers(map, 'sem-marcas')).toEqual([]);
  });
});

describe('getUpcoming', () => {
  it('só de hoje em diante, do mais próximo ao mais distante', () => {
    const lista = [
      evento({ id: 'c', event_date: '2026-12-20' }),
      evento({ id: 'a', event_date: '2026-11-01' }),
      evento({ id: 'b', event_date: '2026-12-02' }),
    ];
    expect(getUpcoming(lista, '2026-12-02').map(e => e.id)).toEqual(['b', 'c']);
  });
});

describe('responsáveis', () => {
  const contas: UsuarioAgenda[] = [
    { id: 'u1', name: 'Ana Souza', email: 'ana@ohmega.dev', role: 'member', avatar_url: null },
    { id: 'u2', name: null, email: 'bruno@ufmt.br', role: 'member', avatar_url: null },
    { id: 'u3', name: 'Carla', email: null, role: 'admin', avatar_url: null },
  ];

  it('filterUsers busca no nome ou no e-mail, sem diferenciar maiúsculas', () => {
    expect(filterUsers(contas, '').map(c => c.id)).toEqual(['u1', 'u2', 'u3']);
    expect(filterUsers(contas, 'ANA').map(c => c.id)).toEqual(['u1']);
    expect(filterUsers(contas, 'ufmt').map(c => c.id)).toEqual(['u2']);
    expect(filterUsers(contas, 'zzz')).toEqual([]);
  });

  it('toggleMember marca e desmarca sem mexer na lista original', () => {
    const lista = ['u1'];
    expect(toggleMember(lista, 'u2')).toEqual(['u1', 'u2']);
    expect(toggleMember(['u1', 'u2'], 'u1')).toEqual(['u2']);
    expect(lista).toEqual(['u1']);
  });

  it('toggleAllMembers marca todas e, com todas marcadas, desmarca', () => {
    expect(toggleAllMembers([], ['u1', 'u2', 'u3'])).toEqual(['u1', 'u2', 'u3']);
    expect(toggleAllMembers(['u1'], ['u1', 'u2', 'u3'])).toEqual(['u1', 'u2', 'u3']);
    expect(toggleAllMembers(['u1', 'u2', 'u3'], ['u1', 'u2', 'u3'])).toEqual([]);
  });
});

describe('buildEventFields e formFromEvent', () => {
  it('vazio vira null e o resto vai como está', () => {
    expect(
      buildEventFields({
        ...EMPTY_EVENT_FORM,
        title: 'Reunião',
        event_date: '2026-12-10',
        start_time: '14:00',
        custom_emoji: '',
        notify_1w: true,
      }),
    ).toEqual({
      title: 'Reunião',
      description: null,
      event_date: '2026-12-10',
      start_time: '14:00',
      end_time: null,
      event_type: 'geral',
      custom_emoji: null,
      custom_color: '#3B82F6',
      recurrence_type: 'none',
      recurrence_end_date: null,
      location: null,
      priority: 'media',
      status: 'pendente',
      notify_1week: true,
      notify_1day: false,
    });
  });

  it('o formulário de edição começa com os dados do evento e as pessoas marcadas', () => {
    const real = evento({
      id: 'e1',
      title: 'Prova',
      description: 'Capítulos 1 a 3',
      event_date: '2026-12-15',
      start_time: '08:00:00',
      end_time: '10:00:00',
      event_type: 'prova',
      custom_emoji: '📝',
      custom_color: '#DC2626',
      recurrence_type: 'weekly',
      recurrence_end_date: '2027-01-15',
      location: 'Sala 12',
      priority: 'alta',
      status: 'em_andamento',
      notify_1week: true,
      notify_1day: null,
    });

    expect(formFromEvent(real, ['u1', 'u2'])).toEqual({
      title: 'Prova',
      description: 'Capítulos 1 a 3',
      event_date: '2026-12-15',
      start_time: '08:00:00',
      end_time: '10:00:00',
      event_type: 'prova',
      custom_emoji: '📝',
      custom_color: '#DC2626',
      recurrence_type: 'weekly',
      recurrence_end_date: '2027-01-15',
      location: 'Sala 12',
      priority: 'alta',
      status: 'em_andamento',
      selectedMembers: ['u1', 'u2'],
      notify_1w: true,
      notify_1d: false,
    });
  });

  it('campos vazios do banco viram os padrões do formulário', () => {
    const form = formFromEvent(
      evento({
        id: 'e2',
        description: null,
        location: null,
        custom_emoji: null,
        custom_color: null,
        priority: null,
        status: null,
        recurrence_type: null,
      }),
      [],
    );
    expect(form).toMatchObject({
      description: '',
      location: '',
      custom_emoji: '',
      custom_color: '#3B82F6',
      priority: 'media',
      status: 'pendente',
      recurrence_type: 'none',
      selectedMembers: [],
    });
  });
});

describe('findRealEvent', () => {
  const originais = [evento({ id: 'e1', title: 'Original' })];

  it('uma repetição aponta para o evento original', () => {
    const repeticao = { ...originais[0], id: 'e1_2026-12-07', _isRecurrence: true, _baseId: 'e1' };
    expect(findRealEvent(repeticao, originais)).toBe(originais[0]);
  });

  it('um evento comum é ele mesmo; quem não está na lista volta como veio', () => {
    expect(findRealEvent(originais[0], originais)).toBe(originais[0]);
    const solto = evento({ id: 'outro' });
    expect(findRealEvent(solto, originais)).toBe(solto);
  });
});

describe('canEditEvent', () => {
  it('quem criou edita; admin e developer também; os outros não', () => {
    const ev = { created_by: 'u1' };
    expect(canEditEvent(ev, 'u1', 'member')).toBe(true);
    expect(canEditEvent(ev, 'u2', 'admin')).toBe(true);
    expect(canEditEvent(ev, 'u2', 'developer')).toBe(true);
    expect(canEditEvent(ev, 'u2', 'member')).toBe(false);
    expect(canEditEvent(ev, 'u2', 'professora')).toBe(false);
    expect(canEditEvent(ev, 'u2', undefined)).toBe(false);
  });
});
