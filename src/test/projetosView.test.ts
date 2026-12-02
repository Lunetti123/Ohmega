import { describe, it, expect } from 'vitest';
import type { ProjetoItem } from '../features/projetos/types';
import {
  EMPTY_FORM,
  TYPES,
  buildCloneFields,
  buildProjectEvents,
  buildProjectFields,
  countMembersByProject,
  countTasksByProject,
  filterAndSortProjects,
  formFromProject,
  getDaysLeft,
  getFormOptions,
  getProgressPct,
  getStatusCfg,
  getTypeCfg,
} from '../features/projetos/view';

function projeto(overrides: Partial<ProjetoItem> & { id: string }): ProjetoItem {
  return {
    title: 'Projeto',
    description: null,
    type: 'projeto',
    status: 'ativo',
    priority: 'media',
    start_date: null,
    end_date: null,
    estimated_hours: null,
    cover_color: null,
    reviewer_id: null,
    reviewer_name: null,
    created_at: '2026-10-01T00:00:00Z',
    ...overrides,
  };
}

describe('getTypeCfg e getStatusCfg', () => {
  it('acham a configuração pelo nome', () => {
    expect(getTypeCfg('pesquisa').label).toBe('Pesquisa');
    expect(getTypeCfg('atividade').emoji).toBe('⚡');
    expect(getStatusCfg('concluido').label).toBe('Concluído');
    expect(getStatusCfg('cancelado').label).toBe('Cancelado');
  });

  it('valor desconhecido cai no primeiro da lista (Projeto e Ativo)', () => {
    expect(getTypeCfg('competicao')).toBe(TYPES[0]);
    expect(getStatusCfg('arquivado').key).toBe('ativo');
  });
});

describe('contagens', () => {
  it('countTasksByProject conta o total e as concluídas de cada projeto', () => {
    const counts = countTasksByProject([
      { project_id: 'a', status: 'concluida' },
      { project_id: 'a', status: 'pendente' },
      { project_id: 'a', status: 'concluida' },
      { project_id: 'b', status: 'em_andamento' },
    ]);
    expect(counts).toEqual({ a: { total: 3, done: 2 }, b: { total: 1, done: 0 } });
  });

  it('countMembersByProject conta os participantes por projeto', () => {
    expect(
      countMembersByProject([{ project_id: 'a' }, { project_id: 'a' }, { project_id: 'b' }]),
    ).toEqual({ a: 2, b: 1 });
    expect(countMembersByProject([])).toEqual({});
  });

  it('getProgressPct arredonda e trata "sem tarefas" como 0', () => {
    expect(getProgressPct({ total: 3, done: 2 })).toBe(67);
    expect(getProgressPct({ total: 4, done: 4 })).toBe(100);
    expect(getProgressPct({ total: 0, done: 0 })).toBe(0);
    expect(getProgressPct(undefined)).toBe(0);
  });
});

describe('getDaysLeft', () => {
  const now = new Date('2026-12-02T12:00:00Z').getTime();

  it('sem prazo devolve null', () => {
    expect(getDaysLeft(null, now)).toBeNull();
  });

  it('conta os dias até o prazo, arredondando para cima, e fica negativo depois dele', () => {
    expect(getDaysLeft('2026-12-10', now)).toBe(8);
    expect(getDaysLeft('2026-12-03', now)).toBe(1);
    expect(getDaysLeft('2026-12-02', now)).toBe(-0);
    expect(getDaysLeft('2026-11-20', now)).toBe(-12);
  });
});

describe('filterAndSortProjects', () => {
  const projetos = [
    projeto({
      id: 'a',
      title: 'Carro elétrico',
      description: 'Powertrain',
      priority: 'baixa',
      created_at: '2026-10-01T00:00:00Z',
    }),
    projeto({
      id: 'b',
      title: 'Artigo de baterias',
      type: 'pesquisa',
      status: 'pausado',
      priority: 'alta',
      created_at: '2026-11-01T00:00:00Z',
    }),
    projeto({
      id: 'c',
      title: 'Workshop de solda',
      type: 'atividade',
      status: 'concluido',
      priority: null,
      created_at: '2026-09-01T00:00:00Z',
    }),
  ];
  const contagens = { a: { total: 4, done: 1 }, b: { total: 2, done: 2 } };
  const base = { search: '', filterStatus: 'all', filterType: 'all', sortBy: 'recent' };
  const ids = (filtros: Partial<typeof base>) =>
    filterAndSortProjects(projetos, { ...base, ...filtros }, contagens).map(p => p.id);

  it('por padrão, do mais novo para o mais antigo', () => {
    expect(ids({})).toEqual(['b', 'a', 'c']);
  });

  it('ordena por nome (A a Z)', () => {
    expect(ids({ sortBy: 'name' })).toEqual(['b', 'a', 'c']);
  });

  it('ordena por prioridade: alta, média, baixa (quem não tem prioridade fica no começo, como antes)', () => {
    // priority null vira -1 e fica no começo, como na tela de antes
    expect(ids({ sortBy: 'priority' })).toEqual(['c', 'b', 'a']);
  });

  it('ordena por progresso, do mais adiantado para o menos', () => {
    expect(ids({ sortBy: 'progress' })).toEqual(['b', 'a', 'c']);
  });

  it('busca no título e na descrição, sem diferenciar maiúsculas', () => {
    expect(ids({ search: 'CARRO' })).toEqual(['a']);
    expect(ids({ search: 'powertrain' })).toEqual(['a']);
    expect(ids({ search: 'zzz' })).toEqual([]);
  });

  it('filtra por status e por tipo, e combina com a busca', () => {
    expect(ids({ filterStatus: 'pausado' })).toEqual(['b']);
    expect(ids({ filterType: 'atividade' })).toEqual(['c']);
    expect(ids({ filterType: 'projeto', search: 'carro' })).toEqual(['a']);
    expect(ids({ filterType: 'pesquisa', search: 'carro' })).toEqual([]);
  });

  it('não altera a lista que recebeu', () => {
    const copia = projetos.map(p => p.id);
    filterAndSortProjects(projetos, { ...base, sortBy: 'name' }, contagens);
    expect(projetos.map(p => p.id)).toEqual(copia);
  });
});

describe('getFormOptions', () => {
  it('projeto e pesquisa têm datas, horas, revisor e status; atividade só o prazo', () => {
    for (const type of ['projeto', 'pesquisa']) {
      expect(getFormOptions(type)).toMatchObject({
        showDates: true,
        showHours: true,
        showReviewer: true,
        showStatus: true,
      });
    }
    expect(getFormOptions('atividade')).toMatchObject({
      showDates: false,
      showHours: false,
      showReviewer: false,
      showStatus: false,
    });
  });

  it('os rótulos mudam com o tipo', () => {
    expect(getFormOptions('projeto')).toMatchObject({
      reviewerLabel: 'Revisor / Supervisor',
      reviewerNone: 'revisor',
      endDateLabel: 'Prazo final',
      titlePlaceholderArticle: 'o',
    });
    expect(getFormOptions('pesquisa')).toMatchObject({
      reviewerLabel: 'Orientador(a)',
      reviewerNone: 'orientador',
      titlePlaceholderArticle: 'a',
    });
    expect(getFormOptions('atividade')).toMatchObject({
      endDateLabel: 'Prazo',
      titlePlaceholderArticle: 'a',
    });
    expect(getFormOptions('competicao').endDateLabel).toBe('Data da competição');
  });
});

describe('buildProjectFields', () => {
  it('vazio vira null e as horas viram número', () => {
    expect(
      buildProjectFields({
        ...EMPTY_FORM,
        title: 'Carro',
        description: '',
        start_date: '2026-01-10',
        end_date: '',
        estimated_hours: '40.5',
        reviewer_id: '',
        reviewer_name: '',
      }),
    ).toEqual({
      title: 'Carro',
      description: null,
      type: 'projeto',
      status: 'ativo',
      priority: 'media',
      start_date: '2026-01-10',
      end_date: null,
      estimated_hours: 40.5,
      cover_color: '#3B82F6',
      reviewer_id: null,
      reviewer_name: null,
    });
  });

  it('sem horas fica null e com revisor leva o id e o nome', () => {
    const fields = buildProjectFields({
      ...EMPTY_FORM,
      title: 'Carro',
      reviewer_id: 'u1',
      reviewer_name: 'Marta',
    });
    expect(fields.estimated_hours).toBeNull();
    expect(fields.reviewer_id).toBe('u1');
    expect(fields.reviewer_name).toBe('Marta');
  });
});

describe('buildProjectEvents', () => {
  const autor = { id: 'u1', name: 'Lucas' };
  const form = { ...EMPTY_FORM, title: 'Carro', priority: 'alta' };

  it('sem datas não cria evento nenhum', () => {
    expect(buildProjectEvents(form, autor)).toEqual([]);
  });

  it('com prazo cria o evento de entrega, com a descrição do projeto ou uma frase padrão', () => {
    const [evento] = buildProjectEvents({ ...form, end_date: '2026-12-10' }, autor);
    expect(evento).toEqual({
      title: 'Carro',
      description: 'Prazo: Carro',
      event_date: '2026-12-10',
      event_type: 'entrega_projeto',
      priority: 'alta',
      status: 'pendente',
      created_by: 'u1',
      created_by_name: 'Lucas',
      recurrence_type: 'none',
    });
    const [comDescricao] = buildProjectEvents(
      { ...form, end_date: '2026-12-10', description: 'Entrega do protótipo' },
      autor,
    );
    expect(comDescricao.description).toBe('Entrega do protótipo');
  });

  it('com início diferente do prazo cria também o evento de início', () => {
    const eventos = buildProjectEvents(
      { ...form, start_date: '2026-01-10', end_date: '2026-12-10' },
      autor,
    );
    expect(eventos.map(e => [e.title, e.event_type, e.event_date])).toEqual([
      ['Carro', 'entrega_projeto', '2026-12-10'],
      ['Início: Carro', 'atividade', '2026-01-10'],
    ]);
  });

  it('só com a data de início também cria o evento de início', () => {
    const eventos = buildProjectEvents({ ...form, start_date: '2026-01-10' }, autor);
    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({ title: 'Início: Carro', event_type: 'atividade' });
  });

  it('início igual ao prazo cria só o evento de entrega', () => {
    const eventos = buildProjectEvents(
      { ...form, start_date: '2026-12-10', end_date: '2026-12-10' },
      autor,
    );
    expect(eventos).toHaveLength(1);
    expect(eventos[0].event_type).toBe('entrega_projeto');
  });
});

describe('formFromProject e buildCloneFields', () => {
  const proj = projeto({
    id: 'a',
    title: 'Carro',
    description: 'Protótipo',
    type: 'pesquisa',
    status: 'pausado',
    priority: 'alta',
    start_date: '2026-01-10',
    end_date: '2026-12-10',
    estimated_hours: 40,
    cover_color: '#8B5CF6',
    reviewer_id: 'u1',
    reviewer_name: 'Marta',
  });

  it('o formulário de edição começa com os dados do projeto, com as horas em texto', () => {
    expect(formFromProject(proj)).toEqual({
      title: 'Carro',
      description: 'Protótipo',
      type: 'pesquisa',
      status: 'pausado',
      priority: 'alta',
      start_date: '2026-01-10',
      end_date: '2026-12-10',
      estimated_hours: '40',
      cover_color: '#8B5CF6',
      reviewer_id: 'u1',
      reviewer_name: 'Marta',
    });
  });

  it('campos vazios do banco viram os valores padrão do formulário', () => {
    const vazio = formFromProject(
      projeto({ id: 'b', priority: null, cover_color: null, estimated_hours: null }),
    );
    expect(vazio).toMatchObject({
      description: '',
      priority: 'media',
      start_date: '',
      end_date: '',
      estimated_hours: '',
      cover_color: '#3B82F6',
      reviewer_id: '',
      reviewer_name: '',
    });
  });

  it('a cópia leva "(cópia)" no título e volta para ativo, sem mexer no resto', () => {
    expect(buildCloneFields(proj)).toEqual({
      title: 'Carro (cópia)',
      description: 'Protótipo',
      type: 'pesquisa',
      status: 'ativo',
      priority: 'alta',
      start_date: '2026-01-10',
      end_date: '2026-12-10',
      estimated_hours: 40,
      cover_color: '#8B5CF6',
      reviewer_id: 'u1',
      reviewer_name: 'Marta',
    });
  });
});
