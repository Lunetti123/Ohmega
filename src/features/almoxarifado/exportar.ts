import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { exportToCSV } from '../../lib/csv';
import type { ItemEstoque } from './types';
import { getStateCfg } from './view';

function today(): string {
  return new Date().toISOString().split('T')[0];
}

/** Baixa o inventário em CSV (separador `;`, UTF-8 com BOM). */
export function exportInventarioCSV(items: ItemEstoque[]): void {
  const headers = ['Nome', 'Descrição', 'Quantidade', 'Estado', 'Localização', 'Data de Cadastro'];
  const rows = items.map(i => [
    i.name ?? '',
    i.description ?? '',
    i.quantity ?? 0,
    getStateCfg(i.state).label,
    i.location ?? '',
    new Date(i.created_at).toLocaleDateString('pt-BR'),
  ]);
  exportToCSV(`inventario-ohmega-${today()}.csv`, headers, rows);
}

/** Baixa o inventário em PDF. */
export function exportInventarioPDF(items: ItemEstoque[]): void {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('Inventário — Ohmega', 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(
    `Gerado em ${new Date().toLocaleDateString('pt-BR')}  |  Total: ${items.length} itens`,
    14,
    26,
  );
  autoTable(doc, {
    startY: 32,
    head: [['Nome', 'Qtd.', 'Estado', 'Localização', 'Descrição']],
    body: items.map(i => [
      i.name ?? '',
      String(i.quantity ?? 0),
      getStateCfg(i.state).label,
      i.location ?? '—',
      i.description ?? '—',
    ]),
    headStyles: { fillColor: [0, 100, 60] },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    styles: { fontSize: 9 },
  });
  doc.save(`inventario-ohmega-${today()}.pdf`);
}
