import { describe, it, expect } from 'vitest';
import type { ItemEstoque } from '../features/almoxarifado/types';
import {
  EMPTY_FORM,
  STATES,
  countByState,
  filterItems,
  formFromItem,
  getLowStockItems,
  getQuantityColor,
  getStateCfg,
} from '../features/almoxarifado/view';

function item(overrides: Partial<ItemEstoque> & { id: string }): ItemEstoque {
  return {
    name: 'Item',
    description: null,
    quantity: 5,
    location: null,
    state: 'disponivel',
    photo_url: null,
    borrowed_by: null,
    created_at: '2026-12-01T12:00:00Z',
    updated_at: null,
    ...overrides,
  };
}

const ITENS = [
  item({
    id: 'a',
    name: 'Multímetro',
    description: 'Fluke 117',
    location: 'Gaveta 3',
    quantity: 2,
  }),
  item({ id: 'b', name: 'Ferro de solda', state: 'em_uso', quantity: 1, borrowed_by: 'u1' }),
  item({ id: 'c', name: 'Cabo USB', location: 'Armário', state: 'danificado', quantity: 0 }),
  item({ id: 'd', name: 'Protoboard', quantity: 10 }),
];

describe('getStateCfg', () => {
  it('acha o estado e cai em "Disponível" para o desconhecido', () => {
    expect(getStateCfg('em_uso').label).toBe('Em Uso');
    expect(getStateCfg('descartado').label).toBe('Descartado');
    expect(getStateCfg('perdido')).toBe(STATES[0]);
  });
});

describe('getQuantityColor', () => {
  it('vermelho sem estoque, amarelo com 1 ou 2, verde acima disso', () => {
    expect(getQuantityColor(0)).toBe('text-red-400');
    expect(getQuantityColor(1)).toBe('text-yellow-400');
    expect(getQuantityColor(2)).toBe('text-yellow-400');
    expect(getQuantityColor(3)).toBe('text-ohmega-green');
  });
});

describe('getLowStockItems', () => {
  it('só itens disponíveis com 1 ou 2 unidades', () => {
    expect(getLowStockItems(ITENS).map(i => i.id)).toEqual(['a']);
  });

  it('sem estoque (0) e itens em uso ou danificados não entram', () => {
    const itens = [
      item({ id: 'x', quantity: 0 }),
      item({ id: 'y', quantity: 1, state: 'em_uso' }),
      item({ id: 'z', quantity: 2, state: 'danificado' }),
    ];
    expect(getLowStockItems(itens)).toEqual([]);
  });
});

describe('filterItems', () => {
  it('sem busca e com "all" devolve tudo', () => {
    expect(filterItems(ITENS, '', 'all')).toHaveLength(4);
  });

  it('busca por nome, descrição ou localização sem diferenciar maiúsculas', () => {
    const ids = (search: string) => filterItems(ITENS, search, 'all').map(i => i.id);
    expect(ids('MULTÍMETRO')).toEqual(['a']);
    expect(ids('fluke')).toEqual(['a']);
    expect(ids('armário')).toEqual(['c']);
    expect(ids('zzz')).toEqual([]);
  });

  it('filtra por estado e combina com a busca', () => {
    expect(filterItems(ITENS, '', 'em_uso').map(i => i.id)).toEqual(['b']);
    expect(filterItems(ITENS, 'cabo', 'danificado').map(i => i.id)).toEqual(['c']);
    expect(filterItems(ITENS, 'cabo', 'em_uso')).toEqual([]);
  });
});

describe('countByState', () => {
  it('conta cada estado na ordem de STATES, inclusive os que têm zero', () => {
    expect(countByState(ITENS).map(s => [s.key, s.count])).toEqual([
      ['disponivel', 2],
      ['em_uso', 1],
      ['danificado', 1],
      ['descartado', 0],
    ]);
  });
});

describe('formulário', () => {
  it('o formulário em branco é um item disponível com 1 unidade', () => {
    expect(EMPTY_FORM).toEqual({
      name: '',
      description: '',
      quantity: 1,
      location: '',
      state: 'disponivel',
      photo_url: '',
      uploading: false,
    });
  });

  it('editar começa com os dados do item, trocando vazio por texto vazio', () => {
    expect(formFromItem(ITENS[0])).toEqual({
      name: 'Multímetro',
      description: 'Fluke 117',
      quantity: 2,
      location: 'Gaveta 3',
      state: 'disponivel',
      photo_url: '',
      uploading: false,
    });
    expect(formFromItem(ITENS[3]).description).toBe('');
    expect(formFromItem(item({ id: 'f', photo_url: 'https://x/y.png' })).photo_url).toBe(
      'https://x/y.png',
    );
  });
});
