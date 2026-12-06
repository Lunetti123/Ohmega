import { describe, it, expect } from 'vitest';
import type { EventoAgenda, ProjetoNaAgenda } from '../features/agenda/types';
import {
  CATS,
  EMPTY_EVENT_FORM,
  buildProjectEvents,
  dayKey,
  expandRecurring,
  fmtTime,
  getEventStyle,
  getMonthGrid,
  getProgress,
  getRealEventId,
  isOverdue,
  todayISO,
} from '../features/agenda/eventos';

function evento(overrides: Partial<EventoAgenda> & { id: string }): EventoAgenda {
  return {
    title: 'Evento',
    event_date: '2026-12-01',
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

describe('getEventStyle', () => {
  it('usa a cor e o emoji da categoria', () => {
    expect(
      getEventStyle({ event_type: 'reuniao', custom_color: null, custom_emoji: null }),
    ).toEqual({
      color: '#3B82F6',
      emoji: '📋',
    });
  });

  it('a cor e o emoji escolhidos no evento valem mais que os da categoria', () => {
    expect(
      getEventStyle({ event_type: 'reuniao', custom_color: '#111111', custom_emoji: '🚀' }),
    ).toEqual({ color: '#111111', emoji: '🚀' });
    expect(getEventStyle({ event_type: 'reuniao', custom_color: '', custom_emoji: '' })).toEqual({
      color: '#3B82F6',
      emoji: '📋',
    });
  });

  it('categoria desconhecida cai em "Geral"', () => {
    expect(
      getEventStyle({ event_type: 'inexistente', custom_color: null, custom_emoji: null }),
    ).toEqual({
      color: '#6B7280',
      emoji: '📌',
    });
    expect(CATS[CATS.length - 1].key).toBe('geral');
  });
});

describe('utilitários de data e id', () => {
  it('fmtTime corta os segundos', () => {
    expect(fmtTime('14:30:00')).toBe('14:30');
    expect(fmtTime(null)).toBe('');
    expect(fmtTime(undefined)).toBe('');
  });

  it('todayISO dá a data pelo relógio em UTC', () => {
    expect(todayISO(new Date('2026-12-02T12:00:00Z'))).toBe('2026-12-02');
    expect(todayISO(new Date('2026-12-02T23:59:59Z'))).toBe('2026-12-02');
  });

  it('getRealEventId tira o `_data` das repetições e deixa o id comum como está', () => {
    expect(getRealEventId('abc-123')).toBe('abc-123');
    expect(getRealEventId('abc-123_2026-12-07')).toBe('abc-123');
  });

  it('dayKey e getMonthGrid cuidam do mês que começa em 0', () => {
    expect(dayKey(2026, 11, 5)).toBe('2026-12-05');
    expect(dayKey(2026, 0, 31)).toBe('2026-01-31');
    // Dezembro de 2026 começa numa terça-feira (2) e tem 31 dias
    expect(getMonthGrid(2026, 11)).toEqual({ firstWeekday: 2, daysInMonth: 31 });
    // Fevereiro de 2028 (bissexto) tem 29 dias
    expect(getMonthGrid(2028, 1).daysInMonth).toBe(29);
  });
});

describe('expandRecurring', () => {
  // A janela vai do primeiro dia do mês anterior ao último dia do mês seguinte: 01/11/2026 a 31/01/2027
  const mesAtual = new Date(2026, 11, 15);
  const datas = (evs: { event_date: string }[]) => evs.map(e => e.event_date);

  it('evento sem repetição passa como está, sem marcas', () => {
    const unico = evento({ id: 'a' });
    const [resultado] = expandRecurring([unico], mesAtual);
    expect(resultado).toBe(unico);
    expect(resultado._isRecurrence).toBeUndefined();
    expect(expandRecurring([evento({ id: 'b', recurrence_type: null })], mesAtual)).toHaveLength(1);
  });

  it('semanal: uma ocorrência por semana dentro da janela, com id e marcas próprios', () => {
    const semanal = evento({ id: 'w', event_date: '2026-10-05', recurrence_type: 'weekly' });

    const evs = expandRecurring([semanal], mesAtual);

    expect(evs).toHaveLength(13);
    expect(evs[0]).toMatchObject({
      id: 'w_2026-11-02',
      event_date: '2026-11-02',
      _isRecurrence: true,
      _baseId: 'w',
    });
    expect(evs[evs.length - 1].event_date).toBe('2027-01-25');
  });

  it('a data final da repetição encerra a série', () => {
    const semanal = evento({
      id: 'w',
      event_date: '2026-10-05',
      recurrence_type: 'weekly',
      recurrence_end_date: '2026-11-20',
    });

    expect(datas(expandRecurring([semanal], mesAtual))).toEqual([
      '2026-11-02',
      '2026-11-09',
      '2026-11-16',
    ]);
  });

  it('diária, quinzenal e mensal', () => {
    const diaria = evento({
      id: 'd',
      event_date: '2026-12-30',
      recurrence_type: 'daily',
      recurrence_end_date: '2027-01-02',
    });
    expect(datas(expandRecurring([diaria], mesAtual))).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);

    const quinzenal = evento({ id: 'q', event_date: '2026-11-02', recurrence_type: 'biweekly' });
    expect(datas(expandRecurring([quinzenal], mesAtual))).toEqual([
      '2026-11-02',
      '2026-11-16',
      '2026-11-30',
      '2026-12-14',
      '2026-12-28',
      '2027-01-11',
      '2027-01-25',
    ]);

    const mensal = evento({ id: 'm', event_date: '2026-09-15', recurrence_type: 'monthly' });
    expect(datas(expandRecurring([mensal], mesAtual))).toEqual([
      '2026-11-15',
      '2026-12-15',
      '2027-01-15',
    ]);
  });

  it('série que começa depois da janela não aparece, e tipo de repetição desconhecido dá uma ocorrência só', () => {
    const futuro = evento({ id: 'f', event_date: '2027-03-01', recurrence_type: 'weekly' });
    expect(expandRecurring([futuro], mesAtual)).toEqual([]);

    const anual = evento({ id: 'y', event_date: '2026-12-01', recurrence_type: 'yearly' });
    expect(datas(expandRecurring([anual], mesAtual))).toEqual(['2026-12-01']);
  });

  it('mistura eventos com e sem repetição, na ordem em que vieram', () => {
    const evs = expandRecurring(
      [
        evento({ id: '1', event_date: '2026-12-01' }),
        evento({
          id: '2',
          event_date: '2026-12-10',
          recurrence_type: 'weekly',
          recurrence_end_date: '2026-12-17',
        }),
        evento({ id: '3', event_date: '2026-12-05' }),
      ],
      mesAtual,
    );
    expect(evs.map(e => e.id)).toEqual(['1', '2_2026-12-10', '2_2026-12-17', '3']);
  });
});

describe('buildProjectEvents', () => {
  const hoje = '2026-12-02';
  function projeto(overrides: Partial<ProjetoNaAgenda> & { id: string }): ProjetoNaAgenda {
    return {
      title: 'Carro',
      start_date: null,
      end_date: null,
      status: 'ativo',
      priority: null,
      cover_color: null,
      ...overrides,
    };
  }

  it('projeto sem datas não gera evento', () => {
    expect(buildProjectEvents([projeto({ id: 'p' })], hoje)).toEqual([]);
  });

  it('a data final vira o evento de entrega, com a cor do projeto e as marcas de projeto', () => {
    const [entrega] = buildProjectEvents(
      [projeto({ id: 'p', end_date: '2026-12-20', cover_color: '#123456', priority: 'alta' })],
      hoje,
    );
    expect(entrega).toMatchObject({
      id: 'proj_end_p',
      title: 'Carro',
      event_date: '2026-12-20',
      event_type: 'entrega_projeto',
      custom_emoji: '📦',
      custom_color: '#123456',
      priority: 'alta',
      status: 'pendente',
      _isProject: true,
      _projectId: 'p',
      created_by_name: 'Projeto',
      recurrence_type: 'none',
    });
  });

  it('cores e prioridade padrão quando o projeto não tem', () => {
    const [entrega, inicio] = buildProjectEvents(
      [projeto({ id: 'p', start_date: '2026-12-10', end_date: '2026-12-20' })],
      hoje,
    );
    expect(entrega.custom_color).toBe('#F97316');
    expect(inicio.custom_color).toBe('#10B981');
    expect(entrega.priority).toBe('media');
  });

  it('o início vira um segundo evento ("Início: ...") e some quando é o mesmo dia do prazo', () => {
    const dois = buildProjectEvents(
      [projeto({ id: 'p', start_date: '2026-12-10', end_date: '2026-12-20' })],
      hoje,
    );
    expect(dois.map(e => [e.id, e.title, e.event_type, e.custom_emoji])).toEqual([
      ['proj_end_p', 'Carro', 'entrega_projeto', '📦'],
      ['proj_start_p', 'Início: Carro', 'atividade', '🚀'],
    ]);

    const mesmoDia = buildProjectEvents(
      [projeto({ id: 'p', start_date: '2026-12-20', end_date: '2026-12-20' })],
      hoje,
    );
    expect(mesmoDia.map(e => e.id)).toEqual(['proj_end_p']);

    const soInicio = buildProjectEvents([projeto({ id: 'p', start_date: '2026-12-10' })], hoje);
    expect(soInicio.map(e => e.id)).toEqual(['proj_start_p']);
  });

  it('o status do evento segue o do projeto e a data de início', () => {
    const status = (proj: Partial<ProjetoNaAgenda>) =>
      buildProjectEvents(
        [projeto({ id: 'p', start_date: '2026-11-01', end_date: '2026-12-20', ...proj })],
        hoje,
      ).map(e => e.status);

    // Início já passou: concluído; entrega ainda não: pendente
    expect(status({})).toEqual(['pendente', 'concluido']);
    expect(status({ status: 'concluido' })).toEqual(['concluido', 'concluido']);
    expect(status({ status: 'cancelado' })).toEqual(['cancelado', 'cancelado']);
    // Início no futuro: pendente
    expect(status({ start_date: '2026-12-10' })).toEqual(['pendente', 'pendente']);
  });
});

describe('isOverdue', () => {
  it('atrasado é data passada que não está concluída nem cancelada', () => {
    const hoje = '2026-12-02';
    expect(isOverdue({ event_date: '2026-12-01', status: 'pendente' }, hoje)).toBe(true);
    expect(isOverdue({ event_date: '2026-12-01', status: null }, hoje)).toBe(true);
    expect(isOverdue({ event_date: '2026-12-01', status: 'em_andamento' }, hoje)).toBe(true);
    expect(isOverdue({ event_date: '2026-12-01', status: 'concluido' }, hoje)).toBe(false);
    expect(isOverdue({ event_date: '2026-12-01', status: 'cancelado' }, hoje)).toBe(false);
    // Hoje e o futuro nunca estão atrasados
    expect(isOverdue({ event_date: '2026-12-02', status: 'pendente' }, hoje)).toBe(false);
    expect(isOverdue({ event_date: '2026-12-03', status: 'pendente' }, hoje)).toBe(false);
  });
});

describe('getProgress', () => {
  it('sem ninguém marcado não há progresso', () => {
    expect(getProgress([])).toBeNull();
  });

  it('conta quantos concluíram e o percentual arredondado', () => {
    expect(getProgress([{ completed: true }, { completed: false }, { completed: true }])).toEqual({
      done: 2,
      total: 3,
      pct: 67,
    });
    expect(getProgress([{ completed: null }])).toEqual({ done: 0, total: 1, pct: 0 });
  });
});

describe('EMPTY_EVENT_FORM', () => {
  it('começa como evento geral, de prioridade média, pendente e sem ninguém marcado', () => {
    expect(EMPTY_EVENT_FORM).toMatchObject({
      title: '',
      event_type: 'geral',
      recurrence_type: 'none',
      priority: 'media',
      status: 'pendente',
      selectedMembers: [],
      notify_1w: false,
      notify_1d: false,
    });
  });
});
