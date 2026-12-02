// Leitura de planilhas Excel (.xlsx e .xls) para o importador do almoxarifado.
// A biblioteca é a SheetJS (pacote "xlsx"), instalada pelo tarball oficial do fornecedor (ver o
// package.json): a versão do registry do npm parou na 0.18.5, que tem falhas de segurança conhecidas.

/** Converte a primeira aba da planilha em texto CSV, que segue para `parseInventoryText`. */
export async function spreadsheetToCsv(data: ArrayBuffer): Promise<string> {
  // A biblioteca é pesada: só carrega quando alguém escolhe um .xlsx ou .xls.
  const XLSX = await import('xlsx');
  const workbook = XLSX.read(data);
  return XLSX.utils.sheet_to_csv(workbook.Sheets[workbook.SheetNames[0]]);
}
