import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { exportToCSV } from '../../lib/csv';
import type { Equipe, Membro, MembroEquipe } from './types';
import { parseDbDate } from '../../lib/dates';
import { getExportRoleLabel, getMemberTeams } from './view';

interface DadosExportacao {
  members: Membro[];
  teams: Equipe[];
  teamMembers: Record<string, MembroEquipe[]>;
}

function today(): string {
  return new Date().toISOString().split('T')[0];
}

/** Baixa a lista de membros em CSV (separador `;`, UTF-8 com BOM). */
export function exportMembrosCSV({ members, teams, teamMembers }: DadosExportacao): void {
  const teamNames = (id: string) =>
    getMemberTeams(id, teams, teamMembers)
      .map(team => team.name)
      .join(' | ');
  const headers = ['Nome', 'Email', 'Cargo', 'Equipes', 'Membro desde'];
  const rows = members.map(member => [
    member.name ?? '',
    member.email ?? '',
    getExportRoleLabel(member.role),
    teamNames(member.id),
    member.joined_project_at
      ? parseDbDate(member.joined_project_at).toLocaleDateString('pt-BR')
      : '',
  ]);
  exportToCSV(`ohmega-membros-${today()}.csv`, headers, rows);
}

/** Baixa a lista de membros em PDF. */
export function exportMembrosPDF({ members, teams, teamMembers }: DadosExportacao): void {
  const teamNames = (id: string) =>
    getMemberTeams(id, teams, teamMembers)
      .map(team => team.name)
      .join(', ') || '—';
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text('Equipe — Ohmega', 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(
    `Gerado em ${new Date().toLocaleDateString('pt-BR')}  |  Total: ${members.length} membros`,
    14,
    26,
  );
  autoTable(doc, {
    startY: 32,
    head: [['Nome', 'Cargo', 'Equipes', 'Membro desde']],
    body: members.map(member => [
      member.name ?? '',
      getExportRoleLabel(member.role),
      teamNames(member.id),
      member.joined_project_at
        ? parseDbDate(member.joined_project_at).toLocaleDateString('pt-BR')
        : '—',
    ]),
    headStyles: { fillColor: [0, 100, 60] },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    styles: { fontSize: 9 },
  });
  doc.save(`ohmega-membros-${today()}.pdf`);
}
