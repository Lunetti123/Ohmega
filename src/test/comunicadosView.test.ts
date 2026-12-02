import { describe, it, expect, beforeEach } from 'vitest';
import type { Comunicado } from '../features/comunicados/types';
import {
  TYPES,
  addRealtimeComunicado,
  appendMore,
  countUnread,
  filterComunicados,
  getTypeCfg,
  timeAgo,
} from '../features/comunicados/view';
import {
  getReadIds,
  markAllRead,
  markLastSeenNow,
  markRead,
} from '../features/comunicados/leitura';

function comunicado(overrides: Partial<Comunicado> & { id: string }): Comunicado {
  return {
    title: 'Título',
    body: null,
    type: 'info',
    is_pinned: false,
    created_by: 'u1',
    created_by_name: 'Ana',
    created_at: '2026-12-01T12:00:00Z',
    ...overrides,
  };
}

describe('timeAgo', () => {
  const now = new Date('2026-12-02T12:00:00Z').getTime();
  const ago = (seconds: number) => new Date(now - seconds * 1000).toISOString();

  it('conta em minutos, horas e dias até uma semana', () => {
    expect(timeAgo(ago(10), now)).toBe('agora mesmo');
    expect(timeAgo(ago(59), now)).toBe('agora mesmo');
    expect(timeAgo(ago(60), now)).toBe('há 1 min');
    expect(timeAgo(ago(45 * 60), now)).toBe('há 45 min');
    expect(timeAgo(ago(3600), now)).toBe('há 1h');
    expect(timeAgo(ago(5 * 3600), now)).toBe('há 5h');
    expect(timeAgo(ago(86400), now)).toBe('há 1 dia');
    expect(timeAgo(ago(3 * 86400), now)).toBe('há 3 dias');
  });

  it('depois de uma semana mostra a data', () => {
    expect(timeAgo(ago(7 * 86400), now)).toMatch(/2026/);
    expect(timeAgo(ago(30 * 86400), now)).not.toMatch(/^há/);
  });
});

describe('getTypeCfg', () => {
  it('acha o tipo e cai em "Informativo" para o desconhecido', () => {
    expect(getTypeCfg('urgente').label).toBe('Urgente');
    expect(getTypeCfg('aviso').label).toBe('Aviso');
    expect(getTypeCfg('outro')).toBe(TYPES[0]);
    expect(getTypeCfg(null).key).toBe('info');
  });
});

describe('filterComunicados e countUnread', () => {
  const items = [
    comunicado({ id: 'a', title: 'Reunião geral', body: 'Sala 12', type: 'aviso' }),
    comunicado({
      id: 'b',
      title: 'Lab fechado',
      body: null,
      type: 'urgente',
      created_by_name: 'Marta',
    }),
    comunicado({ id: 'c', title: 'Bem-vindos', body: 'Semestre novo', type: 'info' }),
  ];
  const none = { filterType: 'all', search: '', showOnlyUnread: false };

  it('sem filtros devolve tudo', () => {
    expect(filterComunicados(items, none, new Set())).toHaveLength(3);
  });

  it('filtra por tipo', () => {
    expect(
      filterComunicados(items, { ...none, filterType: 'urgente' }, new Set()).map(i => i.id),
    ).toEqual(['b']);
  });

  it('busca no título, no texto e no autor, sem diferenciar maiúsculas', () => {
    const ids = (search: string) =>
      filterComunicados(items, { ...none, search }, new Set()).map(i => i.id);
    expect(ids('REUNIÃO')).toEqual(['a']);
    expect(ids('sala')).toEqual(['a']);
    expect(ids('marta')).toEqual(['b']);
    expect(ids('inexistente')).toEqual([]);
  });

  it('"só não lidos" tira o que já foi lido', () => {
    const read = new Set(['a', 'c']);
    expect(
      filterComunicados(items, { ...none, showOnlyUnread: true }, read).map(i => i.id),
    ).toEqual(['b']);
    expect(countUnread(items, read)).toBe(1);
    expect(countUnread(items, new Set())).toBe(3);
  });
});

describe('addRealtimeComunicado', () => {
  const fixado = comunicado({ id: 'p1', is_pinned: true });
  const comum = comunicado({ id: 'c1' });
  const lista = [fixado, comum];

  it('um comunicado comum entra logo depois dos fixados', () => {
    const novo = comunicado({ id: 'n1' });
    expect(addRealtimeComunicado(lista, novo).map(i => i.id)).toEqual(['p1', 'n1', 'c1']);
  });

  it('um comunicado fixado entra no topo', () => {
    const novo = comunicado({ id: 'n2', is_pinned: true });
    expect(addRealtimeComunicado(lista, novo).map(i => i.id)).toEqual(['n2', 'p1', 'c1']);
  });

  it('quem já está na lista é ignorado (a mesma lista volta)', () => {
    expect(addRealtimeComunicado(lista, comum)).toBe(lista);
  });
});

describe('appendMore', () => {
  it('junta a página seguinte sem repetir quem já estava', () => {
    const prev = [comunicado({ id: 'a' }), comunicado({ id: 'b' })];
    const more = [comunicado({ id: 'b' }), comunicado({ id: 'c' })];
    expect(appendMore(prev, more).map(i => i.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('leitura (localStorage)', () => {
  beforeEach(() => localStorage.clear());

  it('começa vazia e acumula o que foi marcado como lido', () => {
    expect([...getReadIds()]).toEqual([]);
    markRead('a');
    markAllRead(['b', 'c', 'a']);
    expect([...getReadIds()].sort()).toEqual(['a', 'b', 'c']);
  });

  it('guarda na chave que a Sidebar e a página já usavam', () => {
    markRead('a');
    expect(JSON.parse(localStorage.getItem('comunicados_read') ?? '[]')).toEqual(['a']);
  });

  it('valor corrompido no navegador vira lista vazia, sem quebrar', () => {
    localStorage.setItem('comunicados_read', '{não é json');
    expect([...getReadIds()]).toEqual([]);
  });

  it('marca o momento da última visita em `comunicados_last_seen`', () => {
    markLastSeenNow();
    const saved = localStorage.getItem('comunicados_last_seen');
    expect(saved).toBeTruthy();
    expect(Number.isNaN(new Date(saved ?? '').getTime())).toBe(false);
  });
});
