import { describe, it, expect } from 'vitest';
import { parseDbDate } from '../lib/dates';

describe('parseDbDate', () => {
  it('lê a data do banco como dia local, sem voltar um dia por causa do fuso', () => {
    const date = parseDbDate('2026-03-01');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(2);
    expect(date.getDate()).toBe(1);
    expect(date.getHours()).toBe(0);
  });

  it('serve para formatar o mês e o ano em português', () => {
    expect(
      parseDbDate('2026-12-31').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
    ).toBe('dezembro de 2026');
  });
});
