import { describe, it, expect } from 'vitest';
import { normalizeText, parseInventoryText } from '../lib/inventoryImport';

describe('parseInventoryText', () => {
  it('lê CSV com cabeçalho e ponto e vírgula, em qualquer ordem de colunas', () => {
    const csv = [
      'Quantidade;Nome;Localização;Estado;Descrição',
      '50;Resistor 10k;Gaveta 2;disponível;Filme 1/4 W',
      '1;Multímetro;Bancada;Em uso;Do projeto do kart',
    ].join('\n');
    const { items, warnings } = parseInventoryText(csv);
    expect(warnings).toEqual([]);
    expect(items).toEqual([
      { name: 'Resistor 10k', quantity: 50, location: 'Gaveta 2', state: 'disponivel', description: 'Filme 1/4 W' },
      { name: 'Multímetro', quantity: 1, location: 'Bancada', state: 'em_uso', description: 'Do projeto do kart' },
    ]);
  });

  it('sem cabeçalho usa a ordem nome, quantidade, local, estado, descrição', () => {
    const { items, warnings } = parseInventoryText('Resistor 10k, 50, Gaveta 2\nMultímetro, 1, Em uso com João');
    expect(warnings).toEqual([]);
    expect(items[0]).toMatchObject({ name: 'Resistor 10k', quantity: 50, location: 'Gaveta 2', state: 'disponivel' });
    expect(items[1]).toMatchObject({ name: 'Multímetro', quantity: 1, location: 'Em uso com João', state: 'em_uso' });
  });

  it('não confunde um item chamado "Item" com cabeçalho quando há mais colunas', () => {
    const { items } = parseInventoryText('Item, 5, Gaveta 1');
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ name: 'Item', quantity: 5, location: 'Gaveta 1' });
  });

  it('aceita tabulação (colado do Excel) e aspas com separador dentro', () => {
    const text = 'Nome\tQuantidade\tLocal\n"Cabo, 2 m"\t3\t"Caixa ""A"""';
    const { items } = parseInventoryText(text);
    expect(items).toEqual([
      { name: 'Cabo, 2 m', quantity: 3, location: 'Caixa "A"', state: 'disponivel', description: '' },
    ]);
  });

  it('ignora linhas sem nome e avisa com o número da linha', () => {
    const { items, warnings } = parseInventoryText('Nome;Quantidade\n;5\nParafuso;10');
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe('Parafuso');
    expect(warnings).toEqual(['Linha 2: sem nome, ignorada.']);
  });

  it('quantidade inválida vira 1 com aviso; vazia vira 1 sem aviso; decimal é arredondado', () => {
    const { items, warnings } = parseInventoryText('Nome;Quantidade\nA;abc\nB;\nC;2,5');
    expect(items.map(i => i.quantity)).toEqual([1, 1, 3]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('Linha 2');
  });

  it('entende sinônimos de estado e avisa quando não reconhece', () => {
    const { items, warnings } = parseInventoryText('Nome;Estado\nA;xyz\nB;Sucata\nC;OK\nD;quebrado');
    expect(items.map(i => i.state)).toEqual(['disponivel', 'descartado', 'disponivel', 'danificado']);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('Linha 2');
  });

  it('cabeçalho sem a coluna Nome não importa nada e avisa', () => {
    const { items, warnings } = parseInventoryText('Quantidade;Local\n5;Gaveta');
    expect(items).toEqual([]);
    expect(warnings).toEqual(['O cabeçalho precisa ter a coluna "Nome".']);
  });

  it('texto vazio devolve lista vazia', () => {
    expect(parseInventoryText('  \n \n')).toEqual({ items: [], warnings: [] });
  });

  it('ignora BOM e quebras de linha do Windows', () => {
    const { items } = parseInventoryText('\uFEFFNome;Quantidade\r\nA;2\r\n');
    expect(items).toEqual([{ name: 'A', quantity: 2, location: '', state: 'disponivel', description: '' }]);
  });
});

describe('normalizeText', () => {
  it('tira acento, caixa e espaços das pontas', () => {
    expect(normalizeText('  Localização ')).toBe('localizacao');
  });
});
