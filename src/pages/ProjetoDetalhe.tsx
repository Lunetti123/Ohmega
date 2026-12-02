import { useEffect, useState, useCallback, useRef } from 'react';
import ActivityTimeline from '../components/ActivityTimeline';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { authenticateSession, handleFailedAuthSession, signOutClean } from '../lib/auth';
import { logAudit } from '../lib/audit';
import { chatCompletionWithHistory } from '../lib/openai';
import type { ChatMessage } from '../lib/openai';
import Sidebar from '../components/Sidebar';
import AuthErrorScreen from '../components/AuthErrorScreen';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import SimpleMarkdown from '../components/SimpleMarkdown';
import { useAI } from '../lib/AIContext';
import { sendTaskAssignedEmail, isEmailConfigured } from '../lib/email';
import {
  ArrowLeft, Plus, X, Users, CheckSquare, Clock, Paperclip,
  MessageSquare, Sparkles, Send, Trash2, Edit2, ChevronDown, BookOpen,
  FileText, Upload, Bot, Loader2, Brain, Bookmark, BookmarkCheck,
  AlertTriangle, Lightbulb, Menu,
  Calendar, UserCheck, Settings, Square, SquareCheck, Image as ImageIcon
} from 'lucide-react';

const TASK_STATUSES = [
  { key: 'pendente',     label: 'Pendente',     color: '#F59E0B', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-400', icon: '○' },
  { key: 'em_andamento', label: 'Em Andamento', color: '#3B82F6', bg: 'bg-blue-500/10',   border: 'border-blue-500/30',   text: 'text-blue-400',   icon: '◑' },
  { key: 'revisao',      label: 'Revisão',      color: '#8B5CF6', bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-400', icon: '◕' },
  { key: 'concluida',    label: 'Concluída',    color: '#10B981', bg: 'bg-green-500/10',  border: 'border-green-500/30',  text: 'text-green-400',  icon: '●' },
];

const PRIORITIES = [
  { key: 'alta',  label: '🔴 Alta',  c: 'text-red-400' },
  { key: 'media', label: '🟡 Média', c: 'text-yellow-400' },
  { key: 'baixa', label: '🟢 Baixa', c: 'text-green-400' },
];

const MEMBER_ROLES = ['lider', 'membro', 'auxiliar'];

const PROJ_STATUSES = ['ativo', 'pausado', 'concluido', 'cancelado'];

type Tab    = 'kanban' | 'membros' | 'diario' | 'arquivos' | 'comentarios' | 'gpt';
type AiSub  = 'relatorio' | 'sugestoes' | 'historico' | 'chat';

const REPORT_LEVELS = [
  { key: 'leve',   label: 'Leve',   emoji: '🟢', desc: 'Construtivo e gentil',         color: '#10B981' },
  { key: 'normal', label: 'Normal', emoji: '🟡', desc: 'Direto e equilibrado',          color: '#F59E0B' },
  { key: 'pesada', label: 'Pesada', emoji: '🔴', desc: 'Forte e contundente',           color: '#EF4444' },
  { key: 'brutal', label: 'BRUTAL', emoji: '💀', desc: 'Sem filtros — não recomendado', color: '#7C3AED' },
];

const REP_DEPTHS = [
  { key: 'resumido',  label: 'Resumido',  emoji: '⚡', desc: 'Curto e direto ao ponto',         longDesc: 'Máximo 300 palavras. Apenas os pontos essenciais.' },
  { key: 'normal',    label: 'Normal',    emoji: '📄', desc: 'Equilibrado e bem estruturado',    longDesc: '400-600 palavras. Cobre todos os aspectos importantes.' },
  { key: 'detalhado', label: 'Detalhado', emoji: '📋', desc: 'Análise completa com mais dados',  longDesc: '700-1000 palavras. Detalha tarefas, membros e riscos.' },
  { key: 'profundo',  label: 'Profundo',  emoji: '🔬', desc: 'Análise técnica aprofundada',      longDesc: '1000+ palavras. Cobre cada aspecto sem deixar nada de fora.' },
];

const REP_TONES = [
  { key: 'tecnico',      label: 'Técnico',          emoji: '⚙️', desc: 'Terminologia de projetos e engenharia',           longDesc: 'Linguagem técnica, métricas, indicadores. Ideal para equipes de engenharia.' },
  { key: 'engenheiro',   label: 'Eng. Elétrica',    emoji: '🔌', desc: 'Perspectiva de um engenheiro eletricista',         longDesc: 'Analisa como um engenheiro elétrico: rigor técnico, cronograma, riscos de projeto.' },
  { key: 'formal',       label: 'Formal',            emoji: '🎓', desc: 'Relatório profissional corporativo',               longDesc: 'Estilo de relatório acadêmico/corporativo, estruturado e formal.' },
  { key: 'simples',      label: 'Simples',            emoji: '💬', desc: 'Linguagem acessível, sem jargões',                longDesc: 'Fácil de entender para qualquer membro da equipe.' },
];

const SUG_CATEGORIES = [
  { key: 'geral',           label: 'Visão Geral',       emoji: '🌐', desc: 'Sugestões amplas sobre o projeto',       longDesc: 'Análise abrangente cobrindo gestão, equipe, tarefas e prazos.' },
  { key: 'criticas',        label: 'Críticas',          emoji: '🚨', desc: 'Pontos críticos, bloqueios e urgências', longDesc: 'A IA identifica riscos críticos, bloqueios ativos e pontos que podem travar o projeto.' },
  { key: 'tarefas',         label: 'Tarefas',           emoji: '📋', desc: 'Gera e cria tarefas para o projeto',     longDesc: 'A IA propõe as tarefas que deveriam existir no projeto e as cria direto no kanban.' },
  { key: 'autogestao',      label: 'Autogerenciamento', emoji: '⚙️', desc: 'Como a equipe pode se organizar melhor', longDesc: 'Metodologias, processos, reuniões e fluxo de trabalho interno.' },
  { key: 'agenda',          label: 'Agenda / Prazos',   emoji: '📅', desc: 'Análise do cronograma e datas',          longDesc: 'Avalia prazos, tarefas atrasadas e realismo do cronograma.' },
  { key: 'equipe',          label: 'Equipe',             emoji: '👥', desc: 'Dinâmica e distribuição de trabalho',   longDesc: 'Distribuição de responsabilidades, colaboração e carga por membro.' },
  { key: 'riscos',          label: 'Riscos',             emoji: '⚠️', desc: 'Riscos e como mitigá-los',             longDesc: 'Analisa pontos vulneráveis, possíveis falhas e como preveni-las.' },
  { key: 'qualidade',       label: 'Qualidade',          emoji: '✅', desc: 'Padrão de entrega e critérios',         longDesc: 'Completude das tarefas, documentação e clareza dos objetivos.' },
  { key: 'comunicacao',     label: 'Comunicação',        emoji: '💬', desc: 'Fluxo de informações na equipe',        longDesc: 'Transparência, alinhamento e comunicação entre membros.' },
];

function buildConfiguredReportPrompt(
  config: { depth: string; tone: string; includes: Record<string, boolean>; notes: string },
  ctx: string
): string {
  const toneMap: Record<string, string> = {
    tecnico:    'Use linguagem técnica e precisa, com terminologia de gestão de projetos e engenharia.',
    engenheiro: 'Escreva como um engenheiro elétrico experiente analisando um projeto de pesquisa/extensão universitária. Use rigor técnico, mencione métricas, cronogramas e riscos de forma estruturada. Analogias com sistemas elétricos são bem-vindas.',
    formal:     'Use linguagem formal e profissional, como um relatório corporativo ou acadêmico.',
    simples:    'Use linguagem simples e acessível, evite jargões técnicos.',
  };
  const depthMap: Record<string, string> = {
    resumido:  'Seja CONCISO. Máximo 300 palavras. Apenas os pontos principais.',
    normal:    'Profundidade equilibrada. 400-600 palavras.',
    detalhado: 'Seja DETALHADO. 700-1000 palavras. Cubra todos os aspectos.',
    profundo:  'Análise PROFUNDA e completa. 1000+ palavras. Não deixe nada de fora.',
  };
  const includesList = Object.entries(config.includes)
    .filter(([, v]) => v)
    .map(([k]) => ({ tarefas: 'status das tarefas', membros: 'equipe e responsabilidades', prazos: 'prazos e cronograma', riscos: 'riscos e pontos de atenção', comentarios: 'comentários da equipe' }[k] ?? k))
    .join(', ');
  return `Você é um especialista em gestão de projetos. ${toneMap[config.tone] ?? ''}
${depthMap[config.depth] ?? ''}
Foque em: ${includesList || 'todos os aspectos'}.
Responda SEMPRE em português brasileiro. Use formatação markdown.
${config.notes ? `\nContexto adicional fornecido: ${config.notes}` : ''}
${ctx}
Estruture o relatório em: Visão Geral · Status das Tarefas · Equipe · Riscos e Atenções · Próximos Passos.`;
}

function buildSuggestionPrompt(category: string, level: string, ctx: string): string {
  const levelTone: Record<string, string> = {
    leve:   'Tom gentil e encorajador. Sugestões construtivas.',
    normal: 'Tom equilibrado e direto ao ponto.',
    pesada: 'Tom crítico e urgente. Aponte falhas com clareza.',
    brutal: 'Sem filtros. Questione cada aspecto com tom implacável (sem palavrões). Eles pediram o modo brutal.',
  };
  const catPrompt: Record<string, string> = {
    geral:            'Gere sugestões amplas cobrindo todos os aspectos do projeto.',
    criticas: `Você é um gestor de projetos experiente. Analise este projeto e identifique os PONTOS CRÍTICOS: bloqueios ativos, riscos iminentes, dependências não resolvidas, membros sobrecarregados, prazos impossíveis.
Seja direto e honesto. Liste cada ponto crítico com: 🔴 título do problema + explicação do impacto + sugestão de como resolver.
NÃO crie tarefas — apenas aponte os problemas críticos com clareza.`,
    tarefas: `Você é um gestor de projetos especializado. Analise o projeto e identifique as 5 a 8 tarefas que DEVERIAM EXISTIR mas ainda não existem (ou que precisam ser criadas).
Pense: o que está faltando para o projeto avançar? Quais entregas estão sem tarefa?
PRIMEIRO escreva 2-3 linhas de análise. DEPOIS retorne EXATAMENTE este JSON (sem nada antes ou depois):
{"action":"create_tasks","tasks":[{"title":"...","description":"...","priority":"alta|media|baixa","estimated_hours":4,"due_date":null}]}`,
    autogestao:       'Foque em como a equipe pode melhorar sua auto-organização, processos e metodologia de trabalho.',
    agenda:           'Analise os prazos e cronograma. Sugira ajustes realistas, redistribuição de datas e como evitar atrasos.',
    equipe:           'Analise a dinâmica da equipe, distribuição de tarefas e colaboração entre membros.',
    riscos:           'Identifique riscos. Sugira como prevenir ou mitigar cada um.',
    qualidade:        'Avalie a qualidade do trabalho. Sugira critérios de aceitação, revisão e padrões de entrega.',
    comunicacao:      'Analise a comunicação interna. Sugira melhorias no alinhamento e transparência.',
  };
  return `Você é um consultor especializado em projetos universitários. ${levelTone[level] ?? ''}
${catPrompt[category] ?? ''}
Responda em português brasileiro.
Formato OBRIGATÓRIO: lista de sugestões com emoji + **título em negrito** + explicação máx 2 linhas por item.
Mínimo 7 sugestões. Seja específico para os dados deste projeto.
${ctx}`;
}

function buildProjectReportContext(project: any, tasks: any[], members: any[], allUsers: any[] = [], activities: any[] = []): string {
  const atrasadas = tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'concluida');
  const resolvedMembers = members.map((m: any) => {
    const u = allUsers.find((u: any) => u.id === m.user_id);
    return `- ${u?.name ?? m.user_name ?? 'Sem nome'} (${m.role ?? 'membro'})`;
  });
  const totalHoursLogged = activities.reduce((s: number, a: any) => s + (a.hours_spent || 0), 0);
  const totalEstimated = tasks.reduce((s: number, t: any) => s + (t.estimated_hours || 0), 0) + (project.estimated_hours || 0);
  const activityLines = activities
    .sort((a: any, b: any) => new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime())
    .slice(0, 15)
    .map((a: any) => {
      const author = allUsers.find((u: any) => u.id === a.user_id)?.name ?? a.user_name ?? 'Desconhecido';
      const participants = Array.isArray(a.participant_users) && a.participant_users.length > 0 ? a.participant_users.map((u: any) => u.name).join(', ') : author;
      return `- [${new Date(a.activity_date + 'T12:00:00').toLocaleDateString('pt-BR')}] ${a.title} — por ${participants} (${a.hours_spent}h, ${a.activity_type})`;
    });
  return `
=== PROJETO ===
Título: ${project.title}
Tipo: ${project.type} | Status: ${project.status} | Prioridade: ${project.priority ?? 'N/A'}
Descrição: ${project.description ?? 'Sem descrição'}
Criado por: ${allUsers.find((u: any) => u.id === project.created_by)?.name ?? project.created_by_name ?? 'Administrador'}
Período: ${project.start_date ?? 'N/D'} → ${project.end_date ?? 'N/D'}
Horas estimadas: ${totalEstimated || 'N/D'} | Horas registradas: ${totalHoursLogged}
${project.reviewer_name ? `Revisor/Orientador: ${project.reviewer_name}` : ''}

=== EQUIPE (${members.length} membros) ===
${resolvedMembers.join('\n') || 'Nenhum membro'}

=== TAREFAS (${tasks.length} total) ===
Pendentes: ${tasks.filter(t => t.status === 'pendente').length}
Em andamento: ${tasks.filter(t => t.status === 'em_andamento').length}
Em revisão: ${tasks.filter(t => t.status === 'revisao').length}
Concluídas: ${tasks.filter(t => t.status === 'concluida').length}
Atrasadas: ${atrasadas.length}

Lista:
${tasks.map(t => {
  const assignees = Array.isArray(t.assigned_users) && t.assigned_users.length > 0 ? t.assigned_users.map((u: any) => u.name).join(', ') : (t.assigned_to_name ?? 'sem responsável');
  return `- [${t.status}] ${t.title} | ${t.priority ?? 'média'} | ${assignees} | prazo: ${t.due_date ?? 'N/D'} | estimativa: ${t.estimated_hours ?? '?'}h`;
}).join('\n') || 'Nenhuma tarefa'}

=== DIÁRIO DE ATIVIDADES (${activities.length} total · ${totalHoursLogged}h registradas) ===
${activityLines.join('\n') || 'Nenhuma atividade registrada'}
`;
}

function buildProjectChatPrompt(project: any, tasks: any[], members: any[], files: any[], activities: any[] = [], allUsers: any[] = []): string {
  const memberList = members.length
    ? members.map((m: any) => {
        const u = allUsers.find((u: any) => u.id === m.user_id);
        const name = u?.name ?? m.user_name ?? 'Sem nome';
        return `- "${name}" (id: ${m.user_id}, cargo: ${m.role ?? 'membro'})`;
      }).join('\n')
    : '- Nenhum membro cadastrado neste projeto';

  const fileList = files.length
    ? files.map((f: any) => `- "${f.name}" (tipo: ${f.file_type ?? 'desconhecido'})`).join('\n')
    : '- Nenhum arquivo anexado';

  const atrasadas = tasks.filter((t: any) => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'concluida');
  const totalHoursLogged = activities.reduce((s: number, a: any) => s + (a.hours_spent || 0), 0);

  const activityLines = activities
    .sort((a: any, b: any) => new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime())
    .slice(0, 15)
    .map((a: any) => {
      const author = allUsers.find((u: any) => u.id === a.user_id)?.name ?? a.user_name ?? 'Desconhecido';
      const participants = Array.isArray(a.participant_users) && a.participant_users.length > 0 ? a.participant_users.map((u: any) => u.name).join(', ') : author;
      return `- ${new Date(a.activity_date + 'T12:00:00').toLocaleDateString('pt-BR')}: "${a.title}" — por **${participants}** (${a.hours_spent}h, tipo: ${a.activity_type})`;
    });

  return `Você é o assistente técnico EXCLUSIVO do projeto "${project.title}" (${project.type}, status: ${project.status}).
Este projeto pertence à equipe OHMEGA, de Engenharia Elétrica da UFMT.
Responda sempre em português brasileiro. Seja direto, técnico e específico para este projeto.
Você tem acesso a TODOS os dados do projeto abaixo — use-os para gerar análises precisas.

=== MEMBROS DESTE PROJETO (use estes IDs ao atribuir tarefas) ===
${memberList}

=== ARQUIVOS ANEXADOS ===
${fileList}

=== DADOS DO PROJETO ===
Descrição: ${project.description ?? 'Sem descrição'}
Criado por: ${allUsers.find((u: any) => u.id === project.created_by)?.name ?? project.created_by_name ?? 'Administrador'}${project.reviewer_name ? ` | Revisor: ${project.reviewer_name}` : ''}
Período: ${project.start_date ?? 'N/D'} → ${project.end_date ?? 'N/D'}
Horas estimadas: ${(project.estimated_hours || 0)}h | Horas registradas pela equipe: ${totalHoursLogged}h

=== TAREFAS (${tasks.length} total · ${atrasadas.length} atrasada${atrasadas.length !== 1 ? 's' : ''}) ===
${tasks.map((t: any) => {
  const assignees = Array.isArray(t.assigned_users) && t.assigned_users.length > 0 ? t.assigned_users.map((u: any) => u.name).join(', ') : (t.assigned_to_name ?? 'sem responsável');
  return `- [${t.status}] ${t.title} | ${t.priority ?? 'média'} | ${assignees} | prazo: ${t.due_date ?? 'N/D'} | estimativa: ${t.estimated_hours ?? '?'}h`;
}).join('\n') || '- Nenhuma tarefa'}

=== DIÁRIO DE ATIVIDADES (${activities.length} registros · ${totalHoursLogged}h totais) ===
${activityLines.join('\n') || '- Nenhuma atividade registrada recente'}

=== CAPACIDADES ===
Você PODE criar tarefas. Quando o usuário pedir, retorne EXATAMENTE este JSON (sem nada antes/depois):
{"action":"create_tasks","tasks":[{"title":"...","description":"...","priority":"alta|media|baixa","estimated_hours":4,"due_date":"YYYY-MM-DD ou null","assigned_users":[{"id":"id_do_membro","name":"nome_do_membro"}]}]}

Você PODE analisar o diário de atividades para saber exatamente quem fez o quê, quantas horas cada membro trabalhou, e em que tipo de atividade.

=== REGRAS ANTI-ALUCINAÇÃO (INVIOLÁVEIS) ===
- NUNCA confirme que criou uma tarefa antes de retornar o JSON — é o usuário quem confirma.
- NUNCA invente IDs — use SOMENTE os IDs exatos da lista de membros acima.
- Se o usuário mencionar um nome que NÃO estiver na lista de membros, PERGUNTE:
  "Não encontrei '[nome]' nos membros deste projeto. Deixo sem responsável, ou atribuo a [membros disponíveis]?"
- Se o usuário insistir em adicionar alguém não cadastrado: RECUSE educadamente.
  "Só posso atribuir a membros cadastrados neste projeto. Forçar um nome não cadastrado causaria erro."
- Retorne ERRO "Membro Inválido" caso detecte que gerou um ID inexistente na lista acima.
- Quando falar sobre atividades do diário, SEMPRE cite o autor real (o nome que aparece em cada entrada).
- NUNCA diga que todos os registros são do mesmo usuário se os dados mostrarem autores diferentes.`;
}

// Componente fora do componente principal para evitar recriação a cada render
function ReportResultCard({ rep, onBookmark, bookmarkLoading }: { rep: any; onBookmark: (id: string, cur: boolean) => void; bookmarkLoading: string | null }) {
  if (!rep) return null;
  return (
    <div className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden mt-4">
      <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-gray-800 bg-[#1a1a1a]">
        <div>
          <p className="font-bold text-sm text-white">{rep.title}</p>
          <p className="text-xs text-gray-500 mt-0.5">por {rep.created_by_name} · {rep.tokens_used} tokens</p>
        </div>
        <button onClick={() => onBookmark(rep.id, rep.is_bookmarked)} disabled={bookmarkLoading === rep.id}
          className="text-gray-400 hover:text-yellow-400 transition active:scale-90 flex-shrink-0">
          {rep.is_bookmarked ? <BookmarkCheck className="w-4 h-4 text-yellow-400" /> : <Bookmark className="w-4 h-4" />}
        </button>
      </div>
      <div className="p-5 max-h-[480px] overflow-y-auto">
        <SimpleMarkdown text={rep.content} />
      </div>
    </div>
  );
}

function tryParseTaskCreation(text: string): any[] | null {
  try {
    const match = text.match(/\{"action"\s*:\s*"create_tasks"[\s\S]*?"tasks"\s*:\s*\[[\s\S]*?\]\s*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    if (parsed.action === 'create_tasks' && Array.isArray(parsed.tasks)) return parsed.tasks;
    return null;
  } catch { return null; }
}


export default function ProjetoDetalhe() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const { toasts, addToast, removeToast } = useToast();
  const { openPanel, pendingFormFill, clearFormFill } = useAI();

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sidebar, setSidebar] = useState(() => window.innerWidth >= 768);
  const [project, setProject] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [teamRoles, setTeamRoles] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [tab, setTab] = useState<Tab>('kanban');

  // Task form
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editTask, setEditTask] = useState<any>(null);
  const [taskForm, setTaskForm] = useState({
    title: '', description: '', priority: 'media', assigned_to: '', assigned_to_name: '',
    assigned_users: [] as any[],
    estimated_hours: '', due_date: '', task_type: 'tarefa', assigned_cargo: '',
    checklist: [] as { id: string; text: string; done: boolean }[],
  });
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [savingTask, setSavingTask] = useState(false);
  const [confirmDelTask, setConfirmDelTask] = useState<string | null>(null);

  // Form-fill via IA para Nova Tarefa
  useEffect(() => {
    if (pendingFormFill?.formId === 'new_task' && showTaskModal && !editTask) {
      setTaskForm(prev => ({ ...prev, ...pendingFormFill.fields }));
      clearFormFill();
      addToast('Campos preenchidos pela IA! ⚡');
    }
  }, [pendingFormFill, showTaskModal, editTask, clearFormFill, addToast]);

  // Member form
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [memberForm, setMemberForm] = useState({ user_id: '', role: 'membro' });
  const [savingMember, setSavingMember] = useState(false);

  // Comment
  const [commentText, setCommentText] = useState('');
  const [savingComment, setSavingComment] = useState(false);

  // File upload
  const [uploadingFile, setUploadingFile] = useState(false);

  // Edit project
  const [showEditProject, setShowEditProject] = useState(false);
  const [editProjectForm, setEditProjectForm] = useState<any>(null);
  const [savingProject, setSavingProject] = useState(false);

  // ── Assistente IA (tab) ────────────────────────────────────
  const [aiSub, setAiSub]                 = useState<AiSub>('relatorio');
  const [repConfig, setRepConfig] = useState({
    depth: 'normal',
    tone: 'tecnico',
    includes: { tarefas: true, membros: true, prazos: true, riscos: true, comentarios: false },
    notes: '',
  });
  const [sugCategory, setSugCategory] = useState('geral');
  const [sugLevel, setSugLevel]       = useState('normal');
  const [generatingSug, setGeneratingSug] = useState(false);
  const [showBrutal, setShowBrutal]       = useState(false);
  const [pendingCriticalTasks, setPendingCriticalTasks] = useState<any[] | null>(null);
  const [generatingRep, setGeneratingRep] = useState(false);
  const [currentReport, setCurrentReport] = useState<any | null>(null);
  const [reports, setReports]             = useState<any[]>([]);
  const [expandedRep, setExpandedRep]     = useState<string | null>(null);
  const [bookmarkLoading, setBookmarkLoading] = useState<string | null>(null);
  // Project-specific chat
  const [projChatMsgs, setProjChatMsgs]     = useState<any[]>([]);
  const [projChatInput, setProjChatInput]   = useState('');
  const [projChatSending, setProjChatSending] = useState(false);
  const [projChatSessId, setProjChatSessId] = useState<string | null>(null);
  const projChatEndRef = useRef<HTMLDivElement>(null);

  // Edit project status inline
  const [editingStatus, setEditingStatus] = useState(false);

  const fetchAll = useCallback(async () => {
    const authResult = await authenticateSession({ blockPublic: true });
    if (authResult.status !== 'ok') {
      const errMsg = await handleFailedAuthSession(authResult, nav);
      if (errMsg) setAuthError(errMsg);
      setLoading(false);
      return;
    }
    setAuthError(null);
    setProfile(authResult.profile);

    const [projRes, tasksRes, membersRes, commentsRes, filesRes, usersRes, actsRes] = await Promise.all([
      supabase.from('projects').select('*').eq('id', id).single(),
      supabase.from('project_tasks').select('*').eq('project_id', id).order('created_at', { ascending: true }),
      supabase.from('project_members').select('*').eq('project_id', id),
      supabase.from('project_comments').select('*').eq('project_id', id).order('created_at', { ascending: true }),
      supabase.from('project_files').select('*').eq('project_id', id).order('created_at', { ascending: false }),
      supabase.from('users').select('id,name,email,avatar_url').neq('role', 'public'),
      supabase.from('project_activities').select('*').eq('project_id', id),
    ]);

    if (!projRes.data) { nav('/projetos'); return; }
    setProject(projRes.data);
    if (tasksRes.data) setTasks(tasksRes.data);
    if (membersRes.data) setMembers(membersRes.data);
    if (commentsRes.data) setComments(commentsRes.data);
    if (filesRes.data) setFiles(filesRes.data);
    if (usersRes.data) setAllUsers(usersRes.data);
    if (actsRes.data) setActivities(actsRes.data);
    const { data: rolesData } = await supabase.from('team_roles').select('*').order('name');
    if (rolesData) setTeamRoles(rolesData);
    // Reports
    const { data: repsData } = await supabase.from('project_ai_reports').select('*').eq('project_id', id).order('created_at', { ascending: false });
    if (repsData) setReports(repsData);
    setLoading(false);
  }, [id, nav]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Realtime: novos comentários + notificação ao ser atribuído a tarefa
  useEffect(() => {
    if (!id) return;
    const commentsChannel = supabase
      .channel(`project-comments-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'project_comments', filter: `project_id=eq.${id}` }, payload => {
        setComments(prev => {
          if (prev.some(c => c.id === (payload.new as any).id)) return prev;
          return [...prev, payload.new as any];
        });
      })
      .subscribe();

    const tasksChannel = supabase
      .channel(`project-tasks-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_tasks', filter: `project_id=eq.${id}` }, payload => {
        const task = payload.new as any;
        // Notifica se foi atribuído ao usuário logado
        if (payload.eventType === 'UPDATE' && task.assigned_to && profile?.id && task.assigned_to === profile.id) {
          addToast(`⚡ Você foi atribuído à tarefa: "${task.title}"`);
        }
        // Atualiza a lista de tarefas
        setTasks(prev => {
          if (payload.eventType === 'DELETE') return prev.filter(t => t.id !== (payload.old as any).id);
          if (payload.eventType === 'INSERT') return prev.some(t => t.id === task.id) ? prev : [...prev, task];
          return prev.map(t => t.id === task.id ? task : t);
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(commentsChannel);
      supabase.removeChannel(tasksChannel);
    };
  }, [id, profile?.id, addToast]);

  const canManage = profile?.role !== 'public';

  // ── Tasks ──────────────────────────────────────────────────
  const EMPTY_TASK_FORM = {
    title: '', description: '', priority: 'media', assigned_to: '', assigned_to_name: '',
    assigned_users: [] as any[],
    estimated_hours: '', due_date: '', task_type: 'tarefa', assigned_cargo: '',
    checklist: [] as { id: string; text: string; done: boolean }[],
  };

  const openCreateTask = () => {
    setEditTask(null);
    setTaskForm({ ...EMPTY_TASK_FORM });
    setNewChecklistItem('');
    setShowTaskModal(true);
  };

  const openEditTask = (task: any) => {
    setEditTask(task);
    setTaskForm({
      title: task.title, description: task.description ?? '',
      priority: task.priority ?? 'media',
      assigned_to: task.assigned_to ?? '',
      assigned_to_name: task.assigned_to_name ?? '',
      assigned_users: Array.isArray(task.assigned_users) ? task.assigned_users : [],
      estimated_hours: task.estimated_hours ?? '',
      due_date: task.due_date ?? '',
      task_type: task.task_type ?? 'tarefa',
      assigned_cargo: task.assigned_cargo ?? '',
      checklist: Array.isArray(task.checklist) ? task.checklist : [],
    });
    setNewChecklistItem('');
    setShowTaskModal(true);
  };

  const addChecklistItem = () => {
    const text = newChecklistItem.trim();
    if (!text) return;
    setTaskForm(prev => ({
      ...prev,
      checklist: [...prev.checklist, { id: crypto.randomUUID(), text, done: false }],
    }));
    setNewChecklistItem('');
  };

  const handleSaveTask = async () => {
    if (!taskForm.title) return;
    setSavingTask(true);
    try {
      const assignedUser = allUsers.find(u => u.id === taskForm.assigned_to);
      const payload = {
        title: taskForm.title,
        description: taskForm.description || null,
        priority: taskForm.priority,
        assigned_to: taskForm.assigned_to || null,
        assigned_to_name: (assignedUser?.name ?? taskForm.assigned_to_name) || null,
        assigned_users: taskForm.assigned_users || [],
        assigned_cargo: taskForm.assigned_cargo || null,
        estimated_hours: taskForm.estimated_hours ? parseFloat(String(taskForm.estimated_hours)) : null,
        due_date: taskForm.due_date || null,
        task_type: taskForm.task_type,
        checklist: taskForm.checklist,
      };
      if (editTask) {
        await supabase.from('project_tasks').update(payload).eq('id', editTask.id);
        addToast('Tarefa atualizada! ✏️');
      } else {
        await supabase.from('project_tasks').insert({ ...payload, project_id: id, status: 'pendente' });
        addToast('Tarefa criada! 📋');

        // Notificar por email o usuário atribuído (se tiver notif_email ativo)
        if (isEmailConfigured() && taskForm.assigned_to && taskForm.assigned_to !== profile?.id) {
          const { data: assignedUserData } = await supabase
            .from('users')
            .select('email, name, notif_email')
            .eq('id', taskForm.assigned_to)
            .single();
          if (assignedUserData?.notif_email && assignedUserData.email) {
            sendTaskAssignedEmail(
              assignedUserData.email,
              assignedUserData.name || 'Membro',
              taskForm.title,
              project?.title ?? 'Projeto',
              id!,
              taskForm.due_date || undefined,
            );
          }
        }
      }
      setShowTaskModal(false);
      fetchAll();
    } catch (e: any) {
      addToast('⚡ Curto-circuito! ' + e.message, 'error');
    } finally {
      setSavingTask(false);
    }
  };

  const moveTask = async (taskId: string, newStatus: string) => {
    await supabase.from('project_tasks').update({ status: newStatus }).eq('id', taskId);
    fetchAll();
  };

  const deleteTask = async () => {
    if (!confirmDelTask) return;
    await supabase.from('project_tasks').delete().eq('id', confirmDelTask);
    setConfirmDelTask(null);
    addToast('Tarefa removida.', 'warning');
    fetchAll();
  };

  // ── Members ────────────────────────────────────────────────
  const handleAddMember = async () => {
    if (!memberForm.user_id) return;
    setSavingMember(true);
    try {
      const u = allUsers.find(u => u.id === memberForm.user_id);
      await supabase.from('project_members').insert({
        project_id: id, user_id: memberForm.user_id, role: memberForm.role,
      });
      await logAudit('Adicionou membro ao projeto', `${u?.name} → ${project?.title}`, 'project', id);
      addToast(`${u?.name} adicionado ao projeto! ⚡`);
      setShowMemberModal(false);
      setMemberForm({ user_id: '', role: 'membro' });
      fetchAll();
    } catch (e: any) {
      addToast('🔥 Fusível queimado! ' + e.message, 'error');
    } finally {
      setSavingMember(false);
    }
  };

  const removeMember = async (memberId: string) => {
    await supabase.from('project_members').delete().eq('id', memberId);
    addToast('Membro removido.', 'warning');
    fetchAll();
  };

  // ── Comments ───────────────────────────────────────────────
  const handleComment = async () => {
    if (!commentText.trim()) return;
    setSavingComment(true);
    try {
      await supabase.from('project_comments').insert({
        project_id: id, user_id: profile.id, user_name: profile.name, content: commentText.trim(),
      });
      setCommentText('');
      fetchAll();
    } finally {
      setSavingComment(false);
    }
  };

  // ── Files ──────────────────────────────────────────────────
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${id}/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from('project-files').upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from('project-files').getPublicUrl(path);
      await supabase.from('project_files').insert({
        project_id: id, name: file.name, file_url: data.publicUrl,
        file_type: ext, uploaded_by: profile.id, uploaded_by_name: profile.name,
      });
      addToast('Arquivo enviado! 📎');
      fetchAll();
    } catch (err: any) {
      addToast('🔥 Fusível queimado! ' + err.message, 'error');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const deleteFile = async (fileId: string) => {
    await supabase.from('project_files').delete().eq('id', fileId);
    addToast('Arquivo removido.', 'warning');
    fetchAll();
  };

  const analyzeFileWithAI = async (file: any) => {
    const ext = file.file_type?.toLowerCase() ?? '';
    const readableExts = ['txt', 'md', 'csv', 'json', 'js', 'ts', 'py', 'html', 'css', 'xml'];
    let fileContent = '';

    if (readableExts.includes(ext)) {
      try {
        const response = await fetch(file.file_url);
        if (response.ok) {
          const text = await response.text();
          fileContent = text.slice(0, 6000); // limitar para não explodir o contexto
        }
      } catch {
        // arquivo não legível como texto
      }
    }

    const contextData = {
      fileName: file.name,
      fileType: file.file_type,
      projectName: project?.title,
      fileContent: fileContent || null,
      formId: 'file_analysis',
    };

    const systemHint = fileContent
      ? `O usuário quer analisar o arquivo "${file.name}" do projeto "${project?.title}". Conteúdo do arquivo:\n\n${fileContent}\n\nAjude a analisar, resumir ou extrair informações úteis desse documento.`
      : `O usuário quer analisar o arquivo "${file.name}" (tipo: ${file.file_type}) do projeto "${project?.title}". O arquivo não é legível como texto. Explique o que pode ser feito com este tipo de arquivo e peça mais contexto.`;

    openPanel('project', id, { ...contextData, systemHint, name: project?.title, status: project?.status, description: project?.description });
    addToast(`Abrindo IA para analisar "${file.name}"... 🧠`);
  };

  // ── Relatórios IA ───────────────────────────────────────────
  const generateReport = async () => {
    if (!profile || !project) return;
    setGeneratingRep(true);
    setCurrentReport(null);
    setShowBrutal(false);
    try {
      const ctx = buildProjectReportContext(project, tasks, members, allUsers, activities);
      const systemPrompt = buildConfiguredReportPrompt(repConfig, ctx);
      const { content, tokens_input, tokens_output } = await chatCompletionWithHistory([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: 'Gere o relatório agora com base nos dados fornecidos.' },
      ] as ChatMessage[], 2500);

      const toneLabel = REP_TONES.find(t => t.key === repConfig.tone)?.label ?? repConfig.tone;
      const depthLabel = REP_DEPTHS.find(d => d.key === repConfig.depth)?.label ?? repConfig.depth;
      const title = `Relatório (${toneLabel} · ${depthLabel}) — ${project.title}`;

      const { data } = await supabase.from('project_ai_reports').insert({
        project_id: id, report_type: 'relatorio',
        level: repConfig.depth,
        title, content, tokens_used: tokens_input + tokens_output,
        created_by: profile.id, created_by_name: profile.name,
      }).select().single();

      setCurrentReport({ ...data, content });
      await logAudit('Gerou relatório IA', title, 'project', id as string);
      await supabase.from('ai_usage').insert({
        user_id: profile.id, user_name: profile.name, action: 'report_relatorio',
        tokens_input, tokens_output, model: 'gpt-4o', context_type: 'project', context_id: id,
      });
      const { data: reps } = await supabase.from('project_ai_reports').select('*').eq('project_id', id).order('created_at', { ascending: false });
      if (reps) setReports(reps);
    } catch (e: any) {
      addToast('Erro ao gerar: ' + e.message, 'error');
    } finally { setGeneratingRep(false); }
  };

  const toggleBookmark = async (repId: string, current: boolean) => {
    setBookmarkLoading(repId);
    await supabase.from('project_ai_reports').update({ is_bookmarked: !current }).eq('id', repId);
    setReports(prev => prev.map(r => r.id === repId ? { ...r, is_bookmarked: !current } : r));
    if (currentReport?.id === repId) setCurrentReport((r: any) => ({ ...r, is_bookmarked: !current }));
    setBookmarkLoading(null);
  };

  // ── Chat do Projeto ─────────────────────────────────────────
  const initProjChat = useCallback(async () => {
    if (!profile || !project) return;
    const { data: existing } = await supabase.from('ai_sessions')
      .select('*').eq('user_id', profile.id).eq('context_type', 'project_chat')
      .eq('context_id', id).order('updated_at', { ascending: false }).limit(1).maybeSingle();
    if (existing) {
      setProjChatSessId(existing.id);
      const { data: msgs } = await supabase.from('ai_messages').select('*').eq('session_id', existing.id).order('created_at', { ascending: true });
      if (msgs) setProjChatMsgs(msgs);
    } else {
      setProjChatSessId(null); setProjChatMsgs([]);
    }
  }, [profile, project, id]);

  useEffect(() => {
    projChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [projChatMsgs, projChatSending]);

  const handleProjChat = async () => {
    if (!projChatInput.trim() || projChatSending || !profile) return;
    const text = projChatInput.trim();
    setProjChatInput('');
    setProjChatSending(true);

    let sessId = projChatSessId;
    if (!sessId) {
      const { data } = await supabase.from('ai_sessions').insert({
        user_id: profile.id, user_name: profile.name,
        title: `Chat — ${project.title}`, context_type: 'project_chat',
        context_id: id,
      }).select().single();
      if (data) {
        sessId = data.id;
        setProjChatSessId(sessId);
      } else {
        setProjChatSending(false);
        return;
      }
    }

    await supabase.from('ai_messages').insert({ session_id: sessId, role: 'user', content: text });
    const { data: allMsgs } = await supabase.from('ai_messages').select('*').eq('session_id', sessId).order('created_at', { ascending: true });
    const msgs = allMsgs ?? [];
    setProjChatMsgs(msgs);

    try {
      const { data: acts } = await supabase.from('project_activities').select('*').eq('project_id', id).order('activity_date', { ascending: false }).limit(15);
      const sysPrompt = buildProjectChatPrompt(project, tasks, members, files, acts ?? [], allUsers);
      const history: ChatMessage[] = [
        { role: 'system', content: sysPrompt },
        ...msgs.slice(-12).map((m: any) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      ];
      const { content, tokens_input, tokens_output } = await chatCompletionWithHistory(history, 1500);

      await supabase.from('ai_messages').insert({ session_id: sessId, role: 'assistant', content });
      await supabase.from('ai_usage').insert({
        user_id: profile.id, user_name: profile.name, action: 'project_chat',
        tokens_input, tokens_output, model: 'gpt-4o', context_type: 'project_chat', context_id: id,
      });
      await supabase.from('ai_sessions').update({ updated_at: new Date().toISOString() }).eq('id', sessId);

      const { data: updated } = await supabase.from('ai_messages').select('*').eq('session_id', sessId).order('created_at', { ascending: true });
      if (updated) setProjChatMsgs(updated);
    } catch (e: any) {
      await supabase.from('ai_messages').insert({ session_id: sessId, role: 'assistant', content: `⚠️ Erro: ${e.message}` });
      const { data: updated } = await supabase.from('ai_messages').select('*').eq('session_id', sessId).order('created_at', { ascending: true });
      if (updated) setProjChatMsgs(updated);
    } finally { setProjChatSending(false); }
  };

  const createTasksFromAI = async (aiTasks: any[]) => {
    let created = 0;
    for (const t of aiTasks) {
      try {
        await supabase.from('project_tasks').insert({
          project_id: id, title: t.title, description: t.description || null,
          priority: t.priority ?? 'media', status: 'pendente',
          estimated_hours: t.estimated_hours || null, due_date: t.due_date || null,
          assigned_users: Array.isArray(t.assigned_users) ? t.assigned_users.filter((u: any) => members.some((m: any) => m.user_id === u.id)) : [],
          task_type: 'tarefa', checklist: [],
        });
        created++;
      } catch { /* skip */ }
    }
    addToast(`✅ ${created} tarefa${created !== 1 ? 's' : ''} criada${created !== 1 ? 's' : ''} pela IA!`);
    fetchAll();
  };

  // ── Toggle checklist item inline (kanban) ──────────────────
  const toggleChecklistItem = async (taskId: string, itemId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    const checklist = (Array.isArray(task.checklist) ? task.checklist : []).map((c: any) =>
      c.id === itemId ? { ...c, done: !c.done } : c
    );
    await supabase.from('project_tasks').update({ checklist }).eq('id', taskId);
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, checklist } : t));
  };

  // ── Gerar sugestões ─────────────────────────────────────────
  const generateSuggestions = async () => {
    if (!profile || !project) return;
    setGeneratingSug(true);
    setCurrentReport(null);
    try {
      const ctx = buildProjectReportContext(project, tasks, members, allUsers, activities);
      const systemPrompt = buildSuggestionPrompt(sugCategory, sugLevel, ctx);
      const { content, tokens_input, tokens_output } = await chatCompletionWithHistory([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: 'Gere as sugestões agora com base nos dados.' },
      ] as ChatMessage[], 2000);
      const catLabel = SUG_CATEGORIES.find(c => c.key === sugCategory)?.label ?? sugCategory;
      const title = `Sugestões (${catLabel}) — ${project.title}`;

      // Detectar tarefas a criar no response
      if (sugCategory === 'tarefas') {
        const parsed = tryParseTaskCreation(content);
        if (parsed) setPendingCriticalTasks(parsed);
      } else {
        setPendingCriticalTasks(null);
      }

      const { data } = await supabase.from('project_ai_reports').insert({
        project_id: id, report_type: 'sugestao', level: sugLevel, title, content,
        tokens_used: tokens_input + tokens_output, created_by: profile.id, created_by_name: profile.name,
      }).select().single();
      setCurrentReport({ ...data, content });
      await logAudit('Gerou sugestões IA', title, 'project', id as string);
      await supabase.from('ai_usage').insert({
        user_id: profile.id, user_name: profile.name, action: `suggest_${sugCategory}`,
        tokens_input, tokens_output, model: 'gpt-4o', context_type: 'project', context_id: id,
      });
      const { data: reps } = await supabase.from('project_ai_reports').select('*').eq('project_id', id).order('created_at', { ascending: false });
      if (reps) setReports(reps);
    } catch (e: any) {
      addToast('Erro ao gerar sugestões: ' + e.message, 'error');
    } finally { setGeneratingSug(false); }
  };

  // ── Editar projeto ──────────────────────────────────────────
  const openEditProject = () => {
    if (!project) return;
    setEditProjectForm({ ...project });
    setShowEditProject(true);
  };

  const handleSaveProject = async () => {
    if (!editProjectForm?.title) return;
    setSavingProject(true);
    try {
      const reviewerUser = allUsers.find(u => u.id === editProjectForm.reviewer_id);
      await supabase.from('projects').update({
        title: editProjectForm.title,
        description: editProjectForm.description,
        status: editProjectForm.status,
        priority: editProjectForm.priority,
        start_date: editProjectForm.start_date || null,
        end_date: editProjectForm.end_date || null,
        estimated_hours: editProjectForm.estimated_hours || null,
        reviewer_id: editProjectForm.reviewer_id || null,
        reviewer_name: reviewerUser?.name || editProjectForm.reviewer_name || null,
        cover_color: editProjectForm.cover_color,
      }).eq('id', id);
      await logAudit('Editou projeto', editProjectForm.title, 'project', id as string);
      addToast('Projeto atualizado! ✅');
      setShowEditProject(false);
      fetchAll();
    } catch (e: any) {
      addToast('Erro ao salvar: ' + e.message, 'error');
    } finally { setSavingProject(false); }
  };

  // ── Status inline ──────────────────────────────────────────
  const updateStatus = async (newStatus: string) => {
    await supabase.from('projects').update({ status: newStatus }).eq('id', id);
    setProject((p: any) => ({ ...p, status: newStatus }));
    setEditingStatus(false);
    addToast('Status atualizado! ⚡');
  };

  if (loading) return (
    <div className="h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green gap-4">
      <div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full" />
      <p className="font-semibold tracking-widest text-sm uppercase">Carregando o projeto...</p>
    </div>
  );

  if (authError) return (
    <AuthErrorScreen
      message={authError}
      onRetry={() => {
        setLoading(true);
        setAuthError(null);
        fetchAll();
      }}
      onBackToLogin={async () => {
        await signOutClean();
        nav('/login?reason=network_error');
      }}
    />
  );

  const completedTasks = tasks.filter(t => t.status === 'concluida').length;
  const pct = tasks.length > 0 ? Math.round(completedTasks / tasks.length * 100) : 0;
  const memberUserIds = new Set(members.map(m => m.user_id));
  const availableUsers = allUsers.filter(u => !memberUserIds.has(u.id));
  const isCreator = profile?.id === project?.created_by || ['developer','professora'].includes(profile?.role ?? '');
  
  // Calculate computed aggregations
  const totalComputedHours = activities.reduce((acc, a) => acc + (a.hours_spent || 0), 0);
  const totalEstimatedHours = tasks.reduce((acc, t) => acc + (t.estimated_hours || 0), 0) + (project?.estimated_hours || 0);
  const getComputedHoursByMember = (userId: string) => {
    return activities.reduce((acc, a) => {
      if (Array.isArray(a.participant_users) && a.participant_users.length > 0) {
        if (a.participant_users.some((p: any) => p.id === userId)) return acc + (a.hours_spent || 0);
      } else if (a.user_id === userId) {
        return acc + (a.hours_spent || 0);
      }
      return acc;
    }, 0);
  };

  // Tempo restante
  const daysRemaining = (() => {
    if (!project?.end_date) return null;
    const diff = Math.ceil((new Date(project.end_date + 'T23:59:59').getTime() - Date.now()) / 86400000);
    return diff;
  })();

  const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'kanban',      label: 'Tarefas',     icon: <CheckSquare className="w-4 h-4" /> },
    { key: 'membros',     label: 'Membros',      icon: <Users className="w-4 h-4" /> },
    { key: 'diario',      label: 'Diário',       icon: <BookOpen className="w-4 h-4" /> },
    { key: 'arquivos',    label: 'Arquivos',     icon: <Paperclip className="w-4 h-4" /> },
    { key: 'comentarios', label: 'Comentários',  icon: <MessageSquare className="w-4 h-4" /> },
    { key: 'gpt',         label: 'Assistente IA',icon: <Sparkles className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-ohmega-dark text-white flex overflow-hidden">
      <Sidebar isOpen={sidebar} onToggle={() => setSidebar(p => !p)} active="pecas" profile={profile} />

      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-6xl mx-auto p-4 md:p-8">

          {/* Breadcrumb */}
          <div className="flex items-center gap-3 mb-4 md:mb-6">
            <button onClick={() => setSidebar(p => !p)} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition">
              <Menu className="w-5 h-5" />
            </button>
            <button onClick={() => nav('/projetos')} className="flex items-center gap-2 text-gray-400 hover:text-ohmega-green transition text-sm active:scale-95">
              <ArrowLeft className="w-4 h-4" />Voltar para Projetos
            </button>
          </div>

          {/* Header do projeto */}
          <div className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden shadow-xl mb-6 animate-fade-in-up">
            <div className="h-2" style={{ backgroundColor: project?.cover_color ?? '#00FFA3' }} />
            <div className="p-6">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-extrabold text-white tracking-tight leading-tight">{project?.title}</h1>
                  {project?.description && <p className="text-gray-400 mt-2 text-sm leading-relaxed max-w-2xl">{project.description}</p>}
                  <div className="flex gap-3 mt-3 flex-wrap text-xs text-gray-500">
                    <span className="text-gray-600 font-medium">por {allUsers.find(u => u.id === project?.created_by)?.name ?? project?.created_by_name ?? 'Administrador'}</span>
                    {project?.start_date && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(project.start_date + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })}</span>}
                    {project?.end_date && <span className="flex items-center gap-1">até {new Date(project.end_date + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })}</span>}
                    {totalEstimatedHours > 0 && <span className="text-purple-400 font-semibold">{totalEstimatedHours}h estimadas</span>}
                    {totalComputedHours > 0 && <span className="text-ohmega-green font-semibold">{totalComputedHours}h registradas totais</span>}
                    {project?.reviewer_name && (
                      <span className="flex items-center gap-1 text-purple-400">
                        <UserCheck className="w-3 h-3" />{project.reviewer_name}
                      </span>
                    )}
                  </div>
                  {/* Tempo restante */}
                  {daysRemaining !== null && project?.status !== 'concluido' && (
                    <div className={`mt-2 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg ${daysRemaining < 0 ? 'bg-red-500/10 text-red-400 border border-red-500/20' : daysRemaining <= 7 ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' : 'bg-gray-800 text-gray-400 border border-gray-700'}`}>
                      <Calendar className="w-3 h-3" />
                      {daysRemaining < 0 ? `Atrasado ${Math.abs(daysRemaining)}d` : daysRemaining === 0 ? 'Vence hoje!' : `${daysRemaining}d restantes`}
                    </div>
                  )}
                </div>

                {/* Botões header */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {isCreator && (
                    <button onClick={openEditProject}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-700 text-xs font-semibold text-gray-400 hover:text-white hover:border-gray-500 transition active:scale-95">
                      <Settings className="w-3.5 h-3.5" />Editar
                    </button>
                  )}
                {/* Status */}
                <div className="relative">
                  <button
                    onClick={() => setEditingStatus(p => !p)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-700 text-sm font-bold hover:border-gray-500 transition active:scale-95 capitalize"
                  >
                    <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: project?.status === 'ativo' ? '#00FFA3' : project?.status === 'andamento' ? '#00FFA3' : project?.status === 'pausado' ? '#FBBF24' : project?.status === 'concluido' ? '#60A5FA' : '#F87171' }} />
                    {project?.status ?? 'ativo'} <ChevronDown className="w-3 h-3" />
                  </button>
                  {editingStatus && (
                    <div className="absolute top-full right-0 mt-1 bg-[#1e1e1e] border border-gray-700 rounded-xl shadow-2xl z-20 overflow-hidden min-w-[150px]">
                      {PROJ_STATUSES.map(s => (
                        <button key={s} onClick={() => updateStatus(s)}
                          className={`flex items-center gap-2 w-full text-left px-4 py-2.5 text-sm hover:bg-[#121212] transition capitalize ${project?.status === s ? 'text-ohmega-green font-bold' : 'text-gray-300'}`}>
                          {s}
                          {project?.status === s && <span className="ml-auto text-ohmega-green">✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                </div>{/* /flex gap-2 botões header */}
              </div>

              {/* Progresso + métricas */}
              <div className="mt-5 pt-5 border-t border-gray-800 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>{completedTasks}/{tasks.length} tarefas</span>
                    <span className="font-bold" style={{ color: project?.cover_color ?? '#00FFA3' }}>{pct}%</span>
                  </div>
                  <div className="w-full bg-gray-800 rounded-full h-2">
                    <div className="h-2 rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: project?.cover_color ?? '#00FFA3' }} />
                  </div>
                </div>
                {totalEstimatedHours > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-xs text-gray-500">
                      <span><Clock className="w-3 h-3 inline mr-1" />{totalComputedHours}h / {totalEstimatedHours}h</span>
                      <span className="font-bold text-purple-400">{Math.min(100, Math.round((totalComputedHours / totalEstimatedHours) * 100))}%</span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-2">
                      <div className="h-2 rounded-full transition-all duration-700 bg-purple-500" style={{ width: `${Math.min(100, Math.round((totalComputedHours / totalEstimatedHours) * 100))}%` }} />
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>{tasks.filter(t => t.status === 'em_andamento').length} em andamento</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Users className="w-3.5 h-3.5" />
                  <span>{members.length} membro{members.length !== 1 ? 's' : ''}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mb-6 bg-[#161616] border border-gray-800 rounded-2xl p-1 overflow-x-auto animate-fade-in-up">
            {TABS.map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap flex-shrink-0 ${tab === t.key ? 'bg-ohmega-green/15 text-ohmega-green border border-ohmega-green/30' : 'text-gray-400 hover:text-white'}`}
              >
                {t.icon}{t.label}
              </button>
            ))}
          </div>

          {/* ── TAB: KANBAN ─────────────────────────────── */}
          {tab === 'kanban' && (
            <div className="animate-fade-in-up">
              <div className="flex justify-between items-center mb-5">
                <div>
                  <h2 className="font-bold text-lg">Quadro de Tarefas</h2>
                  <p className="text-xs text-gray-500 mt-0.5">{tasks.length} tarefa{tasks.length !== 1 ? 's' : ''} · {tasks.filter(t => t.status === 'concluida').length} concluída{tasks.filter(t => t.status === 'concluida').length !== 1 ? 's' : ''}</p>
                </div>
                {canManage && (
                  <button onClick={openCreateTask} className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-4 py-2 rounded-xl font-bold hover:bg-emerald-400 transition-all active:scale-95 text-sm hover:shadow-[0_0_14px_rgba(0,255,163,0.3)]">
                    <Plus className="w-4 h-4" />Nova Tarefa
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {TASK_STATUSES.filter(col => col.key !== 'revisao' || !!project?.reviewer_id).map(col => {
                  const colTasks = tasks.filter(t => t.status === col.key);
                  return (
                    <div key={col.key} className="flex flex-col bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden min-h-[240px]">
                      {/* Cabeçalho da coluna */}
                      <div className="h-1 w-full" style={{ backgroundColor: col.color }} />
                      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-800/60">
                        <span className={`text-base leading-none ${col.text}`}>{col.icon}</span>
                        <span className={`text-xs font-bold uppercase tracking-wider ${col.text}`}>{col.label}</span>
                        <span
                          className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: col.color + '20', color: col.color }}
                        >{colTasks.length}</span>
                      </div>
                      {/* Cards */}
                      <div className="flex-1 p-3 space-y-2.5 overflow-y-auto max-h-[65vh]">
                        {colTasks.map(task => {
                          const prio = PRIORITIES.find(p => p.key === task.priority);
                          const isOverdue = task.due_date && new Date(task.due_date) < new Date() && col.key !== 'concluida';
                          const checklist = Array.isArray(task.checklist) ? task.checklist : [];
                          const checkDone = checklist.filter((c: any) => c.done).length;
                          const TASK_TYPE_ICONS: Record<string, string> = {
                            tarefa: '📋', bug: '🐛', melhoria: '✨', docs: '📄', reuniao: '🗣️', teste: '🧪',
                          };
                          const assignedUser = allUsers.find(u => u.id === task.assigned_to);
                          return (
                            <div key={task.id}
                              className="bg-[#0e0e0e] border border-gray-800 rounded-xl p-3.5 group hover:border-gray-600 transition-all cursor-default"
                              style={{ borderLeftColor: col.color + '60', borderLeftWidth: '3px' }}>
                              {/* Tipo badge + Título + ações */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  {task.task_type && task.task_type !== 'tarefa' && (
                                    <span className="text-[9px] font-bold text-gray-500 mb-1 block uppercase tracking-wide">
                                      {TASK_TYPE_ICONS[task.task_type] ?? '📋'} {task.task_type}
                                    </span>
                                  )}
                                  <p className="font-semibold text-sm text-white leading-snug">{task.title}</p>
                                </div>
                                {canManage && (
                                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-0.5">
                                    <button onClick={() => moveTask(task.id, 'concluida')}
                                      title="Marcar como concluída"
                                      className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-600 hover:text-ohmega-green hover:bg-ohmega-green/10 transition active:scale-90">
                                      <SquareCheck className="w-3.5 h-3.5" />
                                    </button>
                                    <button onClick={() => openEditTask(task)}
                                      className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-600 hover:text-blue-400 hover:bg-blue-400/10 transition active:scale-90">
                                      <Edit2 className="w-3 h-3" />
                                    </button>
                                    <button onClick={() => setConfirmDelTask(task.id)}
                                      className="w-6 h-6 flex items-center justify-center rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition active:scale-90">
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>
                              {/* Descrição */}
                              {task.description && (
                                <p className="text-[11px] text-gray-600 mt-1.5 leading-relaxed line-clamp-2">{task.description}</p>
                              )}
                              {/* Checklist inline clicável */}
                              {checklist.length > 0 && (
                                <div className="mt-2.5 space-y-1.5">
                                  {checklist.map((item: any) => (
                                    <button key={item.id} onClick={() => canManage && toggleChecklistItem(task.id, item.id)}
                                      className={`flex items-center gap-2 w-full text-left group/cl ${canManage ? 'cursor-pointer' : 'cursor-default'}`}>
                                      <div className={`w-3.5 h-3.5 rounded flex-shrink-0 border flex items-center justify-center transition-all ${item.done ? 'bg-ohmega-green border-ohmega-green' : 'border-gray-600 group-hover/cl:border-gray-400'}`}>
                                        {item.done && <span className="text-[8px] text-ohmega-dark font-black">✓</span>}
                                      </div>
                                      <span className={`text-[11px] leading-snug transition-colors ${item.done ? 'line-through text-gray-600' : 'text-gray-400 group-hover/cl:text-gray-300'}`}>{item.text}</span>
                                    </button>
                                  ))}
                                  <div className="flex items-center gap-1.5 mt-1.5">
                                    <div className="flex-1 h-0.5 bg-gray-800 rounded-full">
                                      <div className="h-0.5 rounded-full bg-ohmega-green transition-all"
                                        style={{ width: `${(checkDone / checklist.length) * 100}%` }} />
                                    </div>
                                    <span className="text-[9px] text-gray-600 flex-shrink-0">{checkDone}/{checklist.length}</span>
                                  </div>
                                </div>
                              )}
                                {/* Meta info */}
                                <div className="flex flex-wrap gap-x-3 gap-y-2 mt-2.5 items-center">
                                  {task.assigned_cargo && (
                                    <span className="flex items-center gap-1 text-[10px] text-purple-400 font-semibold">
                                      <Users className="w-3 h-3 flex-shrink-0" />{task.assigned_cargo}
                                    </span>
                                  )}
                                  {/* Renderização de Múltiplos Usuários */}
                                  {(Array.isArray(task.assigned_users) && task.assigned_users.length > 0) ? (
                                    <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                                      <div className="flex -space-x-1.5">
                                        {task.assigned_users.map((u: any, idx: number) => {
                                          const fullUser = allUsers.find(x => x.id === u.id);
                                          return (
                                            <span key={u.id + idx} title={u.name} className="w-5 h-5 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-[9px] font-bold text-ohmega-dark flex-shrink-0 overflow-hidden border border-[#0e0e0e]">
                                              {fullUser?.avatar_url
                                                ? <img src={fullUser.avatar_url} alt={u.name} loading="lazy" className="w-full h-full object-cover rounded-full" />
                                                : u.name.charAt(0).toUpperCase()}
                                            </span>
                                          );
                                        })}
                                      </div>
                                      <span className="truncate max-w-[120px]">{task.assigned_users.map((u: any) => u.name.split(' ')[0]).join(', ')}</span>
                                    </div>
                                  ) : task.assigned_to_name && (
                                    <span className="flex items-center gap-1 text-[10px] text-gray-500">
                                      <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-[8px] font-bold text-ohmega-dark flex-shrink-0 overflow-hidden">
                                        {assignedUser?.avatar_url
                                          ? <img src={assignedUser.avatar_url} alt={task.assigned_to_name} loading="lazy" className="w-full h-full object-cover rounded-full" />
                                          : task.assigned_to_name.charAt(0).toUpperCase()}
                                      </span>
                                      {task.assigned_to_name}
                                    </span>
                                  )}
                                {task.due_date && (
                                  <span className={`text-[10px] font-semibold ${isOverdue ? 'text-red-400' : 'text-gray-500'}`}>
                                    {isOverdue ? '⚠ ' : ''}
                                    {new Date(task.due_date + 'T00:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                                  </span>
                                )}
                                {prio && <span className={`text-[10px] font-bold ${prio.c}`}>{prio.label}</span>}
                              </div>
                              {/* Mover entre colunas */}
                              {canManage && (
                                <div className="flex gap-1 mt-3 flex-wrap border-t border-gray-800/60 pt-2.5">
                                  {TASK_STATUSES.filter(s => s.key !== col.key && (s.key !== 'revisao' || !!project?.reviewer_id)).map(s => (
                                    <button key={s.key} onClick={() => moveTask(task.id, s.key)}
                                      className="text-[9px] font-bold px-2 py-1 rounded-lg border transition-all hover:scale-105 active:scale-95"
                                      style={{ borderColor: s.color + '50', color: s.color, background: s.color + '12' }}>
                                      {s.icon} {s.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {colTasks.length === 0 && (
                          <div className="flex flex-col items-center justify-center py-8 gap-2">
                            <div className="w-8 h-8 rounded-full border border-gray-800 flex items-center justify-center">
                              <span className={`text-sm ${col.text} opacity-30`}>{col.icon}</span>
                            </div>
                            <p className="text-gray-700 text-[11px] text-center">Sem tarefas aqui</p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── TAB: MEMBROS ────────────────────────────── */}
          {tab === 'membros' && (
            <div className="animate-fade-in-up space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="font-bold text-lg">Membros do Projeto ({members.length})</h2>
                {canManage && (
                  <button onClick={() => setShowMemberModal(true)} className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-4 py-2 rounded-xl font-bold hover:bg-emerald-400 transition-all active:scale-95 text-sm">
                    <Plus className="w-4 h-4" />Adicionar
                  </button>
                )}
              </div>
              {members.length === 0 && <p className="text-gray-500 text-center py-12">Nenhum membro adicionado ainda.</p>}
              {members.map(m => {
                const u = allUsers.find(u => u.id === m.user_id);
                return (
                  <div key={m.id} className="bg-[#161616] border border-gray-800 rounded-2xl p-4 flex items-center gap-4 hover:border-gray-700 transition">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center font-bold text-ohmega-dark overflow-hidden flex-shrink-0">
                      {u?.avatar_url ? <img src={u.avatar_url} alt={u?.name ?? 'Avatar'} loading="lazy" className="w-full h-full object-cover" /> : u?.name?.charAt(0).toUpperCase() ?? '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-white mb-0.5">{u?.name ?? 'Membro'}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500 capitalize px-2 py-0.5 border border-gray-700 bg-gray-800/50 rounded-lg">{m.role}</span>
                        <span className="text-[11px] font-semibold text-gray-400">{getComputedHoursByMember(m.user_id)}h registradas</span>
                      </div>
                    </div>
                    {canManage && (
                      <button onClick={() => removeMember(m.id)} className="text-gray-500 hover:text-red-400 transition active:scale-90 p-1"><Trash2 className="w-4 h-4" /></button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── TAB: ARQUIVOS ────────────────────────────── */}
          {tab === 'arquivos' && (
            <div className="animate-fade-in-up space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="font-bold text-lg">Arquivos ({files.length})</h2>
                {canManage && (
                  <label className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-4 py-2 rounded-xl font-bold hover:bg-emerald-400 transition-all active:scale-95 text-sm cursor-pointer">
                    {uploadingFile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    {uploadingFile ? 'Enviando...' : 'Enviar Arquivo'}
                    <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploadingFile} />
                  </label>
                )}
              </div>
              {files.length === 0 && <p className="text-gray-500 text-center py-12">Nenhum arquivo enviado ainda.</p>}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {files.map(f => {
                  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(f.name);
                  return (
                    <div key={f.id} className="bg-[#161616] border border-gray-800 rounded-xl overflow-hidden hover:border-gray-700 transition group flex flex-col">
                      {isImage ? (
                        <a href={f.file_url} target="_blank" rel="noopener noreferrer" className="w-full h-32 block overflow-hidden bg-[#121212]">
                          <img src={f.file_url} alt={f.name} className="w-full h-full object-cover transition-transform group-hover:scale-105" loading="lazy" />
                        </a>
                      ) : (
                        <div className="w-full h-32 bg-[#121212] flex items-center justify-center">
                          <FileText className="w-12 h-12 text-gray-700 group-hover:text-ohmega-green transition" />
                        </div>
                      )}
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="flex items-start gap-2">
                          <div className="mt-0.5">
                            {isImage ? <ImageIcon className="w-4 h-4 text-emerald-500" /> : <FileText className="w-4 h-4 text-blue-500" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <a href={f.file_url} target="_blank" rel="noopener noreferrer" className="font-bold text-sm text-white hover:text-ohmega-green transition truncate block" title={f.name}>{f.name}</a>
                            <p className="text-[10px] text-gray-500 mt-1">{f.uploaded_by_name} · {new Date(f.created_at).toLocaleDateString('pt-BR')}</p>
                            {!isImage && (
                              <button
                                onClick={() => analyzeFileWithAI(f)}
                                className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-ohmega-green hover:text-emerald-300 transition bg-ohmega-green/5 border border-ohmega-green/20 px-2.5 py-1.5 rounded-lg hover:bg-ohmega-green/10 active:scale-95 w-max"
                              >
                                <Brain className="w-3 h-3" />Analisar com IA
                              </button>
                            )}
                          </div>
                          {canManage && (
                            <button onClick={() => deleteFile(f.id)} className="text-gray-600 hover:text-red-400 transition opacity-0 group-hover:opacity-100 active:scale-90 flex-shrink-0 p-1 bg-black/40 rounded-lg ml-2">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── TAB: DIÁRIO ─────────────────────────────── */}
          {tab === 'diario' && (
            <ActivityTimeline
              projectId={id!}
              userId={profile.id}
              userName={profile.name}
              canManage={canManage}
              allUsers={allUsers}
              members={members}
              addToast={addToast}
            />
          )}

          {/* ── TAB: COMENTÁRIOS ────────────────────────── */}
          {tab === 'comentarios' && (
            <div className="animate-fade-in-up space-y-4">
              <h2 className="font-bold text-lg">Comentários ({comments.length})</h2>
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {comments.length === 0 && <p className="text-gray-500 text-center py-8">Nenhum comentário ainda. Seja o primeiro! 💬</p>}
                {comments.map(c => {
                  const cu = allUsers.find(u => u.id === c.user_id);
                  return (
                    <div key={c.id} className="bg-[#161616] border border-gray-800 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-xs font-bold text-ohmega-dark flex-shrink-0 overflow-hidden">
                          {cu?.avatar_url ? <img src={cu.avatar_url} alt={c.user_name ?? 'Avatar'} loading="lazy" className="w-full h-full object-cover" /> : c.user_name?.charAt(0).toUpperCase() ?? '?'}
                        </div>
                        <span className="font-bold text-sm text-white">{c.user_name}</span>
                        <span className="text-[10px] text-gray-500 ml-auto">{new Date(c.created_at).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">{c.content}</p>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-3 mt-4">
                <textarea
                  value={commentText} onChange={e => setCommentText(e.target.value)}
                  placeholder="Escreva um comentário..."
                  rows={2}
                  className="flex-1 bg-[#161616] border border-gray-700 rounded-xl px-4 py-3 text-sm focus:border-ohmega-green outline-none transition resize-none"
                />
                <button onClick={handleComment} disabled={savingComment || !commentText.trim()}
                  className="px-4 py-2 bg-ohmega-green text-ohmega-dark rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-95 self-end">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ── TAB: GPT ────────────────────────────────── */}
          {tab === 'gpt' && (() => {
            const hasDesc    = !!(project?.description?.trim());
            const hasMembers = members.length >= 1;
            const hasTasks   = tasks.length >= 2;
            const ready      = hasDesc && hasMembers && hasTasks;
            return (
              <div className="animate-fade-in-up space-y-4">
                <h2 className="font-bold text-lg flex items-center gap-2">
                  <Bot className="w-5 h-5 text-ohmega-green" />Assistente IA
                </h2>

                {/* Requisitos */}
                {!ready && (
                  <div className="bg-yellow-500/5 border border-yellow-500/30 rounded-2xl p-4 flex gap-3 items-start">
                    <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-yellow-300 text-sm mb-1.5">Complete antes de usar o Assistente IA:</p>
                      <ul className="space-y-1 text-xs">
                        <li className={hasDesc ? 'text-ohmega-green' : 'text-gray-500'}>{hasDesc ? '✅' : '❌'} Adicione uma descrição ao projeto</li>
                        <li className={hasTasks ? 'text-ohmega-green' : 'text-gray-500'}>{hasTasks ? '✅' : '❌'} Pelo menos 2 tarefas ({tasks.length}/2)</li>
                        <li className={hasMembers ? 'text-ohmega-green' : 'text-gray-500'}>{hasMembers ? '✅' : '❌'} Pelo menos 1 membro na equipe</li>
                      </ul>
                    </div>
                  </div>
                )}

                {/* Sub-tabs */}
                <div className="flex gap-1 p-1 bg-[#161616] border border-gray-800 rounded-xl overflow-x-auto">
                  {([
                    { key: 'relatorio', label: '📊 Relatório'  },
                    { key: 'sugestoes', label: '💡 Sugestões'  },
                    { key: 'historico', label: '📁 Histórico'  },
                    { key: 'chat',      label: '💬 Chat'       },
                  ] as const).map(s => (
                    <button key={s.key} onClick={() => {
                      setAiSub(s.key);
                      if (s.key === 'chat' && !projChatSessId && ready) initProjChat();
                    }}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap flex-shrink-0 ${aiSub === s.key ? 'bg-ohmega-green/20 text-ohmega-green border border-ohmega-green/30' : 'text-gray-400 hover:text-white'}`}>
                      {s.label}
                    </button>
                  ))}
                </div>

                {/* ─── RELATÓRIO ─── */}
                {aiSub === 'relatorio' && (
                  <div className="space-y-5">
                    {/* Profundidade */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Profundidade</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {REP_DEPTHS.map(d => (
                          <button key={d.key} onClick={() => setRepConfig(c => ({ ...c, depth: d.key }))}
                            title={d.longDesc}
                            className={`p-3 rounded-xl border text-left transition-all group relative ${repConfig.depth === d.key ? 'border-blue-500 bg-blue-500/10 text-blue-300' : 'border-gray-800 text-gray-400 hover:border-gray-600 hover:text-gray-300'}`}>
                            <p className="text-base mb-1">{d.emoji}</p>
                            <p className="text-xs font-bold">{d.label}</p>
                            <p className="text-[10px] text-gray-500 mt-0.5 leading-tight">{d.desc}</p>
                            {/* Tooltip */}
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-30 pointer-events-none">
                              <div className="bg-[#0a0a0a] border border-gray-700 rounded-xl px-3 py-2 text-[11px] text-gray-300 w-48 text-center shadow-xl">
                                {d.longDesc}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Tom */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Tom / Perspectiva</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {REP_TONES.map(t => (
                          <button key={t.key} onClick={() => setRepConfig(c => ({ ...c, tone: t.key }))}
                            title={t.longDesc}
                            className={`p-3 rounded-xl border text-left transition-all group relative ${repConfig.tone === t.key ? 'border-ohmega-green bg-ohmega-green/10 text-ohmega-green' : 'border-gray-800 text-gray-400 hover:border-gray-600 hover:text-gray-300'}`}>
                            <p className="text-base mb-1">{t.emoji}</p>
                            <p className="text-xs font-bold">{t.label}</p>
                            <p className="text-[10px] text-gray-500 mt-0.5 leading-tight">{t.desc}</p>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-30 pointer-events-none">
                              <div className="bg-[#0a0a0a] border border-gray-700 rounded-xl px-3 py-2 text-[11px] text-gray-300 w-52 text-center shadow-xl">
                                {t.longDesc}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Incluir */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Incluir no relatório</p>
                      <div className="flex gap-2 flex-wrap">
                        {([
                          { key: 'tarefas',    label: '📋 Tarefas',    tip: 'Analisa o status de cada tarefa no kanban.' },
                          { key: 'membros',    label: '👥 Membros',    tip: 'Avalia a equipe e distribuição de trabalho.' },
                          { key: 'prazos',     label: '📅 Prazos',     tip: 'Analisa datas, atrasos e cronograma.' },
                          { key: 'riscos',     label: '⚠️ Riscos',    tip: 'Identifica e analisa pontos de risco.' },
                          { key: 'comentarios',label: '💬 Comentários',tip: 'Considera os comentários da equipe.' },
                        ] as const).map(inc => (
                          <button key={inc.key}
                            onClick={() => setRepConfig(c => ({ ...c, includes: { ...c.includes, [inc.key]: !c.includes[inc.key as keyof typeof c.includes] } }))}
                            title={inc.tip}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all group relative ${repConfig.includes[inc.key as keyof typeof repConfig.includes] ? 'border-ohmega-green/60 bg-ohmega-green/10 text-ohmega-green' : 'border-gray-800 text-gray-500 hover:border-gray-600'}`}>
                            {repConfig.includes[inc.key as keyof typeof repConfig.includes] ? <SquareCheck className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                            {inc.label}
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block z-30 pointer-events-none">
                              <div className="bg-[#0a0a0a] border border-gray-700 rounded-xl px-3 py-1.5 text-[10px] text-gray-300 w-44 text-center shadow-xl">
                                {inc.tip}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Observações */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Observações / Contexto adicional <span className="text-gray-600 normal-case font-normal">(opcional)</span></p>
                      <textarea value={repConfig.notes} onChange={e => setRepConfig(c => ({ ...c, notes: e.target.value }))}
                        placeholder="Ex: Preciso de foco nos prazos atrasados, relatório para apresentar ao orientador..."
                        rows={2}
                        className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-sm text-white focus:border-ohmega-green outline-none transition resize-none" />
                    </div>

                    <button onClick={() => { if (!ready) { addToast('Complete os requisitos primeiro.', 'error'); return; } generateReport(); }}
                      disabled={generatingRep || !ready}
                      className="flex items-center gap-2 px-6 py-3 bg-ohmega-green text-ohmega-dark rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-95">
                      {generatingRep ? <><Loader2 className="w-4 h-4 animate-spin" />Gerando...</> : <><Sparkles className="w-4 h-4" />Gerar Relatório</>}
                    </button>

                    {generatingRep && (
                      <div className="flex items-center gap-3 p-4 bg-ohmega-green/5 border border-ohmega-green/20 rounded-xl text-ohmega-green">
                        <Loader2 className="w-5 h-5 animate-spin flex-shrink-0" />
                        <span className="text-sm font-semibold">IA analisando o projeto... ⚡</span>
                      </div>
                    )}
                    {currentReport && !generatingRep && aiSub === 'relatorio' && <ReportResultCard rep={currentReport} onBookmark={toggleBookmark} bookmarkLoading={bookmarkLoading} />}
                  </div>
                )}

                {/* ─── SUGESTÕES ─── */}
                {aiSub === 'sugestoes' && (
                  <div className="space-y-5">
                    {/* Categorias */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Categoria de Sugestão</p>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                        {SUG_CATEGORIES.map(cat => (
                          <button key={cat.key} onClick={() => setSugCategory(cat.key)}
                            title={cat.longDesc}
                            className={`p-3 rounded-xl border text-left transition-all group relative ${sugCategory === cat.key ? 'border-purple-500 bg-purple-500/10 text-purple-300' : 'border-gray-800 text-gray-400 hover:border-gray-600 hover:text-gray-300'}`}>
                            <p className="text-xl mb-1">{cat.emoji}</p>
                            <p className="text-xs font-bold leading-tight">{cat.label}</p>
                            <p className="text-[10px] text-gray-500 mt-0.5 leading-tight">{cat.desc}</p>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-30 pointer-events-none">
                              <div className="bg-[#0a0a0a] border border-gray-700 rounded-xl px-3 py-2 text-[11px] text-gray-300 w-52 text-center shadow-xl">
                                {cat.longDesc}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Nível */}
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Nível / Intensidade</p>
                      <div className="flex gap-2 flex-wrap">
                        {REPORT_LEVELS.map(rl => (
                          <button key={rl.key} onClick={() => setSugLevel(rl.key)}
                            title={rl.desc}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold transition-all group relative ${sugLevel === rl.key ? 'bg-white/5' : 'border-gray-800 text-gray-500 hover:border-gray-600'}`}
                            style={sugLevel === rl.key ? { borderColor: rl.color, color: rl.color } : {}}>
                            {rl.emoji} {rl.label}
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-30 pointer-events-none">
                              <div className="bg-[#0a0a0a] border border-gray-700 rounded-xl px-3 py-1.5 text-[10px] text-gray-300 w-40 text-center shadow-xl">{rl.desc}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <button onClick={() => {
                      if (!ready) { addToast('Complete os requisitos primeiro.', 'error'); return; }
                      if (sugLevel === 'brutal') { setShowBrutal(true); return; }
                      generateSuggestions();
                    }}
                      disabled={generatingSug || !ready}
                      className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-500 transition-all disabled:opacity-50 active:scale-95">
                      {generatingSug ? <><Loader2 className="w-4 h-4 animate-spin" />Gerando...</> : <><Lightbulb className="w-4 h-4" />Gerar Sugestões</>}
                    </button>

                    {generatingSug && (
                      <div className="flex items-center gap-3 p-4 bg-purple-500/5 border border-purple-500/20 rounded-xl text-purple-300">
                        <Loader2 className="w-5 h-5 animate-spin flex-shrink-0" />
                        <span className="text-sm font-semibold">IA elaborando sugestões...</span>
                      </div>
                    )}
                    {currentReport && !generatingSug && aiSub === 'sugestoes' && <ReportResultCard rep={currentReport} onBookmark={toggleBookmark} bookmarkLoading={bookmarkLoading} />}
                    {pendingCriticalTasks && pendingCriticalTasks.length > 0 && !generatingSug && aiSub === 'sugestoes' && (
                      <div className="bg-ohmega-green/5 border border-ohmega-green/30 rounded-2xl p-4">
                        <p className="text-sm font-bold text-purple-400 mb-3 flex items-center gap-2">
                          📋 {pendingCriticalTasks.length} tarefas propostas pela IA
                        </p>
                        <ul className="space-y-1 mb-4">
                          {pendingCriticalTasks.map((t: any, i: number) => (
                            <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                              <span className={`mt-0.5 flex-shrink-0 font-bold ${t.priority === 'alta' ? 'text-red-400' : t.priority === 'media' ? 'text-yellow-400' : 'text-gray-500'}`}>
                                {t.priority === 'alta' ? '🔴' : t.priority === 'media' ? '🟡' : '🟢'}
                              </span>
                              <span>{t.title}</span>
                            </li>
                          ))}
                        </ul>
                        <button
                          onClick={() => { createTasksFromAI(pendingCriticalTasks); setPendingCriticalTasks(null); }}
                          className="w-full py-2.5 bg-ohmega-green text-ohmega-dark rounded-xl text-sm font-bold hover:bg-emerald-400 transition active:scale-[0.98]">
                          ✅ Criar {pendingCriticalTasks.length} tarefas no kanban
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* ─── HISTÓRICO ─── */}
                {aiSub === 'historico' && (
                  <div className="space-y-3">
                    {reports.length === 0 && (
                      <div className="text-center py-12 text-gray-600">
                        <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="text-sm">Nenhum relatório ou sugestão gerado ainda.</p>
                      </div>
                    )}
                    {reports.map(rep => {
                      const expanded = expandedRep === rep.id;
                      const typeEmoji = rep.report_type === 'sugestao' ? '💡' : '📊';
                      return (
                        <div key={rep.id} className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden">
                          <div className="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer hover:bg-white/[0.02] transition"
                            onClick={() => setExpandedRep(expanded ? null : rep.id)}>
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-xl flex-shrink-0">{typeEmoji}</span>
                              <div className="min-w-0">
                                <p className="font-semibold text-sm text-white truncate">{rep.title}</p>
                                <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                                  <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 inline-flex items-center justify-center text-[8px] font-bold text-ohmega-dark flex-shrink-0">
                                    {rep.created_by_name?.charAt(0).toUpperCase()}
                                  </span>
                                  {rep.created_by_name} · {new Date(rep.created_at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })} · {rep.tokens_used}t
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <button onClick={e => { e.stopPropagation(); toggleBookmark(rep.id, rep.is_bookmarked); }}
                                disabled={bookmarkLoading === rep.id}
                                className="text-gray-500 hover:text-yellow-400 transition active:scale-90 p-1">
                                {rep.is_bookmarked ? <BookmarkCheck className="w-4 h-4 text-yellow-400" /> : <Bookmark className="w-4 h-4" />}
                              </button>
                              <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                            </div>
                          </div>
                          {expanded && (
                            <div className="px-5 pb-5 pt-1 border-t border-gray-800/50">
                              <div className="max-h-[450px] overflow-y-auto">
                                <SimpleMarkdown text={rep.content} />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ─── CHAT DO PROJETO ─── */}
                {aiSub === 'chat' && (
                  <div className="bg-[#161616] border border-gray-800 rounded-2xl flex flex-col" style={{ height: '520px' }}>
                    <div className="px-5 py-3 border-b border-gray-800 flex items-center gap-2">
                      <Brain className="w-4 h-4 text-ohmega-green" />
                      <span className="font-semibold text-sm">Chat — {project?.title}</span>
                      <span className="ml-auto text-xs text-gray-600">Agente exclusivo deste projeto</span>
                    </div>
                    {!ready ? (
                      <div className="flex-1 flex items-center justify-center text-gray-600 text-sm text-center px-6">
                        Complete os requisitos acima para usar o Chat do Projeto.
                      </div>
                    ) : (
                      <>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                          {projChatMsgs.length === 0 && !projChatSending && (
                            <div className="py-4 px-1 space-y-3">
                              <div className="text-center pb-2">
                                <Bot className="w-7 h-7 mx-auto mb-1.5 text-ohmega-green opacity-50" />
                                <p className="text-sm font-semibold text-gray-400">{project?.title}</p>
                                <p className="text-xs text-gray-700 mt-0.5">Conheço todas as tarefas, membros e arquivos deste projeto</p>
                              </div>
                              {([
                                '🚨 Crie as tarefas críticas que estão faltando neste projeto',
                                '📊 Faça um resumo do andamento atual e diga o que está atrasado',
                                ...(files.length > 0 ? [`📁 Use o arquivo "${files[0]?.name}" para gerar tarefas`] : []),
                                '👥 Distribua as tarefas pendentes entre os membros da equipe',
                                '⚠️ Quais são os maiores riscos deste projeto agora?',
                              ]).map(s => (
                                <button key={s} onClick={() => setProjChatInput(s)}
                                  className="w-full text-left text-xs text-gray-400 bg-[#0e0e0e] border border-gray-800 hover:border-ohmega-green/30 hover:text-white px-3 py-2.5 rounded-xl transition-all active:scale-[0.98] group">
                                  <span className="text-ohmega-green mr-1.5 opacity-0 group-hover:opacity-100 transition">→</span>
                                  {s}
                                </button>
                              ))}
                            </div>
                          )}
                          {projChatMsgs.map((msg: any, i: number) => {
                            const isUser = msg.role === 'user';
                            const msgUser = isUser ? allUsers.find(u => u.id === profile?.id) : null;
                            const aiTasks = !isUser ? tryParseTaskCreation(msg.content) : null;
                            return (
                              <div key={i} className={`flex gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                                {!isUser && (
                                  <div className="w-6 h-6 rounded-full bg-ohmega-green/20 border border-ohmega-green/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <Bot className="w-3 h-3 text-ohmega-green" />
                                  </div>
                                )}
                                <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${isUser ? 'bg-ohmega-green/20 text-white border border-ohmega-green/30' : 'bg-[#121212] text-gray-300 border border-gray-800'}`}>
                                  {aiTasks ? (
                                    <div>
                                      <p className="text-ohmega-green font-semibold mb-2">🤖 Proposta: {aiTasks.length} tarefa{aiTasks.length > 1 ? 's' : ''}:</p>
                                      <ul className="space-y-0.5 mb-3 text-gray-300">
                                        {aiTasks.map((t: any, j: number) => <li key={j} className="text-xs">• {t.title}</li>)}
                                      </ul>
                                      <button onClick={() => createTasksFromAI(aiTasks)}
                                        className="px-3 py-1.5 bg-ohmega-green text-ohmega-dark rounded-lg text-xs font-bold hover:bg-emerald-400 transition active:scale-95">
                                        ✨ Criar {aiTasks.length} tarefa{aiTasks.length > 1 ? 's' : ''}
                                      </button>
                                    </div>
                                  ) : <SimpleMarkdown text={msg.content} />}
                                </div>
                                {isUser && (
                                  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5 overflow-hidden">
                                    {msgUser?.avatar_url
                                      ? <img src={msgUser.avatar_url} alt={msgUser?.name ?? 'Avatar'} loading="lazy" className="w-full h-full object-cover" />
                                      : <span className="text-[8px] font-bold text-ohmega-dark">{profile?.name?.charAt(0).toUpperCase()}</span>}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          {projChatSending && (
                            <div className="flex gap-2 justify-start">
                              <div className="w-6 h-6 rounded-full bg-ohmega-green/20 border border-ohmega-green/30 flex items-center justify-center flex-shrink-0">
                                <Bot className="w-3 h-3 text-ohmega-green" />
                              </div>
                              <div className="px-4 py-3 rounded-2xl bg-[#121212] border border-gray-800">
                                <Loader2 className="w-4 h-4 animate-spin text-ohmega-green" />
                              </div>
                            </div>
                          )}
                          <div ref={projChatEndRef} />
                        </div>
                        <div className="p-4 border-t border-gray-800 flex gap-3">
                          <textarea
                            value={projChatInput} onChange={e => setProjChatInput(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleProjChat(); } }}
                            placeholder="Pergunte sobre o projeto... (Enter para enviar, Shift+Enter nova linha)"
                            rows={2}
                            className="flex-1 bg-[#121212] border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:border-ohmega-green outline-none transition resize-none text-white"
                          />
                          <button onClick={handleProjChat} disabled={projChatSending || !projChatInput.trim()}
                            className="px-4 self-end py-2.5 bg-ohmega-green text-ohmega-dark rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-95">
                            <Send className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </main>

      {/* Modal: Editar Projeto */}
      {showEditProject && editProjectForm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowEditProject(false)}>
          <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <h2 className="text-xl font-bold">⚙️ Editar Projeto</h2>
              <button onClick={() => setShowEditProject(false)} className="text-gray-400 hover:text-white transition"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Título */}
              <input type="text" value={editProjectForm.title} onChange={e => setEditProjectForm((f: any) => ({ ...f, title: e.target.value }))}
                placeholder="Título do projeto *"
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-ohmega-green outline-none transition" />
              {/* Descrição */}
              <textarea value={editProjectForm.description ?? ''} onChange={e => setEditProjectForm((f: any) => ({ ...f, description: e.target.value }))}
                placeholder="Descrição do projeto" rows={3}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-ohmega-green outline-none transition resize-none" />
              {/* Status + Prioridade */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-400 mb-1 block">Status</label>
                  <select value={editProjectForm.status} onChange={e => setEditProjectForm((f: any) => ({ ...f, status: e.target.value }))}
                    className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none text-sm capitalize">
                    {PROJ_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-400 mb-1 block">Prioridade</label>
                  <select value={editProjectForm.priority ?? 'media'} onChange={e => setEditProjectForm((f: any) => ({ ...f, priority: e.target.value }))}
                    className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none text-sm">
                    <option value="alta">🔴 Alta</option>
                    <option value="media">🟡 Média</option>
                    <option value="baixa">🟢 Baixa</option>
                  </select>
                </div>
              </div>
              {/* Datas */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-400 mb-1 block">Início</label>
                  <input type="date" value={editProjectForm.start_date ?? ''} onChange={e => setEditProjectForm((f: any) => ({ ...f, start_date: e.target.value }))}
                    className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none transition text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-400 mb-1 block">Prazo / Entrega</label>
                  <input type="date" value={editProjectForm.end_date ?? ''} onChange={e => setEditProjectForm((f: any) => ({ ...f, end_date: e.target.value }))}
                    className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none transition text-sm" />
                </div>
              </div>
              {/* Horas + Revisor */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-400 mb-1 block">Horas estimadas</label>
                  <input type="number" min={0} value={editProjectForm.estimated_hours ?? ''} onChange={e => setEditProjectForm((f: any) => ({ ...f, estimated_hours: e.target.value }))}
                    className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none transition text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-400 mb-1 block">Revisor / Orientador</label>
                  <select value={editProjectForm.reviewer_id ?? ''} onChange={e => setEditProjectForm((f: any) => ({ ...f, reviewer_id: e.target.value }))}
                    className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none text-sm">
                    <option value="">Nenhum</option>
                    {allUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              </div>
              {/* Cor */}
              <div>
                <label className="text-xs font-semibold text-gray-400 mb-2 block">Cor de destaque</label>
                <div className="flex gap-2 flex-wrap">
                  {['#00FFA3','#3B82F6','#8B5CF6','#EF4444','#F59E0B','#10B981','#EC4899','#14B8A6'].map(c => (
                    <button key={c} onClick={() => setEditProjectForm((f: any) => ({ ...f, cover_color: c }))}
                      className={`w-8 h-8 rounded-full border-2 transition-all active:scale-90 ${editProjectForm.cover_color === c ? 'border-white scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <button onClick={handleSaveProject} disabled={savingProject || !editProjectForm.title}
                className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]">
                {savingProject ? 'Salvando...' : 'Salvar Alterações ✅'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirmação BRUTAL */}
      {showBrutal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[60] p-4" onClick={() => setShowBrutal(false)}>
          <div className="bg-[#1e1e1e] border border-purple-700 rounded-2xl w-full max-w-sm shadow-2xl animate-scale-in p-6 text-center" onClick={e => e.stopPropagation()}>
            <div className="text-5xl mb-3">💀</div>
            <h2 className="text-xl font-extrabold text-purple-400 mb-2">MODO BRUTAL</h2>
            <p className="text-sm text-gray-300 mb-1">Você realmente quer ser destruído por uma IA?</p>
            <p className="text-xs text-gray-500 mb-5">Tudo que for dito não é responsabilidade nossa.<br /><strong className="text-red-400">NÃO RECOMENDADO para pessoas sensíveis.</strong></p>
            <div className="flex gap-3">
              <button onClick={() => setShowBrutal(false)}
                className="flex-1 py-2.5 rounded-xl border border-gray-700 text-gray-400 hover:text-white text-sm font-semibold transition">
                Cancelar
              </button>
              <button onClick={() => generateReport()}
                className="flex-1 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white text-sm font-bold transition active:scale-95">
                💀 Sim, me destrua
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Criar/Editar Tarefa */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowTaskModal(false)}>
          <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <h2 className="text-xl font-bold">{editTask ? '✏️ Editar Tarefa' : '📋 Nova Tarefa'}</h2>
              <button onClick={() => setShowTaskModal(false)} className="text-gray-400 hover:text-white transition active:scale-90"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Tipo de tarefa */}
              <div>
                <label className="text-xs font-semibold text-gray-400 mb-2 block">Tipo</label>
                <div className="flex gap-2 flex-wrap">
                  {[
                    { key: 'tarefa',      label: '📋 Tarefa',       color: 'text-gray-300' },
                    { key: 'bug',         label: '🐛 Bug',          color: 'text-red-400'  },
                    { key: 'melhoria',    label: '✨ Melhoria',     color: 'text-purple-400' },
                    { key: 'docs',        label: '📄 Documentação', color: 'text-blue-400' },
                    { key: 'reuniao',     label: '🗣️ Reunião',     color: 'text-yellow-400' },
                    { key: 'teste',       label: '🧪 Teste',        color: 'text-teal-400' },
                  ].map(t => (
                    <button key={t.key} type="button" onClick={() => setTaskForm({ ...taskForm, task_type: t.key })}
                      className={`py-1.5 px-3 rounded-xl text-xs font-bold border transition-all active:scale-95 ${taskForm.task_type === t.key ? `${t.color} border-current bg-white/5` : 'text-gray-600 border-gray-800 hover:border-gray-600'}`}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <input type="text" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })}
                placeholder="Título da tarefa *" autoFocus
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition text-white" />
              <textarea value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })}
                placeholder="Descrição (opcional)" rows={2}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none text-white" />

              <div>
                <label className="text-xs font-semibold text-gray-400 mb-2 block">Prioridade</label>
                <div className="flex gap-2">
                  {PRIORITIES.map(p => (
                    <button key={p.key} type="button" onClick={() => setTaskForm({ ...taskForm, priority: p.key })}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 ${taskForm.priority === p.key ? `${p.c} border-current bg-white/5` : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Responsável — por pessoa OU por cargo */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-400 block">Atribuir Equipe</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {members.map(m => {
                    const u = allUsers.find(x => x.id === m.user_id);
                    if (!u) return null;
                    const isSelected = taskForm.assigned_users?.some((au: any) => au.id === u.id);
                    return (
                      <button key={u.id} type="button"
                        onClick={() => {
                          let newArr = taskForm.assigned_users || [];
                          if (isSelected) newArr = newArr.filter((au: any) => au.id !== u.id);
                          else newArr = [...newArr, { id: u.id, name: u.name }];
                          setTaskForm({ ...taskForm, assigned_users: newArr, assigned_to: '', assigned_to_name: '', assigned_cargo: '' });
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${isSelected ? 'bg-ohmega-green/20 border-ohmega-green text-ohmega-green' : 'border-gray-800 text-gray-400 hover:border-gray-500'}`}>
                        {u.name.split(' ')[0]}
                      </button>
                    )
                  })}
                  <button type="button"
                    onClick={() => {
                      const all = members.map(m => {
                        const u = allUsers.find(x => x.id === m.user_id);
                        return u ? { id: u.id, name: u.name } : null;
                      }).filter(Boolean);
                      setTaskForm({ ...taskForm, assigned_users: all, assigned_to: '', assigned_to_name: '', assigned_cargo: '' });
                    }}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all border border-purple-500/30 text-purple-400 hover:bg-purple-500/10">
                    Equipe Toda
                  </button>
                </div>

                {/* OU por cargo */}
                {teamRoles.length > 0 && (
                  <div>
                    <p className="text-[10px] text-gray-600 text-center mb-1.5">— ou atribuir a um cargo (notifica todos) —</p>
                    <select value={taskForm.assigned_cargo} onChange={e => setTaskForm({ ...taskForm, assigned_cargo: e.target.value, assigned_to: '', assigned_users: [] })}
                      className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-sm text-white focus:border-purple-500 outline-none">
                      <option value="">— Nenhum cargo —</option>
                      {teamRoles.map(r => <option key={r.id} value={r.name}>{r.name}{r.description ? ` · ${r.description}` : ''}</option>)}
                    </select>
                  </div>
                )}
                {taskForm.assigned_cargo && (
                  <p className="text-[10px] text-purple-400 flex items-center gap-1">
                    <Users className="w-3 h-3" />Todos com cargo "{taskForm.assigned_cargo}" serão notificados ao criar a tarefa
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-400 mb-1 block">Horas estimadas</label>
                  <input type="number" min={0} step={0.5} value={taskForm.estimated_hours}
                    onChange={e => setTaskForm({ ...taskForm, estimated_hours: e.target.value })}
                    className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 focus:border-ohmega-green outline-none transition text-white text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-400 mb-1 block">Prazo</label>
                  <input type="date" value={taskForm.due_date} onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })}
                    className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 focus:border-ohmega-green outline-none transition text-white text-sm" />
                </div>
              </div>

              {/* Checklist */}
              <div>
                <label className="text-xs font-semibold text-gray-400 mb-2 block">
                  Checklist
                  {taskForm.checklist.length > 0 && (
                    <span className="ml-2 text-ohmega-green">
                      {taskForm.checklist.filter(c => c.done).length}/{taskForm.checklist.length}
                    </span>
                  )}
                </label>
                <div className="space-y-2 mb-2">
                  {taskForm.checklist.map(item => (
                    <div key={item.id} className="flex items-center gap-2 bg-[#121212] rounded-xl px-3 py-2 border border-gray-800">
                      <input type="checkbox" checked={item.done}
                        onChange={() => setTaskForm(prev => ({
                          ...prev,
                          checklist: prev.checklist.map(c => c.id === item.id ? { ...c, done: !c.done } : c),
                        }))}
                        className="w-4 h-4 accent-ohmega-green flex-shrink-0" />
                      <span className={`text-sm flex-1 ${item.done ? 'line-through text-gray-600' : 'text-gray-300'}`}>{item.text}</span>
                      <button type="button"
                        onClick={() => setTaskForm(prev => ({ ...prev, checklist: prev.checklist.filter(c => c.id !== item.id) }))}
                        className="text-gray-700 hover:text-red-400 transition flex-shrink-0">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input type="text" value={newChecklistItem}
                    onChange={e => setNewChecklistItem(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addChecklistItem(); } }}
                    placeholder="Adicionar item ao checklist..."
                    className="flex-1 bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition" />
                  <button type="button" onClick={addChecklistItem}
                    className="px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition active:scale-90">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {!editTask && (
                <button type="button"
                  onClick={() => openPanel('form_task', undefined, { formId: 'new_task' })}
                  className="w-full flex items-center justify-center gap-1.5 py-2 text-xs text-ohmega-green hover:text-emerald-300 border border-ohmega-green/20 rounded-xl hover:bg-ohmega-green/5 transition">
                  <Sparkles className="w-3.5 h-3.5" />Ω Ajuda da IA para preencher
                </button>
              )}

              <button onClick={handleSaveTask} disabled={savingTask || !taskForm.title}
                className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]">
                {savingTask ? 'Salvando...' : editTask ? 'Salvar Alterações' : 'Criar Tarefa 📋'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Adicionar Membro */}
      {showMemberModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowMemberModal(false)}>
          <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-sm shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <h2 className="text-xl font-bold">Adicionar Membro</h2>
              <button onClick={() => setShowMemberModal(false)} className="text-gray-400 hover:text-white transition active:scale-90"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-400 mb-1 block">Usuário</label>
                <select value={memberForm.user_id} onChange={e => setMemberForm({ ...memberForm, user_id: e.target.value })}
                  className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none">
                  <option value="">Selecione...</option>
                  {availableUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-400 mb-2 block">Função no projeto</label>
                <div className="flex gap-2">
                  {MEMBER_ROLES.map(r => (
                    <button key={r} type="button" onClick={() => setMemberForm({ ...memberForm, role: r })}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all capitalize active:scale-95 ${memberForm.role === r ? 'bg-ohmega-green/10 text-ohmega-green border-ohmega-green/30' : 'text-gray-500 border-gray-800 hover:border-gray-600'}`}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={handleAddMember} disabled={savingMember || !memberForm.user_id}
                className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]">
                {savingMember ? 'Adicionando...' : 'Adicionar Membro ⚡'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!confirmDelTask}
        title="Remover Tarefa"
        message="A tarefa será removida permanentemente."
        confirmLabel="Remover"
        danger
        onConfirm={deleteTask}
        onCancel={() => setConfirmDelTask(null)}
      />
    </div>
  );
}
