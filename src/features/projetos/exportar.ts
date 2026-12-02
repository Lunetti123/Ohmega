import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { parseDbDate } from '../../lib/dates';
import type { ContagemTarefasPorProjeto, ProjetoItem } from './types';
import { PRIORITIES, STATUSES, TYPES } from './view';

const getStatusLabel = (s: string) => STATUSES.find(x => x.key === s)?.label ?? s;
const getTypeLabel = (t: string) => TYPES.find(x => x.key === t)?.label ?? t;
const getPrioLabel = (p: string | null) =>
  PRIORITIES.find(x => x.key === p)?.label.replace(/🔴|🟡|🟢\s*/u, '') ?? p ?? '';

/** Baixa a lista de projetos em PDF, com as tarefas concluídas sobre o total de cada um. */
export function exportProjetosPDF(
  projects: ProjetoItem[],
  taskCounts: ContagemTarefasPorProjeto,
): void {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('Projetos e Atividades — Ohmega', 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(
    `Gerado em ${new Date().toLocaleDateString('pt-BR')}  |  Total: ${projects.length} registros`,
    14,
    26,
  );
  autoTable(doc, {
    startY: 32,
    head: [['Título', 'Tipo', 'Status', 'Prioridade', 'Tarefas', 'Início']],
    body: projects.map(p => [
      p.title ?? '',
      getTypeLabel(p.type),
      getStatusLabel(p.status),
      getPrioLabel(p.priority),
      taskCounts[p.id] ? `${taskCounts[p.id].done}/${taskCounts[p.id].total}` : '0/0',
      p.start_date ? parseDbDate(p.start_date).toLocaleDateString('pt-BR') : '—',
    ]),
    headStyles: { fillColor: [0, 100, 60] },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    styles: { fontSize: 9 },
  });
  doc.save(`ohmega-projetos-${new Date().toISOString().split('T')[0]}.pdf`);
}
