import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import { parseInventoryText } from '../lib/inventoryImport';
import { spreadsheetToCsv } from '../lib/spreadsheet';

type Row = (string | number)[];

const ESTOQUE: Row[] = [
  ['Nome', 'Quantidade', 'Localização', 'Estado', 'Descrição'],
  ['Resistor 10k', 50, 'Gaveta 2', 'disponível', 'Filme 1/4 W, 5%'],
  ['Multímetro', 1, 'Bancada', 'Em uso', 'Do projeto do kart'],
  ['Cabo "USB"', 2.5, 'Caixa A', 'quebrado', ''],
];

/** Monta a planilha em memória, como o Excel entregaria o arquivo ao importador. */
function buildFile(sheets: Record<string, Row[]>, options: XLSX.WritingOptions): ArrayBuffer {
  const workbook = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), name);
  }
  return XLSX.write(workbook, { ...options, type: 'array' }) as ArrayBuffer;
}

describe('spreadsheetToCsv', () => {
  it('converte só a primeira aba em CSV, com acento, número e vírgula dentro do texto', async () => {
    const file = buildFile({ Estoque: ESTOQUE, Outra: [['aba ignorada', 1]] }, { bookType: 'xlsx' });
    const csv = await spreadsheetToCsv(file);
    expect(csv.split('\n')).toEqual([
      'Nome,Quantidade,Localização,Estado,Descrição',
      'Resistor 10k,50,Gaveta 2,disponível,"Filme 1/4 W, 5%"',
      'Multímetro,1,Bancada,Em uso,Do projeto do kart',
      '"Cabo ""USB""",2.5,Caixa A,quebrado,',
    ]);
  });

  it.each([
    { formato: '.xlsx', options: { bookType: 'xlsx' } },
    { formato: '.xlsx com tabela de textos compartilhados (como o Excel salva)', options: { bookType: 'xlsx', bookSST: true } },
    { formato: '.xls (Excel 97-2003)', options: { bookType: 'biff8' } },
  ] as const)('entrega ao importador os mesmos itens a partir de $formato', async ({ options }) => {
    const csv = await spreadsheetToCsv(buildFile({ Estoque: ESTOQUE }, options));
    const { items, warnings } = parseInventoryText(csv);
    expect(warnings).toEqual([]);
    expect(items).toEqual([
      { name: 'Resistor 10k', quantity: 50, location: 'Gaveta 2', state: 'disponivel', description: 'Filme 1/4 W, 5%' },
      { name: 'Multímetro', quantity: 1, location: 'Bancada', state: 'em_uso', description: 'Do projeto do kart' },
      { name: 'Cabo "USB"', quantity: 3, location: 'Caixa A', state: 'danificado', description: '' },
    ]);
  });

  it('planilha sem dados devolve texto vazio', async () => {
    const file = buildFile({ Vazia: [] }, { bookType: 'xlsx' });
    expect(await spreadsheetToCsv(file)).toBe('');
  });

  it('recusa arquivo que não é planilha, para o importador mostrar o erro', async () => {
    const cabecalhoDePng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    await expect(spreadsheetToCsv(cabecalhoDePng.buffer)).rejects.toThrow();
  });
});
