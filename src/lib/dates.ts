/**
 * Datas do banco. Uma coluna `date` chega como `AAAA-MM-DD`; passar isso direto para `new Date`
 * interpreta como meia-noite em UTC e, no fuso do Brasil, mostra o dia anterior.
 */

/** Data `AAAA-MM-DD` do banco como o calendário local (sem o deslocamento de fuso do `Date` puro). */
export function parseDbDate(date: string): Date {
  return new Date(date + 'T00:00:00');
}
