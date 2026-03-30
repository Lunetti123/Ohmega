// ─── Utilitário de exportação CSV com encoding correto para pt-BR ─────────────

/**
 * Escapa um valor para uso em CSV.
 * Sempre envolve em aspas duplas e faz o escape correto de aspas internas.
 */
function escapeCSV(value: unknown): string {
  const str = String(value ?? '');
  // Sempre envolver em aspas para segurança
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Exporta um CSV com encoding UTF-8 + BOM e separador ponto-e-vírgula (padrão Excel pt-BR).
 *
 * @param filename - Nome do arquivo (com extensão .csv)
 * @param headers - Array com os nomes das colunas
 * @param rows - Array bidimensional com os dados de cada linha
 */
export function exportToCSV(filename: string, headers: string[], rows: (string | number | null | undefined)[][]): void {
  const BOM = '\uFEFF'; // Byte Order Mark para UTF-8
  const SEP = ';'; // Separador padrão para Excel pt-BR

  const headerLine = headers.map(escapeCSV).join(SEP);
  const dataLines = rows.map(row => row.map(escapeCSV).join(SEP));
  const csv = [headerLine, ...dataLines].join('\r\n'); // CRLF para compatibilidade Windows

  const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
