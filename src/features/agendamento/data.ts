import type { BookingArea, LabBooking, LabSpace, LabSpaceId, QuickShift } from './types';

export const LAB_OPERATING_HOURS = {
  open: '07:30',
  close: '22:00',
  minDurationMinutes: 30,
} as const;

export const BOOKING_AREAS: readonly BookingArea[] = [
  'Baterias e Eletrônica',
  'Motores e Controle',
  'Gestão e Negócios',
  'Pesquisa / TCC UFMT',
  'Extensão / Visita Externa',
] as const;

export const QUICK_SHIFTS: readonly QuickShift[] = [
  {
    id: 'manha',
    label: 'Manhã',
    rangeLabel: 'Manhã · 08:00–12:00',
    startTime: '08:00',
    endTime: '12:00',
  },
  {
    id: 'tarde',
    label: 'Tarde',
    rangeLabel: 'Tarde · 13:30–17:30',
    startTime: '13:30',
    endTime: '17:30',
  },
  {
    id: 'noite',
    label: 'Noite',
    rangeLabel: 'Noite · 18:00–21:30',
    startTime: '18:00',
    endTime: '21:30',
  },
] as const;

export const LAB_SPACES: readonly LabSpace[] = [
  {
    id: 'sala-reunioes',
    code: 'AMB-01',
    name: 'Sala da Ohmega — Mesa de Reuniões e Gestão',
    shortName: 'Mesa de Reuniões e Gestão',
    macroArea: 'Gestão e Negócios',
    capacity: 12,
    summary: 'Reuniões Scrum, planejamento, estudo e Gestão & Negócios',
    resources: [
      'Mesa coletiva para 12 lugares com pontos de energia',
      'Quadro de planejamento Scrum e gestão visual de entregas',
      'Rede institucional UFMT para documentação e reuniões',
    ],
  },
  {
    id: 'bancada-eletronica',
    code: 'BNC-01',
    name: 'Bancada 01 — Baterias, Eletrônica e Embarcados',
    shortName: 'Bancada 01 · Eletrônica',
    macroArea: 'Baterias e Eletrônica',
    capacity: 4,
    summary: 'ESP32, Arduino, BMS, fontes CC, soldagem e instrumentação',
    resources: [
      'Fontes CC reguláveis e multímetros de bancada',
      'Estação de soldagem, protoboards, chicotes e conectores',
      'Plataformas ESP32, Arduino e módulos de supervisão BMS',
    ],
  },
  {
    id: 'bancada-motores',
    code: 'BNC-02',
    name: 'Bancada 02 — Motores, Controle e Ensaios',
    shortName: 'Bancada 02 · Motores',
    macroArea: 'Motores e Controle',
    capacity: 4,
    summary: 'Acionamentos, pontes H, diferencial eletrônico e ensaios em escala',
    resources: [
      'Bancada experimental em escala reduzida (geometria de Ackermann)',
      'Módulos de potência, pontes H e conversores CC-CC',
      'Instrumentação para aferição de rotação, corrente e tração',
    ],
  },
  {
    id: 'estacao-simulacao',
    code: 'SIM-01',
    name: 'Estação de Simulação e Modelagem (OpenDSS / Python)',
    shortName: 'Estação OpenDSS / Python',
    macroArea: 'Pesquisa e Modelagem',
    capacity: 3,
    summary: 'Fluxo de potência, V2G, microrredes e dimensionamento',
    resources: [
      'Ambiente computacional com OpenDSS integrado a Python',
      'Modelos de redes de distribuição, estratégias V2G e microrredes',
      'Ferramentas de dimensionamento eletromecânico e análise de dados',
    ],
  },
  {
    id: 'sala-completa',
    code: 'INT-01',
    name: 'Sala Completa — Oficina, Minicursos e Extensão',
    shortName: 'Sala Completa · Extensão',
    macroArea: 'Uso Integrado e Extensão',
    capacity: 19,
    summary: 'Reuniões gerais, capacitações, visitas técnicas e recepção externa',
    resources: [
      'Uso integrado da mesa central, bancadas técnicas e estação',
      'Layout para minicursos, oficinas práticas e bancas avaliadoras',
      'Recepção supervisionada de estudantes e parceiros institucionais',
    ],
    isFullRoom: true,
  },
] as const;

export function getSpaceById(spaceId: LabSpaceId): LabSpace {
  const found = LAB_SPACES.find(space => space.id === spaceId);
  return found ?? LAB_SPACES[0];
}

export function formatIsoDateLocal(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDateLocal(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function addDaysIso(isoDate: string, days: number): string {
  const base = parseIsoDateLocal(isoDate);
  base.setDate(base.getDate() + days);
  return formatIsoDateLocal(base);
}

export function getUpcomingWeekDates(baseDateIso: string, totalDays = 7): string[] {
  return Array.from({ length: totalDays }, (_, idx) => addDaysIso(baseDateIso, idx));
}

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
const MONTH_SHORT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
] as const;

export function formatDayChipPtBr(isoDate: string): { weekday: string; dayMonth: string } {
  const date = parseIsoDateLocal(isoDate);
  const weekday = WEEKDAY_SHORT[date.getDay()] ?? 'Dia';
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTH_SHORT[date.getMonth()] ?? 'jan';
  return { weekday, dayMonth: `${day} ${month}` };
}

export function formatFullDatePtBr(isoDate: string): string {
  const date = parseIsoDateLocal(isoDate);
  const weekday = WEEKDAY_SHORT[date.getDay()] ?? '';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${weekday}, ${day}/${month}/${year}`;
}

/**
 * Gera agendamentos institucionais realistas em torno da data de referência para que
 * a agenda apresente ocupação real da semana sem depender de dados pessoais estáticos.
 */
export function buildInitialSeedBookings(referenceDateIso: string = formatIsoDateLocal()): LabBooking[] {
  const year = referenceDateIso.slice(0, 4) || '2026';
  return [
    {
      id: 'seed-ohm-0101',
      protocol: `OHM-${year}-0101`,
      spaceId: 'bancada-eletronica',
      requesterName: 'Subgrupo de Sistemas Embarcados — Ohmega',
      requesterEmail: 'ohmega.ufmt@gmail.com',
      area: 'Baterias e Eletrônica',
      bookingDate: referenceDateIso,
      startTime: '08:00',
      endTime: '12:00',
      participants: 3,
      purpose: 'Integração de telemetria ESP32 e aferição de leitura de corrente do BMS.',
      rulesAccepted: true,
      status: 'confirmado',
      createdBy: null,
      visitorToken: null,
      createdAt: `${referenceDateIso}T07:30:00Z`,
      isSeed: true,
    },
    {
      id: 'seed-ohm-0102',
      protocol: `OHM-${year}-0102`,
      spaceId: 'sala-reunioes',
      requesterName: 'Coordenação de Gestão e Projetos — Ohmega',
      requesterEmail: 'ohmega.ufmt@gmail.com',
      area: 'Gestão e Negócios',
      bookingDate: referenceDateIso,
      startTime: '18:00',
      endTime: '19:30',
      participants: 9,
      purpose: 'Reunião Scrum semanal de alinhamento de cronograma e indicadores das macroáreas.',
      rulesAccepted: true,
      status: 'confirmado',
      createdBy: null,
      visitorToken: null,
      createdAt: `${referenceDateIso}T07:35:00Z`,
      isSeed: true,
    },
    {
      id: 'seed-ohm-0103',
      protocol: `OHM-${year}-0103`,
      spaceId: 'bancada-motores',
      requesterName: 'Subgrupo de Tração e Controle — Ohmega',
      requesterEmail: 'ohmega.ufmt@gmail.com',
      area: 'Motores e Controle',
      bookingDate: addDaysIso(referenceDateIso, 1),
      startTime: '13:30',
      endTime: '17:30',
      participants: 4,
      purpose: 'Ensaio em escala reduzida da malha de diferencial eletrônico (Ackermann).',
      rulesAccepted: true,
      status: 'confirmado',
      createdBy: null,
      visitorToken: null,
      createdAt: `${referenceDateIso}T07:40:00Z`,
      isSeed: true,
    },
    {
      id: 'seed-ohm-0104',
      protocol: `OHM-${year}-0104`,
      spaceId: 'estacao-simulacao',
      requesterName: 'Núcleo de Pesquisa V2G e Redes — FAET/UFMT',
      requesterEmail: 'ohmega.ufmt@gmail.com',
      area: 'Pesquisa / TCC UFMT',
      bookingDate: addDaysIso(referenceDateIso, 1),
      startTime: '08:00',
      endTime: '12:00',
      participants: 2,
      purpose: 'Simulação de fluxo de potência com veículos elétricos e microrredes no OpenDSS.',
      rulesAccepted: true,
      status: 'confirmado',
      createdBy: null,
      visitorToken: null,
      createdAt: `${referenceDateIso}T07:45:00Z`,
      isSeed: true,
    },
    {
      id: 'seed-ohm-0105',
      protocol: `OHM-${year}-0105`,
      spaceId: 'sala-completa',
      requesterName: 'Comissão de Extensão Universitária — Ohmega',
      requesterEmail: 'ohmega.ufmt@gmail.com',
      area: 'Extensão / Visita Externa',
      bookingDate: addDaysIso(referenceDateIso, 3),
      startTime: '08:00',
      endTime: '12:00',
      participants: 16,
      purpose: 'Oficina introdutória de eletrônica aplicada, Arduino e mobilidade elétrica.',
      rulesAccepted: true,
      status: 'confirmado',
      createdBy: null,
      visitorToken: null,
      createdAt: `${referenceDateIso}T07:50:00Z`,
      isSeed: true,
    },
  ];
}
