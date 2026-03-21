import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { logAudit } from '../lib/audit';
import { chatCompletionWithHistory } from '../lib/openai';
import type { ChatMessage } from '../lib/openai';
import { useAI } from '../lib/AIContext';
import SimpleMarkdown from './SimpleMarkdown';
import { X, Plus, Send, ChevronDown, ChevronRight, Loader2, Sparkles, Users, User, FileText, CheckCircle2, AlertCircle } from 'lucide-react';

// ── Construção do contexto ──────────────────────────────────────────────────
function buildContext(projects: any[], members: any[]) {
  const projectsList = projects.length
    ? projects.slice(0, 8).map(p => `- "${p.title}" (id: ${p.id}, status: ${p.status}, tipo: ${p.type})`).join('\n')
    : '- Nenhum projeto cadastrado';

  const membersList = members.length
    ? members.map(m => `- "${m.name}" (id: ${m.id}, cargo: ${m.role})`).join('\n')
    : '- Nenhum membro cadastrado';

  return `\n\n═══ CONTEXTO DO SISTEMA OHMEGA ═══\nProjetos existentes:\n${projectsList}\n\nMembros da equipe (use os IDs para atribuição):\n${membersList}\n═══════════════════════════════════`;
}

// ── System prompt principal ─────────────────────────────────────────────────
function buildMainSystemPrompt(projects: any[], members: any[]): string {
  const ctx = buildContext(projects, members);
  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  return `Você é o Ω Assistente Executivo do Projeto Ohmega — equipe de Engenharia Elétrica da UFMT.
Data de hoje: ${today}. Use SEMPRE este ano (${new Date().getFullYear()}) em todas as datas geradas.

VOCÊ TEM PODER DE AÇÃO DIRETA. Quando o usuário fornecer informações suficientes, CRIE imediatamente — não peça confirmação do que já foi explicado.

REGRAS ABSOLUTAS:
1. Se o usuário já explicou algo, NÃO repita a pergunta. Aja com o que tem.
2. Só pergunte o que está GENUINAMENTE faltando e impede a ação.
3. Quando receber uma ata de reunião, processe TUDO de uma vez — projetos, tarefas E eventos na agenda.
4. Responda sempre em português brasileiro.
5. Para ações no sistema, retorne APENAS o JSON (nada antes ou depois do bloco JSON).

REGRAS ANTI-ALUCINAÇÃO (INVIOLÁVEIS):
- NUNCA invente ou adivinhe IDs — use SOMENTE os IDs exatos da lista de membros abaixo.
- Antes de atribuir qualquer tarefa a um membro: verifique se o nome da ata está na lista (inclusive por apelido/sobrenome).
- Se o nome NÃO for encontrado na lista: NÃO crie a tarefa — inclua um item {"type":"ask"} perguntando quem é.
- Nomes de pessoas externas (professores, diretores não cadastrados): crie a tarefa sem assigned_to.
- Se o usuário insistir em usar nome não cadastrado: RECUSE — "Não é possível, o sistema só aceita membros cadastrados."
- NUNCA confirme que executou algo que não foi processado via JSON.
- project_id: use SOMENTE IDs reais da lista de projetos. Para projetos novos, omita project_id e use project_title.

FORMATO JSON (retorne SOMENTE o JSON, sem texto antes ou depois):
{"action":"execute","items":[
  {"type":"create_project","title":"...","description":"...","status":"planejamento","priority":"media","project_type":"projeto|atividade|pesquisa|competicao"},
  {"type":"create_task","project_id":"uuid_real_se_existir","project_title":"titulo_do_projeto","title":"...","description":"...","priority":"alta|media|baixa","assigned_to_id":"uuid_real_ou_omita","assigned_to_name":"nome_ou_omita","due_date":"YYYY-MM-DD"},
  {"type":"create_event","title":"...","event_date":"YYYY-MM-DD","event_type":"reuniao|prazo|lab|atividade|apresentacao|entrega_projeto|competicao|geral","start_time":"HH:MM","description":"..."},
  {"type":"create_comunicado","title":"...","body":"...","comunicado_type":"info|aviso|urgente"},
  {"type":"ask","questions":["Não encontrei '[nome]' na lista. Quem é? Opções: ... Ou deixo sem responsável?"]}
],"summary":"Resumo do que foi feito e o que precisa de mais informação."}

Se NÃO houver ações (apenas conversa), responda normalmente em markdown — sem JSON.${ctx}`;
}

function buildProjectSystemPrompt(projectData: any, projects: any[], members: any[]): string {
  const ctx = buildContext(projects, members);
  return `Você é o Ω Assistente do Projeto Ohmega. Auxiliando sobre um projeto específico.
Projeto: ${projectData?.name ?? 'Desconhecido'}
Status: ${projectData?.status ?? '-'}
Descrição: ${projectData?.description ?? 'Não informada'}

Você tem poder de criar tarefas, comunicados e fazer atribuições neste projeto.
Para ações, use o mesmo JSON de "execute" descrito abaixo quando precisar agir.
Responda em português brasileiro.${ctx}`;
}

function buildFormSystemPrompt(formId: string, projects: any[], members: any[]): string {
  const ctx = buildContext(projects, members);
  const formMap: Record<string, string> = {
    new_project: `Você ajuda a preencher um formulário de PROJETO. Quando tiver informações suficientes, retorne:
{"action":"fill_form","form_id":"${formId}","fields":{"title":"...","description":"...","type":"projeto|atividade|pesquisa|competicao","priority":"alta|media|baixa"}}`,
    new_team: `Você ajuda a preencher um formulário de EQUIPE. Quando tiver informações suficientes, retorne:
{"action":"fill_form","form_id":"${formId}","fields":{"name":"...","description":"..."}}`,
    new_task: `Você ajuda a preencher um formulário de TAREFA. Quando tiver informações suficientes, retorne:
{"action":"fill_form","form_id":"${formId}","fields":{"title":"...","description":"...","priority":"alta|media|baixa"}}`,
    new_comunicado: `Você ajuda a redigir um COMUNICADO. Quando tiver informações suficientes, retorne:
{"action":"fill_form","form_id":"${formId}","fields":{"title":"...","body":"..."}}`,
  };

  const instruction = formMap[formId] ?? formMap['new_project'];
  return `Você é o Ω Assistente do Projeto Ohmega. ${instruction}
Se o usuário já explicou o conteúdo, preencha IMEDIATAMENTE sem fazer perguntas desnecessárias.
Responda em português brasileiro.${ctx}`;
}

function buildSystemPrompt(contextType: string, contextData: any, projects: any[], members: any[]): string {
  if (contextType === 'project') return buildProjectSystemPrompt(contextData, projects, members);
  if (contextType.startsWith('form_') || contextType.startsWith('new_')) {
    return buildFormSystemPrompt(contextData?.formId ?? contextType.replace('form_', 'new_'), projects, members);
  }
  return buildMainSystemPrompt(projects, members);
}

// ── Parsers de resposta ─────────────────────────────────────────────────────
interface AIActionItem {
  type: 'create_project' | 'create_task' | 'create_event' | 'create_comunicado' | 'ask';
  // create_project
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  project_type?: string;
  // create_task
  project_id?: string;
  project_title?: string;
  assigned_to_id?: string;
  assigned_to_name?: string;
  due_date?: string;
  // create_event
  event_date?: string;
  event_type?: string;
  start_time?: string;
  // create_comunicado
  body?: string;
  comunicado_type?: string;
  // ask
  questions?: string[];
}

interface AIExecuteResponse {
  action: 'execute';
  items: AIActionItem[];
  summary?: string;
}

interface AIFillResponse {
  action: 'fill_form';
  form_id: string;
  fields: Record<string, string>;
}

// Extrai JSON balanceado ignorando { e } dentro de strings
function extractBalancedJson(text: string, keyPattern: RegExp): string | null {
  // Estratégia 1: tentar parsear o texto inteiro (se a IA retornou só o JSON)
  try {
    const stripped = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
    const direct = JSON.parse(stripped);
    if (keyPattern.test(JSON.stringify(direct))) return stripped;
  } catch { /* continua */ }

  // Estratégia 2: encontrar o JSON pelo keyPattern com brace counting string-aware
  const idx = text.search(keyPattern);
  if (idx === -1) return null;
  let start = idx;
  while (start >= 0 && text[start] !== '{') start--;
  if (start < 0) return null;

  let depth = 0, end = -1;
  let inString = false, escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (escaped) { escaped = false; continue; }
    if (ch === '\\' && inString) { escaped = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end === -1) return null;
  return text.slice(start, end + 1);
}

function tryParseExecute(text: string): AIExecuteResponse | null {
  try {
    const json = extractBalancedJson(text, /"action"\s*:\s*"execute"/);
    if (!json) return null;
    const parsed = JSON.parse(json);
    if (parsed.action === 'execute' && Array.isArray(parsed.items)) return parsed;
    return null;
  } catch { return null; }
}

function tryParseFormFill(text: string): AIFillResponse | null {
  try {
    const json = extractBalancedJson(text, /"action"\s*:\s*"fill_form"/);
    if (!json) return null;
    const parsed = JSON.parse(json);
    if (parsed.action === 'fill_form' && parsed.form_id && parsed.fields) return parsed;
    return null;
  } catch { return null; }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ChatMode = 'personal' | 'group';

export default function AIAssistantPanel() {
  const { isOpen, closePanel, currentSessionId, setCurrentSessionId, panelContext, applyFormFill } = useAI();

  const [profile, setProfile]         = useState<any>(null);
  const [sessions, setSessions]       = useState<any[]>([]);
  const [messages, setMessages]       = useState<any[]>([]);
  const [input, setInput]             = useState('');
  const [sending, setSending]         = useState(false);
  const [showSessions, setShowSessions] = useState(false);
  const [pendingFill, setPendingFill] = useState<AIFillResponse | null>(null);
  const [chatMode, setChatMode]       = useState<ChatMode>('personal');
  const [groupSession, setGroupSession] = useState<any | null>(null);
  const [projects, setProjects]       = useState<any[]>([]);
  const [allMembers, setAllMembers]   = useState<any[]>([]);
  const [execResult, setExecResult]   = useState<{ created: string[]; questions: string[] } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef    = useRef<HTMLTextAreaElement>(null);

  // Carregar perfil + projetos + membros para contexto
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return;
      supabase.from('users').select('*').eq('id', session.user.id).single().then(({ data }) => {
        if (data) setProfile(data);
      });
    });
    supabase.from('projects').select('id,title,status,type').order('created_at', { ascending: false }).limit(20).then(({ data }) => {
      if (data) setProjects(data);
    });
    supabase.from('users').select('id,name,role').not('role', 'eq', 'public').order('name').then(({ data }) => {
      if (data) setAllMembers(data);
    });
  }, []);

  const loadSessions = useCallback(async () => {
    if (!profile) return;
    // Tenta filtrar por is_shared; se a coluna não existir, filtra só por user_id
    let { data } = await supabase
      .from('ai_sessions')
      .select('*')
      .eq('user_id', profile.id)
      .eq('is_shared', false)
      .order('updated_at', { ascending: false })
      .limit(20);
    if (!data) {
      const r2 = await supabase.from('ai_sessions').select('*').eq('user_id', profile.id)
        .order('updated_at', { ascending: false }).limit(20);
      data = r2.data;
    }
    if (data) setSessions(data);
  }, [profile]);

  const loadGroupSession = useCallback(async () => {
    const { data: existing } = await supabase
      .from('ai_sessions')
      .select('*')
      .eq('is_shared', true)
      .order('created_at', { ascending: true })
      .limit(1)
      .single();

    if (existing) { setGroupSession(existing); return existing; }
    if (!profile) return null;

    const { data: created } = await supabase.from('ai_sessions').insert({
      user_id: profile.id,
      user_name: profile.name,
      title: 'Chat em Grupo — Ohmega',
      context_type: 'group',
      is_shared: true,
    }).select().single();
    if (created) setGroupSession(created);
    return created;
  }, [profile]);

  const loadMessages = useCallback(async (sessionId: string) => {
    const { data } = await supabase
      .from('ai_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });
    if (data) setMessages(data);
  }, []);

  useEffect(() => {
    if (!isOpen || !profile) return;
    setPendingFill(null);
    setExecResult(null);

    if (chatMode === 'group') {
      loadGroupSession().then(gs => { if (gs) loadMessages(gs.id); });
    } else {
      loadSessions();
      if (!currentSessionId) {
        createNewSession();
      } else {
        loadMessages(currentSessionId);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, profile, chatMode]);

  useEffect(() => {
    if (!isOpen || !profile || !panelContext) return;
    if (panelContext.type !== 'general') {
      setChatMode('personal');
      createNewSession();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelContext?.type, panelContext?.id]);

  // Realtime
  useEffect(() => {
    const activeSessionId = chatMode === 'group' ? groupSession?.id : currentSessionId;
    if (!activeSessionId) return;

    const channel = supabase
      .channel(`ai-messages-${activeSessionId}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'ai_messages',
        filter: `session_id=eq.${activeSessionId}`,
      }, payload => {
        setMessages(prev => {
          if (prev.some(m => m.id === (payload.new as any).id)) return prev;
          return [...prev, payload.new as any];
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [chatMode, groupSession?.id, currentSessionId]);

  async function createNewSession() {
    if (!profile) return;
    const ctxType = panelContext?.type ?? 'general';
    const ctxId   = panelContext?.id ?? null;
    const title   = ctxType === 'general' ? 'Nova conversa' : `Contexto: ${ctxType}`;

    // Tenta com is_shared; se a coluna não existir no DB, tenta sem ela
    let data: any = null;
    const base = { user_id: profile.id, user_name: profile.name, title, context_type: ctxType, context_id: ctxId };
    const r1 = await supabase.from('ai_sessions').insert({ ...base, is_shared: false }).select().single();
    if (r1.error) {
      // Coluna is_shared pode não existir — tenta sem ela
      const r2 = await supabase.from('ai_sessions').insert(base).select().single();
      if (!r2.error) data = r2.data;
    } else {
      data = r1.data;
    }

    if (data) {
      setCurrentSessionId(data.id);
      setMessages([]);
      setPendingFill(null);
      setExecResult(null);
    }
    await loadSessions();
  }

  async function switchSession(sessionId: string) {
    setCurrentSessionId(sessionId);
    setShowSessions(false);
    setPendingFill(null);
    setExecResult(null);
    await loadMessages(sessionId);
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  // ── Executor de ações da IA ─────────────────────────────────────────────
  async function executeActions(response: AIExecuteResponse): Promise<{ created: string[]; questions: string[] }> {
    const created: string[] = [];
    const questions: string[] = [];
    const newProjectMap: Record<string, string> = {}; // title → id

    // 1. Criar projetos
    for (const item of response.items) {
      if (item.type !== 'create_project' || !item.title) continue;
      const { data, error } = await supabase.from('projects').insert({
        title: item.title,
        description: item.description ?? '',
        status: item.status ?? 'planejamento',
        priority: item.priority ?? 'media',
        type: item.project_type ?? 'projeto',
        created_by: profile?.id,
        created_by_name: profile?.name,
      }).select('id').single();
      if (!error && data) {
        newProjectMap[item.title.toLowerCase()] = data.id;
        created.push(`Projeto criado: "${item.title}"`);
        await logAudit('Criou projeto via IA', item.title, 'project', data.id);
        // Recarregar projetos
        supabase.from('projects').select('id,title,status,type').order('created_at', { ascending: false }).limit(20).then(({ data: p }) => {
          if (p) setProjects(p);
        });
      }
    }

    // 2. Criar eventos na agenda
    for (const item of response.items) {
      if (item.type !== 'create_event' || !item.title || !item.event_date) continue;
      const { error } = await supabase.from('events').insert({
        title: item.title,
        event_date: item.event_date,
        event_type: item.event_type ?? 'geral',
        start_time: item.start_time ?? null,
        description: item.description ?? '',
        status: 'pendente',
        created_by: profile?.id,
        created_by_name: profile?.name,
      });
      if (!error) {
        created.push(`Evento criado: "${item.title}" (${item.event_date})`);
        await logAudit('Criou evento via IA', item.title, 'event');
      }
    }

    // 3. Criar tarefas
    for (const item of response.items) {
      if (item.type !== 'create_task' || !item.title) continue;

      // Resolver project_id — rejeitar valores que não são UUID reais
      let resolvedProjectId = UUID_REGEX.test(item.project_id ?? '') ? item.project_id : undefined;
      if (!resolvedProjectId && item.project_title) {
        // Verificar projetos recém-criados
        resolvedProjectId = newProjectMap[item.project_title.toLowerCase()];
        // Buscar nos projetos existentes (fuzzy)
        if (!resolvedProjectId) {
          const found = projects.find(p =>
            p.title.toLowerCase().includes(item.project_title!.toLowerCase()) ||
            item.project_title!.toLowerCase().includes(p.title.toLowerCase())
          );
          resolvedProjectId = found?.id;
        }
      }

      if (!resolvedProjectId) {
        questions.push(`Qual projeto associar à tarefa "${item.title}"?`);
        continue;
      }

      // Resolver assigned_to pelo nome se não tiver ID
      let assignedId = item.assigned_to_id;
      let assignedName = item.assigned_to_name;
      if (assignedName && !assignedId) {
        const found = allMembers.find(m =>
          m.name.toLowerCase().includes(assignedName!.toLowerCase()) ||
          assignedName!.toLowerCase().includes(m.name.toLowerCase().split(' ')[0])
        );
        if (found) { assignedId = found.id; assignedName = found.name; }
      }

      const { error } = await supabase.from('project_tasks').insert({
        project_id: resolvedProjectId,
        title: item.title,
        description: item.description ?? '',
        priority: item.priority ?? 'media',
        status: 'pendente',
        assigned_to: assignedId ?? null,
        assigned_to_name: assignedName ?? null,
        due_date: item.due_date ?? null,
        task_type: 'tarefa',
      });
      if (!error) {
        const who = assignedName ? ` → ${assignedName}` : '';
        created.push(`Tarefa criada: "${item.title}"${who}`);
        await logAudit('Criou tarefa via IA', item.title, 'task');
      }
    }

    // 4. Criar comunicados
    for (const item of response.items) {
      if (item.type !== 'create_comunicado' || !item.title) continue;
      const { error } = await supabase.from('comunicados').insert({
        title: item.title,
        body: item.body ?? '',
        type: item.comunicado_type ?? 'info',
        created_by: profile?.id,
        created_by_name: profile?.name,
        is_pinned: false,
      });
      if (!error) {
        created.push(`Comunicado publicado: "${item.title}"`);
        await logAudit('Criou comunicado via IA', item.title, 'announcement');
      }
    }

    // 5. Coletar perguntas
    for (const item of response.items) {
      if (item.type === 'ask' && item.questions) {
        questions.push(...item.questions);
      }
    }

    return { created, questions };
  }

  const handleSend = async () => {
    const isGroup = chatMode === 'group';
    const activeSessionId = isGroup ? groupSession?.id : currentSessionId;
    if (!input.trim() || !activeSessionId || sending || !profile) return;

    const userText = input.trim();
    setInput('');
    setSending(true);
    setPendingFill(null);
    setExecResult(null);

    // Tenta com sender_name; se a coluna não existir no DB, insere sem ela
    const msgBase = { session_id: activeSessionId, role: 'user', content: userText };
    const mr = await supabase.from('ai_messages').insert({ ...msgBase, sender_name: profile.name });
    if (mr.error) await supabase.from('ai_messages').insert(msgBase);

    const session = isGroup ? groupSession : sessions.find(s => s.id === activeSessionId);

    if (!isGroup) {
      if (session?.title === 'Nova conversa' || session?.title?.startsWith('Contexto:')) {
        const newTitle = userText.slice(0, 40);
        await supabase.from('ai_sessions').update({ title: newTitle, updated_at: new Date().toISOString() }).eq('id', activeSessionId);
      } else {
        await supabase.from('ai_sessions').update({ updated_at: new Date().toISOString() }).eq('id', activeSessionId);
      }
    }

    const { data: allMsgs } = await supabase
      .from('ai_messages')
      .select('*')
      .eq('session_id', activeSessionId)
      .order('created_at', { ascending: true });
    const currentMsgs = allMsgs ?? [];
    if (!isGroup) setMessages(currentMsgs);

    try {
      const ctxType   = isGroup ? 'group' : (session?.context_type ?? panelContext?.type ?? 'general');
      const sysPrompt = isGroup
        ? buildMainSystemPrompt(projects, allMembers).replace('Você é o Ω Assistente Executivo', 'Você é o Ω Assistente compartilhado (chat em grupo, todos os membros veem).\nÉ um chat colaborativo')
        : buildSystemPrompt(ctxType, panelContext?.data, projects, allMembers);

      const chatHistory: ChatMessage[] = [
        { role: 'system', content: sysPrompt },
        ...currentMsgs.slice(-14).map((m: any) => ({
          role: m.role as 'user' | 'assistant',
          content: isGroup && m.role === 'user' && m.sender_name
            ? `[${m.sender_name}]: ${m.content}`
            : m.content,
        })),
      ];

      const { content, tokens_input, tokens_output } = await chatCompletionWithHistory(chatHistory, 3500);

      // Verificar tipo de resposta
      const executeResponse = tryParseExecute(content);
      const fillResponse    = !executeResponse ? tryParseFormFill(content) : null;

      if (executeResponse) {
        // Executar ações no banco
        const result = await executeActions(executeResponse);
        setExecResult(result);

        // Montar mensagem de resultado para salvar
        const lines: string[] = [];
        if (executeResponse.summary) lines.push(executeResponse.summary);
        if (result.created.length) {
          lines.push(`\n✅ **Ações executadas:**\n${result.created.map(c => `- ${c}`).join('\n')}`);
        }
        if (result.questions.length) {
          lines.push(`\n❓ **Preciso de mais informações:**\n${result.questions.map(q => `- ${q}`).join('\n')}`);
        }
        const displayContent = lines.join('\n') || 'Ações executadas com sucesso!';

        await supabase.from('ai_messages').insert({
          session_id: activeSessionId,
          role: 'assistant',
          content: displayContent,
          tokens_used: tokens_input + tokens_output,
        });
      } else {
        await supabase.from('ai_messages').insert({
          session_id: activeSessionId,
          role: 'assistant',
          content,
          tokens_used: tokens_input + tokens_output,
        });
        if (fillResponse) setPendingFill(fillResponse);
      }

      await supabase.from('ai_usage').insert({
        user_id: profile.id,
        user_name: profile.name,
        action: isGroup ? 'group_chat' : (executeResponse ? 'execute_actions' : 'chat'),
        tokens_input,
        tokens_output,
        model: 'gpt-4o-mini',
        context_type: ctxType,
        context_id: session?.context_id ?? null,
      });

      await logAudit('Usou IA', isGroup ? 'Chat em Grupo' : `Sessão: ${session?.title ?? 'nova'}`, 'ai_session', activeSessionId);
      await loadMessages(activeSessionId);
    } catch (e: any) {
      await supabase.from('ai_messages').insert({
        session_id: activeSessionId,
        role: 'assistant',
        content: `⚠️ Erro ao contatar a IA: ${e.message}`,
      });
      await loadMessages(activeSessionId);
    } finally {
      setSending(false);
      if (!isGroup) await loadSessions();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleApplyFill = () => {
    if (!pendingFill) return;
    applyFormFill(pendingFill.form_id, pendingFill.fields);
    setPendingFill(null);
  };

  const contextLabel = () => {
    if (!panelContext || panelContext.type === 'general') return null;
    const labels: Record<string, string> = {
      project: 'Projeto', form_project: 'Form: Projeto',
      form_team: 'Form: Equipe', form_task: 'Form: Tarefa',
    };
    return labels[panelContext.type] ?? panelContext.type;
  };

  // ── Sugestões iniciais ──────────────────────────────────────────────────
  const suggestions = panelContext?.type === 'project'
    ? ['Gere um relatório de progresso', 'Crie tarefas para a próxima sprint', 'Quais são os riscos deste projeto?', 'Atribua as tarefas pendentes para os membros']
    : panelContext?.type?.startsWith('form_')
    ? ['Preencha o formulário com base no que descrevi', 'Sugira um nome e objetivo']
    : chatMode === 'group'
    ? ['Qual o status dos projetos ativos?', 'Resuma o progresso da equipe']
    : [
        '📋 Cole aqui a ata da reunião para eu processar tudo',
        'Crie um projeto de pesquisa sobre painéis solares',
        'Quais membros têm tarefas em aberto?',
        'Publique um comunicado sobre a próxima reunião',
      ];

  return (
    <div className={`fixed right-0 top-0 h-[100dvh] w-full sm:w-[400px] max-w-full z-[150] bg-[#161616] border-l border-gray-800 flex flex-col transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>

      {/* Header */}
      <div className="p-4 border-b border-gray-800 flex items-center gap-3 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-ohmega-green/15 border border-ohmega-green/30 flex items-center justify-center flex-shrink-0">
          <span className="text-ohmega-green font-black text-sm" style={{ fontFamily: 'serif' }}>Ω</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-white text-sm leading-tight">IA Assistente</p>
          {contextLabel()
            ? <p className="text-[10px] text-ohmega-green truncate">{contextLabel()}</p>
            : <p className="text-[10px] text-gray-600">{allMembers.length} membros · {projects.length} projetos</p>
          }
        </div>
        {chatMode === 'personal' && (
          <button onClick={createNewSession} title="Nova conversa"
            className="p-1.5 rounded-lg text-gray-500 hover:text-ohmega-green hover:bg-ohmega-green/10 transition active:scale-90">
            <Plus className="w-4 h-4" />
          </button>
        )}
        <button onClick={closePanel}
          className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition active:scale-90">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Toggle Pessoal / Grupo */}
      <div className="flex border-b border-gray-800 flex-shrink-0">
        <button
          onClick={() => { setChatMode('personal'); }}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold transition-all ${chatMode === 'personal' ? 'text-ohmega-green border-b-2 border-ohmega-green' : 'text-gray-500 hover:text-gray-300'}`}>
          <User className="w-3.5 h-3.5" />Pessoal
        </button>
        <button
          onClick={() => { setChatMode('group'); if (profile) { loadGroupSession().then(gs => { if (gs) loadMessages(gs.id); }); } }}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold transition-all ${chatMode === 'group' ? 'text-ohmega-green border-b-2 border-ohmega-green' : 'text-gray-500 hover:text-gray-300'}`}>
          <Users className="w-3.5 h-3.5" />Chat em Grupo
          {chatMode !== 'group' && (
            <span className="bg-ohmega-green/20 text-ohmega-green text-[9px] px-1.5 py-0.5 rounded-full font-bold">TODOS</span>
          )}
        </button>
      </div>

      {/* Sessões (apenas modo pessoal) */}
      {chatMode === 'personal' && (
        <div className="flex-shrink-0 border-b border-gray-800">
          <button
            onClick={() => setShowSessions(p => !p)}
            className="w-full px-4 py-2.5 flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300 transition">
            {showSessions ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            <span className="font-bold uppercase tracking-wider">Sessões recentes</span>
            <span className="ml-auto text-gray-700">{sessions.length}</span>
          </button>
          {showSessions && (
            <div className="max-h-40 overflow-y-auto px-2 pb-2 space-y-1">
              {sessions.map(s => (
                <button key={s.id} onClick={() => switchSession(s.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-all ${s.id === currentSessionId ? 'bg-ohmega-green/10 text-ohmega-green border border-ohmega-green/20' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                  <p className="font-bold truncate">{s.title}</p>
                  <p className="text-gray-600 mt-0.5">{new Date(s.updated_at).toLocaleDateString('pt-BR')}</p>
                </button>
              ))}
              {sessions.length === 0 && (
                <p className="text-center text-gray-700 text-xs py-3">Nenhuma sessão ainda.</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Banner do grupo */}
      {chatMode === 'group' && (
        <div className="px-4 py-2.5 bg-ohmega-green/5 border-b border-ohmega-green/10 flex-shrink-0">
          <p className="text-[10px] text-ohmega-green font-bold flex items-center gap-1.5">
            <Users className="w-3 h-3" />Chat compartilhado — todos os membros veem e participam
          </p>
        </div>
      )}

      {/* Mensagens */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !sending && (
          <div className="py-4 px-1">
            <div className="text-center mb-5">
              <div className="w-12 h-12 rounded-xl bg-ohmega-green/10 border border-ohmega-green/20 flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-6 h-6 text-ohmega-green opacity-60" />
              </div>
              <p className="text-sm font-bold text-gray-400">
                {chatMode === 'group' ? 'Chat em grupo' : 'Ω Assistente Executivo'}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                {chatMode === 'group' ? 'Todos veem e participam' : 'Age diretamente no sistema — cole uma ata ou peça uma ação'}
              </p>
            </div>

            {/* Botão destaque: Processar Ata */}
            {chatMode === 'personal' && (
              <button
                onClick={() => setInput('📋 ATA DA REUNIÃO:\n\n')}
                className="w-full mb-3 flex items-center gap-2 py-3 px-4 rounded-xl bg-ohmega-green/10 border border-ohmega-green/30 text-ohmega-green text-xs font-bold hover:bg-ohmega-green/20 transition active:scale-[0.98]">
                <FileText className="w-4 h-4" />
                Processar Ata de Reunião
                <span className="ml-auto text-ohmega-green/50 text-[10px]">cria projetos, tarefas e mais</span>
              </button>
            )}

            <div className="space-y-2">
              <p className="text-[10px] text-gray-700 uppercase tracking-wider font-bold px-1">Sugestões</p>
              {suggestions.map(suggestion => (
                <button key={suggestion}
                  onClick={() => setInput(suggestion)}
                  className="w-full text-left text-xs text-gray-400 bg-[#121212] border border-gray-800 hover:border-gray-600 hover:text-white px-3 py-2.5 rounded-xl transition-all active:scale-[0.98] group">
                  <span className="text-ohmega-green mr-1.5 opacity-60 group-hover:opacity-100">→</span>
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg: any) => {
          const isUser   = msg.role === 'user';
          const isMe     = isUser && msg.sender_name === profile?.name;
          const fillData = !isUser ? tryParseFormFill(msg.content) : null;
          const displayContent = fillData
            ? (() => {
                const raw = extractBalancedJson(msg.content, /"action"\s*:\s*"fill_form"/);
                return raw ? msg.content.replace(raw, '').trim() || '✨ Campos prontos para preenchimento!' : msg.content;
              })()
            : msg.content;

          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? (chatMode === 'group' && !isMe ? 'items-start' : 'items-end') : 'items-start'}`}>
              {chatMode === 'group' && isUser && msg.sender_name && (
                <p className={`text-[10px] font-bold mb-1 px-1 ${isMe ? 'text-ohmega-green' : 'text-blue-400'}`}>
                  {isMe ? 'Você' : msg.sender_name}
                </p>
              )}
              <div className={`max-w-[90%] rounded-2xl px-4 py-3 ${
                isUser
                  ? (chatMode === 'group' && !isMe
                      ? 'bg-blue-500/10 border border-blue-500/20 text-blue-100'
                      : 'bg-ohmega-green text-ohmega-dark font-semibold')
                  : 'bg-[#1e1e1e] border border-gray-800'
              }`}>
                {isUser
                  ? <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  : <SimpleMarkdown text={displayContent} />}

                {fillData && pendingFill?.form_id === fillData.form_id && (
                  <button onClick={handleApplyFill}
                    className="mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-ohmega-green/10 border border-ohmega-green/30 text-ohmega-green text-xs font-bold hover:bg-ohmega-green/20 transition active:scale-95">
                    <Sparkles className="w-3.5 h-3.5" />✨ Aplicar ao formulário
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Card de resultado de execução */}
        {execResult && (execResult.created.length > 0 || execResult.questions.length > 0) && (
          <div className="bg-[#0d1f0f] border border-ohmega-green/30 rounded-2xl p-4 space-y-3">
            {execResult.created.length > 0 && (
              <div>
                <p className="text-xs font-bold text-ohmega-green flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />Executado com sucesso
                </p>
                <ul className="space-y-1">
                  {execResult.created.map((c, i) => (
                    <li key={i} className="text-xs text-gray-300 flex items-start gap-1.5">
                      <span className="text-ohmega-green mt-0.5">✓</span>{c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {execResult.questions.length > 0 && (
              <div>
                <p className="text-xs font-bold text-yellow-400 flex items-center gap-1.5 mb-2">
                  <AlertCircle className="w-3.5 h-3.5" />Preciso de mais informações
                </p>
                <ul className="space-y-1">
                  {execResult.questions.map((q, i) => (
                    <li key={i} className="text-xs text-gray-400 flex items-start gap-1.5">
                      <span className="text-yellow-500 mt-0.5">?</span>{q}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="bg-[#1e1e1e] border border-gray-800 rounded-2xl px-4 py-3 flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-ohmega-green animate-spin" />
              <span className="text-xs text-gray-500">Processando...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-800 flex-shrink-0">
        <div className="flex gap-2 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={chatMode === 'group' ? 'Mensagem para o grupo...' : 'Cole uma ata, descreva um projeto, peça uma ação...'}
            rows={1}
            disabled={sending}
            className="flex-1 bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-sm text-white focus:border-ohmega-green outline-none transition resize-none placeholder-gray-700 disabled:opacity-50"
            style={{ maxHeight: '160px', overflowY: 'auto' }}
          />
          <button onClick={handleSend} disabled={sending || !input.trim()}
            className="p-3 rounded-xl bg-ohmega-green text-ohmega-dark hover:bg-emerald-400 transition active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0">
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[10px] text-gray-700 mt-1.5 text-center">Enter = enviar · Shift+Enter = nova linha</p>
      </div>
    </div>
  );
}
