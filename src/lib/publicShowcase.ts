import type { AuditLog, OhmegaEvent, Project } from '../types';
import { GUEST_PROFILE_ID } from './publicMode';

/**
 * Vitrine institucional pública da equipe Ohmega (Engenharia Elétrica — UFMT).
 *
 * Como as políticas de RLS do banco exigem `auth.role() = 'authenticated'`, visitantes sem sessão
 * JWT recebem listas vazias ao consultar tabelas internas. Este módulo fornece exclusivamente
 * informações técnicas e institucionais públicas da equipe — sem e-mails pessoais nem dados sensíveis —
 * para consulta aberta por bancas e avaliadores.
 */

const SHOWCASE_ID_PREFIX = 'showcase-';

export interface ShowcaseProjectDetail extends Project {
  completed_hours: number;
  member_count: number;
  task_counts: {
    total: number;
    done: number;
  };
  technical_summary: string;
  deliverables: readonly string[];
}

export interface PublicShowcaseBundle {
  projects: ShowcaseProjectDetail[];
  taskCounts: Record<string, { total: number; done: number }>;
  memberCounts: Record<string, number>;
}

function formatIsoDateOffset(baseDate: Date, offsetDays: number): string {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
  const yyyy = copy.getFullYear();
  const mm = String(copy.getMonth() + 1).padStart(2, '0');
  const dd = String(copy.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function isShowcaseProjectId(projectId: string | null | undefined): boolean {
  return typeof projectId === 'string' && projectId.startsWith(SHOWCASE_ID_PREFIX);
}

export function getPublicShowcaseProjects(referenceDate: Date = new Date()): ShowcaseProjectDetail[] {
  return [
    {
      id: 'showcase-proj-controlador-tracao',
      title: 'Controlador de Tração Ohmega',
      description:
        'Desenvolvimento de arquitetura de acionamento eletrônico, sensoriamento de corrente e tensão e malha de controle embarcada para propulsão elétrica veicular.',
      type: 'projeto',
      status: 'ativo',
      priority: 'alta',
      start_date: formatIsoDateOffset(referenceDate, -45),
      end_date: formatIsoDateOffset(referenceDate, 45),
      estimated_hours: 160,
      completed_hours: 96,
      member_count: 6,
      task_counts: { total: 12, done: 7 },
      cover_color: '#59BE48',
      reviewer_id: null,
      reviewer_name: 'Profa. Camila Fantin',
      created_by: GUEST_PROFILE_ID,
      created_by_name: 'Equipe Ohmega UFMT',
      created_at: '2026-02-10T12:00:00Z',
      technical_summary:
        'Projeto de potência e controle dedicado ao estágio de tração elétrica da equipe, integrando proteção sobrecorrente, leitura isolada de barramento CC e modulação PWM com telemetria de bancada.',
      deliverables: [
        'Esquemático e layout de placa do estágio de potência e driver isolado',
        'Firmware embarcado de aquisição de corrente, tensão e rampa de aceleração',
        'Ensaios térmicos e validação em bancada instrumentada no laboratório da UFMT',
      ],
    },
    {
      id: 'showcase-pesq-v2g-opendss',
      title: 'Pesquisa V2G e Microrredes em Cuiabá (OpenDSS + Python)',
      description:
        'Modelagem e simulação de recarga de veículos elétricos e integração Vehicle-to-Grid (V2G) com microrredes em alimentadores de distribuição de Cuiabá utilizando OpenDSS e Python.',
      type: 'pesquisa',
      status: 'ativo',
      priority: 'alta',
      start_date: formatIsoDateOffset(referenceDate, -60),
      end_date: formatIsoDateOffset(referenceDate, 30),
      estimated_hours: 140,
      completed_hours: 112,
      member_count: 5,
      task_counts: { total: 10, done: 8 },
      cover_color: '#8B5CF6',
      reviewer_id: null,
      reviewer_name: 'Profa. Camila Fantin',
      created_by: GUEST_PROFILE_ID,
      created_by_name: 'Equipe Ohmega UFMT',
      created_at: '2026-01-20T12:00:00Z',
      technical_summary:
        'Investigação técnico-científica do perfil de tensão, perdas elétricas e despacho bidirecional V2G em redes de distribuição urbanas sob cenários climáticos e de carga de Cuiabá-MT.',
      deliverables: [
        'Rotinas automatizadas de co-simulação em Python integradas ao OpenDSS',
        'Análise de curvas diárias de demanda, geração fotovoltaica distribuída e suporte V2G',
        'Produção de artigos científicos para submissão ao COBENGE e ao CBA',
      ],
    },
    {
      id: 'showcase-proj-diferencial-ackermann',
      title: 'Diferencial Eletrônico (Geometria de Ackermann / ESP32)',
      description:
        'Sistema embarcado em ESP32 para distribuição dinâmica de velocidade angular entre rodas motrizes traseiras independentes a partir do ângulo de esterçamento e cinemática de Ackermann.',
      type: 'projeto',
      status: 'concluido',
      priority: 'alta',
      start_date: formatIsoDateOffset(referenceDate, -150),
      end_date: formatIsoDateOffset(referenceDate, -20),
      estimated_hours: 120,
      completed_hours: 120,
      member_count: 5,
      task_counts: { total: 9, done: 9 },
      cover_color: '#3B82F6',
      reviewer_id: null,
      reviewer_name: 'Coordenação Técnica Ohmega',
      created_by: GUEST_PROFILE_ID,
      created_by_name: 'Equipe Ohmega UFMT',
      created_at: '2025-10-15T12:00:00Z',
      technical_summary:
        'Substituição do diferencial mecânico convencional por controle eletrônico independente das rodas motrizes, calculando em tempo real no ESP32 as referências de rotação interna e externa em curvas.',
      deliverables: [
        'Modelagem matemática da geometria de direção de Ackermann embarcada em C++/ESP32',
        'Sensoriamento angular do volante com filtragem digital e proteção de falha de leitura',
        'Validação experimental das referências diferenciais de velocidade em bancada',
      ],
    },
    {
      id: 'showcase-proj-prototipo-solar',
      title: 'Protótipo Veicular Elétrico Solar',
      description:
        'Projeto, integração elétrica e validação experimental de protótipo veicular elétrico alimentado por geração fotovoltaica embarcada e sistema de armazenamento monitorado.',
      type: 'projeto',
      status: 'concluido',
      priority: 'media',
      start_date: formatIsoDateOffset(referenceDate, -240),
      end_date: formatIsoDateOffset(referenceDate, -90),
      estimated_hours: 220,
      completed_hours: 220,
      member_count: 8,
      task_counts: { total: 14, done: 14 },
      cover_color: '#10B981',
      reviewer_id: null,
      reviewer_name: 'Profa. Camila Fantin',
      created_by: GUEST_PROFILE_ID,
      created_by_name: 'Equipe Ohmega UFMT',
      created_at: '2025-06-01T12:00:00Z',
      technical_summary:
        'Desenvolvimento multidisciplinar do primeiro veículo elétrico com recarga fotovoltaica da equipe, consolidando chassi leve, chicote elétrico protegido, telemetria básica e ensaios de autonomia.',
      deliverables: [
        'Dimensionamento energético do arranjo fotovoltaico, controlador MPPT e banco de baterias',
        'Montagem elétrica completa com dispositivos de seccionamento e emergência',
        'Testes práticos de rodagem e demonstrações de extensão universitária em escolas públicas',
      ],
    },
  ];
}

export function getPublicShowcaseBundle(referenceDate: Date = new Date()): PublicShowcaseBundle {
  const projects = getPublicShowcaseProjects(referenceDate);
  const taskCounts: Record<string, { total: number; done: number }> = {};
  const memberCounts: Record<string, number> = {};

  for (const project of projects) {
    taskCounts[project.id] = { ...project.task_counts };
    memberCounts[project.id] = project.member_count;
  }

  return { projects, taskCounts, memberCounts };
}

export function getShowcaseProjectById(
  projectId: string,
  referenceDate: Date = new Date(),
): ShowcaseProjectDetail | undefined {
  return getPublicShowcaseProjects(referenceDate).find(p => p.id === projectId);
}

export function getPublicShowcaseEvents(referenceDate: Date = new Date()): OhmegaEvent[] {
  return [
    {
      id: 'showcase-ev-reuniao-quinzenal',
      title: 'Reunião Geral Quinzenal',
      description: 'Alinhamento técnico dos núcleos de projetos, acompanhamento de metas e pauta institucional da equipe Ohmega.',
      event_date: formatIsoDateOffset(referenceDate, 2),
      start_time: '14:00:00',
      end_time: '15:30:00',
      event_type: 'reuniao',
      custom_emoji: null,
      custom_color: '#3B82F6',
      recurrence_type: 'biweekly',
      recurrence_end_date: formatIsoDateOffset(referenceDate, 90),
      location: 'Bloco da Engenharia Elétrica — UFMT',
      priority: 'media',
      status: 'pendente',
      created_by: GUEST_PROFILE_ID,
      created_by_name: 'Coordenação Ohmega',
      created_at: '2026-03-01T12:00:00Z',
    },
    {
      id: 'showcase-ev-oficina-opendss',
      title: 'Oficina de Bancada e Simulação OpenDSS',
      description: 'Prática integrada de instrumentação eletrônica no laboratório e co-simulação Python + OpenDSS para redes com V2G.',
      event_date: formatIsoDateOffset(referenceDate, 5),
      start_time: '09:00:00',
      end_time: '12:00:00',
      event_type: 'oficina',
      custom_emoji: null,
      custom_color: '#59BE48',
      recurrence_type: 'none',
      recurrence_end_date: null,
      location: 'Laboratório Ohmega — Engenharia Elétrica UFMT',
      priority: 'alta',
      status: 'pendente',
      created_by: GUEST_PROFILE_ID,
      created_by_name: 'Núcleo de Pesquisa e Bancada',
      created_at: '2026-03-05T12:00:00Z',
    },
    {
      id: 'showcase-ev-submissao-cobenge',
      title: 'Submissão COBENGE',
      description: 'Revisão final e envio de trabalho técnico-pedagógico da equipe ao Congresso Brasileiro de Educação em Engenharia.',
      event_date: formatIsoDateOffset(referenceDate, 12),
      start_time: '18:00:00',
      end_time: '23:59:00',
      event_type: 'prazo',
      custom_emoji: null,
      custom_color: '#F59E0B',
      recurrence_type: 'none',
      recurrence_end_date: null,
      location: 'Portal ABENGE / COBENGE',
      priority: 'alta',
      status: 'pendente',
      created_by: GUEST_PROFILE_ID,
      created_by_name: 'Orientação Acadêmica UFMT',
      created_at: '2026-03-10T12:00:00Z',
    },
    {
      id: 'showcase-ev-submissao-cba',
      title: 'Submissão Artigo CBA',
      description: 'Entrega do artigo científico sobre controle veicular e integração V2G em microrredes ao Congresso Brasileiro de Automática.',
      event_date: formatIsoDateOffset(referenceDate, 19),
      start_time: '18:00:00',
      end_time: '23:59:00',
      event_type: 'apresentacao',
      custom_emoji: null,
      custom_color: '#8B5CF6',
      recurrence_type: 'none',
      recurrence_end_date: null,
      location: 'Sociedade Brasileira de Automática (SBA)',
      priority: 'alta',
      status: 'pendente',
      created_by: GUEST_PROFILE_ID,
      created_by_name: 'Núcleo de Pesquisa V2G',
      created_at: '2026-03-12T12:00:00Z',
    },
  ];
}

export function getPublicShowcaseAuditLogs(referenceDate: Date = new Date()): AuditLog[] {
  const oneDayMs = 86_400_000;
  const baseMs = referenceDate.getTime();
  return [
    {
      id: 'showcase-audit-1',
      user_id: GUEST_PROFILE_ID,
      user_name: 'Coordenação Ohmega UFMT',
      action: 'Criou comunicado',
      details: 'Regimento Interno e sistema de agendamento do laboratório disponíveis para consulta pública',
      entity_type: 'system',
      entity_id: null,
      created_at: new Date(baseMs - 1 * oneDayMs).toISOString(),
    },
    {
      id: 'showcase-audit-2',
      user_id: GUEST_PROFILE_ID,
      user_name: 'Núcleo de Propulsão e Controle',
      action: 'Alterou status',
      details: 'Controlador de Tração Ohmega — ensaios de malha de corrente em bancada',
      entity_type: 'project',
      entity_id: 'showcase-proj-controlador-tracao',
      created_at: new Date(baseMs - 3 * oneDayMs).toISOString(),
    },
    {
      id: 'showcase-audit-3',
      user_id: GUEST_PROFILE_ID,
      user_name: 'Núcleo de Sistemas de Energia',
      action: 'Criou evento',
      details: 'Oficina de Bancada e Simulação OpenDSS — cenários V2G em Cuiabá',
      entity_type: 'event',
      entity_id: 'showcase-ev-oficina-opendss',
      created_at: new Date(baseMs - 5 * oneDayMs).toISOString(),
    },
    {
      id: 'showcase-audit-4',
      user_id: GUEST_PROFILE_ID,
      user_name: 'Núcleo de Sistemas Embarcados',
      action: 'Marcou como concluído',
      details: 'Diferencial Eletrônico (Geometria de Ackermann / ESP32) — 120h registradas',
      entity_type: 'project',
      entity_id: 'showcase-proj-diferencial-ackermann',
      created_at: new Date(baseMs - 10 * oneDayMs).toISOString(),
    },
  ];
}
