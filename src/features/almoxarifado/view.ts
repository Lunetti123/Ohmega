import type { ItemEstoque, ItemForm } from './types';

export interface EstadoItem {
  key: string;
  label: string;
  color: string;
  bg: string;
  border: string;
}

export const STATES: EstadoItem[] = [
  {
    key: 'disponivel',
    label: 'Disponível',
    color: 'text-green-400',
    bg: 'bg-green-500/10',
    border: 'border-green-500/25',
  },
  {
    key: 'em_uso',
    label: 'Em Uso',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/25',
  },
  {
    key: 'danificado',
    label: 'Danificado',
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/25',
  },
  {
    key: 'descartado',
    label: 'Descartado',
    color: 'text-gray-500',
    bg: 'bg-gray-500/10',
    border: 'border-gray-500/25',
  },
];

/** Estado desconhecido aparece como "Disponível". */
export function getStateCfg(state: string): EstadoItem {
  return STATES.find(s => s.key === state) ?? STATES[0];
}

/** Formulário em branco: um item disponível, com 1 unidade. */
export const EMPTY_FORM: ItemForm = {
  name: '',
  description: '',
  quantity: 1,
  location: '',
  state: 'disponivel',
  photo_url: '',
  uploading: false,
};

/** Itens disponíveis com 1 ou 2 unidades: o alerta de estoque baixo. */
export function getLowStockItems(items: ItemEstoque[]): ItemEstoque[] {
  return items.filter(i => i.state === 'disponivel' && i.quantity <= 2 && i.quantity > 0);
}

/** Busca por nome, descrição ou localização (sem diferenciar maiúsculas) e filtro por estado. */
export function filterItems(
  items: ItemEstoque[],
  search: string,
  filterState: string,
): ItemEstoque[] {
  const term = search.toLowerCase();
  return items.filter(it => {
    const matchSearch =
      !search ||
      it.name?.toLowerCase().includes(term) ||
      it.description?.toLowerCase().includes(term) ||
      it.location?.toLowerCase().includes(term);
    const matchState = filterState === 'all' || it.state === filterState;
    return matchSearch && matchState;
  });
}

/** Quantos itens há em cada estado, na ordem de `STATES`. */
export function countByState(items: ItemEstoque[]): (EstadoItem & { count: number })[] {
  return STATES.map(s => ({ ...s, count: items.filter(i => i.state === s.key).length }));
}

/** Cor da quantidade: vermelho sem estoque, amarelo com 1 ou 2, verde acima disso. */
export function getQuantityColor(quantity: number): string {
  if (quantity === 0) return 'text-red-400';
  if (quantity <= 2) return 'text-yellow-400';
  return 'text-ohmega-green';
}

/** O formulário de edição começa com os dados do item. */
export function formFromItem(item: ItemEstoque): ItemForm {
  return {
    name: item.name,
    description: item.description ?? '',
    quantity: item.quantity,
    location: item.location ?? '',
    state: item.state,
    photo_url: item.photo_url || '',
    uploading: false,
  };
}
