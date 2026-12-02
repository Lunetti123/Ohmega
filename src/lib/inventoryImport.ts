// Leitura de itens do almoxarifado a partir de texto CSV/TSV (colado ou vindo de planilha).
// Sem IA: o resultado depende só dos cabeçalhos conhecidos ou da ordem fixa das colunas.

export type InventoryState = 'disponivel' | 'em_uso' | 'danificado' | 'descartado';

export interface ParsedInventoryItem {
  name: string;
  description: string;
  quantity: number;
  state: InventoryState;
  location: string;
}

export interface InventoryParseResult {
  items: ParsedInventoryItem[];
  warnings: string[];
}

type Field = 'name' | 'quantity' | 'location' | 'state' | 'description';

/** Ordem das colunas quando o texto não tem cabeçalho. */
const POSITIONAL_ORDER: Field[] = ['name', 'quantity', 'location', 'state', 'description'];

/** Nomes de coluna aceitos, já sem acento e em minúsculas. */
const HEADER_ALIASES: Record<Field, string[]> = {
  name: ['nome', 'item', 'name', 'material', 'componente', 'produto'],
  quantity: ['quantidade', 'qtd', 'qtde', 'qty', 'quantity', 'unidades'],
  location: ['local', 'localizacao', 'location', 'armario', 'gaveta', 'prateleira'],
  state: ['estado', 'status', 'situacao', 'state', 'condicao'],
  description: ['descricao', 'description', 'observacao', 'observacoes', 'obs', 'detalhes'],
};

/** Valores aceitos na coluna Estado. A ordem importa: o primeiro que casar vence. */
const STATE_ALIASES: [InventoryState, string[]][] = [
  ['descartado', ['descartado', 'sucata', 'baixa', 'inutilizado']],
  ['danificado', ['danificado', 'quebrado', 'defeito', 'defeituoso', 'avariado', 'queimado']],
  ['em_uso', ['em uso', 'emprestado', 'uso', 'usando']],
  ['disponivel', ['disponivel', 'livre', 'novo', 'ok', 'bom', 'estoque']],
];

/** Expressões fortes para deduzir o estado quando não há coluna de estado. */
const STATE_HINTS: [InventoryState, string[]][] = [
  ['descartado', ['sucata', 'descartado']],
  ['danificado', ['quebrado', 'danificado', 'defeito']],
  ['em_uso', ['em uso', 'emprestado']],
];

export const INVENTORY_TEMPLATE_HEADERS = ['Nome', 'Quantidade', 'Local', 'Estado', 'Descrição'];

export const INVENTORY_TEMPLATE_ROWS: (string | number)[][] = [
  ['Resistor 10k', 50, 'Gaveta 2', 'disponivel', 'Resistor de filme 1/4 W'],
  ['Multímetro', 1, 'Bancada', 'em_uso', 'Emprestado para o projeto do kart'],
];

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

/** Escolhe o separador mais frequente da linha (fora de aspas). Empate: ';', tabulação, ','. */
function detectDelimiter(line: string): string {
  const counts: Record<string, number> = { ';': 0, '\t': 0, ',': 0 };
  let inQuotes = false;
  for (const ch of line) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch in counts) counts[ch] += 1;
  }
  return [';', '\t', ','].reduce((best, d) => (counts[d] > counts[best] ? d : best), ';');
}

function splitLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells.map(cell => cell.trim());
}

function mapHeader(cells: string[]): Map<number, Field> {
  const map = new Map<number, Field>();
  const seen = new Set<Field>();
  cells.forEach((cell, index) => {
    const text = normalizeText(cell);
    for (const field of Object.keys(HEADER_ALIASES) as Field[]) {
      if (!seen.has(field) && HEADER_ALIASES[field].includes(text)) {
        map.set(index, field);
        seen.add(field);
        break;
      }
    }
  });
  return map;
}

function parseQuantity(raw: string): { value: number; valid: boolean } {
  const text = raw.trim();
  if (text === '') return { value: 1, valid: true };
  const n = Number(text.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return { value: 1, valid: false };
  return { value: Math.round(n), valid: true };
}

function stateFromColumn(raw: string): InventoryState | null {
  const text = normalizeText(raw).replace(/_/g, ' ');
  if (!text) return null;
  for (const [state, aliases] of STATE_ALIASES) {
    for (const alias of aliases) {
      if (text === alias || text.startsWith(alias + ' ')) return state;
    }
  }
  return null;
}

function stateFromHint(raw: string): InventoryState | null {
  const text = normalizeText(raw);
  for (const [state, phrases] of STATE_HINTS) {
    if (phrases.some(phrase => text.includes(phrase))) return state;
  }
  return null;
}

/**
 * Converte texto CSV/TSV em itens do almoxarifado.
 * - Com cabeçalho (Nome, Quantidade, Local, Estado, Descrição), a ordem das colunas não importa.
 * - Sem cabeçalho, a ordem é: nome, quantidade, local, estado, descrição.
 * - Separador: ponto e vírgula, tabulação ou vírgula (detectado pela primeira linha).
 */
export function parseInventoryText(text: string): InventoryParseResult {
  const warnings: string[] = [];
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((raw, index) => ({ raw, n: index + 1 }))
    .filter(line => line.raw.trim() !== '');
  if (lines.length === 0) return { items: [], warnings };

  const delimiter = detectDelimiter(lines[0].raw);
  const rows = lines.map(line => ({ n: line.n, cells: splitLine(line.raw, delimiter) }));

  const headerMap = mapHeader(rows[0].cells);
  const hasNameColumn = [...headerMap.values()].includes('name');
  const looksLikeHeader = headerMap.size >= 2 || (hasNameColumn && rows[0].cells.length === 1);
  if (looksLikeHeader && !hasNameColumn) {
    warnings.push('O cabeçalho precisa ter a coluna "Nome".');
    return { items: [], warnings };
  }

  const columns = looksLikeHeader
    ? headerMap
    : new Map<number, Field>(POSITIONAL_ORDER.map((field, index): [number, Field] => [index, field]));
  const dataRows = looksLikeHeader ? rows.slice(1) : rows;

  const items: ParsedInventoryItem[] = [];
  for (const row of dataRows) {
    const cell = (field: Field): string => {
      for (const [index, f] of columns) {
        if (f === field) return (row.cells[index] ?? '').trim();
      }
      return '';
    };

    const name = cell('name');
    if (!name) {
      warnings.push(`Linha ${row.n}: sem nome, ignorada.`);
      continue;
    }

    const quantity = parseQuantity(cell('quantity'));
    if (!quantity.valid) {
      warnings.push(`Linha ${row.n}: quantidade "${cell('quantity')}" inválida, usei 1.`);
    }

    const location = cell('location');
    const description = cell('description');
    const stateText = cell('state');
    let state: InventoryState = 'disponivel';
    if (stateText) {
      const parsed = stateFromColumn(stateText);
      if (parsed) {
        state = parsed;
      } else {
        warnings.push(`Linha ${row.n}: estado "${stateText}" desconhecido, usei "disponivel".`);
      }
    } else {
      state = stateFromHint(`${location} ${description}`) ?? 'disponivel';
    }

    items.push({ name, description, quantity: quantity.value, state, location });
  }

  return { items, warnings };
}
