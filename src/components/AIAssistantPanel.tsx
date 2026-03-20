import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { logAudit } from '../lib/audit';
import { chatCompletionWithHistory } from '../lib/openai';
import type { ChatMessage } from '../lib/openai';
import { useAI } from '../lib/AIContext';
import SimpleMarkdown from './SimpleMarkdown';
import { X, Plus, Send, ChevronDown, ChevronRight, Loader2, Sparkles, Users, User } from 'lucide-react';

// ── System Prompts ──────────────────────────────────────────────────────────
function buildBaseContext(projects: any[]) {
  if (!projects.length) return '';
  const ativos = projects.filter(p => p.status === 'ativo');
  const summary = projects.slice(0, 5).map(p => `- ${p.title} (${p.status}, ${p.type})`).join('\n');
  return `\n\nContexto atual do projeto Ohmega:\n${summary}\nTotal de projetos ativos: ${ativos.length}`;
}

const SYSTEM_PROMPTS: Record<string, (data?: any, projects?: any[]) => string> = {
  general: (_data, projects = []) =>
    `Você é o Ω Assistente do Projeto Ohmega, uma plataforma de gestão da equipe de Engenharia Elétrica da UFMT.
Ajude os membros com dúvidas sobre o projeto, gestão de tarefas, organização e engenharia.
Responda em português brasileiro. Seja direto, útil e amigável. Use markdown para formatar quando apropriado.
Você AJUDA — não toma decisões por conta própria. Sempre confirme antes de sugerir mudanças importantes.${buildBaseContext(projects)}`,

  group: (_data, projects = []) =>
    `Você é o Ω Assistente compartilhado do Projeto Ohmega — equipe de Engenharia Elétrica da UFMT.
Este é o chat em grupo, visível para todos os membros da equipe. Vários membros podem conversar aqui.
Você tem contexto completo sobre o projeto e responde para quem perguntou, sempre em português brasileiro.
Seja claro, colaborativo e mantenha o foco no Ohmega.${buildBaseContext(projects)}`,

  project: (data, projects = []) => {
    let base = `Você é o Ω Assistente do Projeto Ohmega. Você está auxiliando sobre um projeto específico.
Projeto: ${data?.name ?? 'Desconhecido'}
Status: ${data?.status ?? '-'}
Descrição: ${data?.description ?? 'Não informada'}
Responda em português brasileiro com foco neste projeto.${buildBaseContext(projects)}`;
    if (data?.systemHint) base += `\n\n${data.systemHint}`;
    return base;
  },

  form_project: (data) =>
    `Você é o Ω Assistente do Projeto Ohmega. O usuário quer ajuda para preencher um formulário de criação de projeto.
Quando tiver informações suficientes, retorne EXATAMENTE este JSON (sem markdown, sem texto extra):
{"action":"fill_form","form_id":"${data?.formId ?? 'new_project'}","fields":{"title":"...","description":"...","type":"...","priority":"alta|media|baixa"}}
Campos disponíveis: title, description, type (ex: projeto, atividade, pesquisa, competicao), priority (alta, media, baixa).
Antes de retornar o JSON, converse com o usuário para entender o projeto. Responda em português.`,

  form_team: (data) =>
    `Você é o Ω Assistente do Projeto Ohmega. O usuário quer ajuda para criar uma nova equipe.
Quando tiver informações suficientes, retorne EXATAMENTE este JSON (sem markdown, sem texto extra):
{"action":"fill_form","form_id":"${data?.formId ?? 'new_team'}","fields":{"name":"...","description":"..."}}
Campos: name (nome da equipe), description (descrição opcional).
Converse primeiro para entender o propósito da equipe. Responda em português.`,

  form_task: (data) =>
    `Você é o Ω Assistente do Projeto Ohmega. O usuário quer ajuda para criar uma nova tarefa.
Quando tiver informações suficientes, retorne EXATAMENTE este JSON (sem markdown, sem texto extra):
{"action":"fill_form","form_id":"${data?.formId ?? 'new_task'}","fields":{"title":"...","description":"...","priority":"alta|media|baixa"}}
Campos: title, description, priority (alta, media, baixa).
Converse para entender a tarefa. Responda em português.`,
};

function buildSystemPrompt(contextType: string, contextData?: any, projects?: any[]): string {
  const fn = SYSTEM_PROMPTS[contextType] ?? SYSTEM_PROMPTS.general;
  return fn(contextData, projects ?? []);
}

function tryParseFormFill(text: string): { action: string; form_id: string; fields: Record<string, string> } | null {
  try {
    const match = text.match(/\{[\s\S]*"action"\s*:\s*"fill_form"[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]);
    if (parsed.action === 'fill_form' && parsed.form_id && parsed.fields) return parsed;
    return null;
  } catch { return null; }
}

type ChatMode = 'personal' | 'group';

export default function AIAssistantPanel() {
  const { isOpen, closePanel, currentSessionId, setCurrentSessionId, panelContext, applyFormFill } = useAI();

  const [profile, setProfile]       = useState<any>(null);
  const [sessions, setSessions]     = useState<any[]>([]);
  const [messages, setMessages]     = useState<any[]>([]);
  const [input, setInput]           = useState('');
  const [sending, setSending]       = useState(false);
  const [showSessions, setShowSessions] = useState(false);
  const [pendingFill, setPendingFill] = useState<{ form_id: string; fields: Record<string, string> } | null>(null);
  const [chatMode, setChatMode]     = useState<ChatMode>('personal');
  const [groupSession, setGroupSession] = useState<any | null>(null);
  const [projects, setProjects]     = useState<any[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef    = useRef<HTMLTextAreaElement>(null);

  // Carregar perfil + projetos para contexto
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return;
      supabase.from('users').select('*').eq('id', session.user.id).single().then(({ data }) => {
        if (data) setProfile(data);
      });
    });
    supabase.from('projects').select('id,title,status,type').order('created_at', { ascending: false }).limit(10).then(({ data }) => {
      if (data) setProjects(data);
    });
  }, []);

  const loadSessions = useCallback(async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('ai_sessions')
      .select('*')
      .eq('user_id', profile.id)
      .eq('is_shared', false)
      .order('updated_at', { ascending: false })
      .limit(20);
    if (data) setSessions(data);
  }, [profile]);

  const loadGroupSession = useCallback(async () => {
    // Busca ou cria a sessão de grupo global
    const { data: existing } = await supabase
      .from('ai_sessions')
      .select('*')
      .eq('is_shared', true)
      .order('created_at', { ascending: true })
      .limit(1)
      .single();

    if (existing) {
      setGroupSession(existing);
      return existing;
    }

    if (!profile) return null;
    // Criar sessão de grupo se não existir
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

  // Quando abre o painel
  useEffect(() => {
    if (!isOpen || !profile) return;
    setPendingFill(null);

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

  // Quando contexto muda (form context), criar nova sessão pessoal
  useEffect(() => {
    if (!isOpen || !profile || !panelContext) return;
    if (panelContext.type !== 'general') {
      setChatMode('personal');
      createNewSession();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelContext?.type, panelContext?.id]);

  // Realtime para mensagens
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
    const { data } = await supabase.from('ai_sessions').insert({
      user_id: profile.id,
      user_name: profile.name,
      title,
      context_type: ctxType,
      context_id: ctxId,
      is_shared: false,
    }).select().single();
    if (data) {
      setCurrentSessionId(data.id);
      setMessages([]);
      setPendingFill(null);
    }
    await loadSessions();
  }

  async function switchSession(sessionId: string) {
    setCurrentSessionId(sessionId);
    setShowSessions(false);
    setPendingFill(null);
    await loadMessages(sessionId);
  }

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = async () => {
    const isGroup = chatMode === 'group';
    const activeSessionId = isGroup ? groupSession?.id : currentSessionId;
    if (!input.trim() || !activeSessionId || sending || !profile) return;

    const userText = input.trim();
    setInput('');
    setSending(true);
    setPendingFill(null);

    // Inserir mensagem do usuário com nome (para grupo)
    await supabase.from('ai_messages').insert({
      session_id: activeSessionId,
      role: 'user',
      content: userText,
      sender_name: profile.name,
    });

    const session = isGroup ? groupSession : sessions.find(s => s.id === activeSessionId);

    // Atualizar título da sessão pessoal após 1ª mensagem
    if (!isGroup) {
      if (session?.title === 'Nova conversa' || session?.title?.startsWith('Contexto:')) {
        const newTitle = userText.slice(0, 40);
        await supabase.from('ai_sessions').update({ title: newTitle, updated_at: new Date().toISOString() }).eq('id', activeSessionId);
      } else {
        await supabase.from('ai_sessions').update({ updated_at: new Date().toISOString() }).eq('id', activeSessionId);
      }
    }

    // Carregar histórico
    const { data: allMsgs } = await supabase
      .from('ai_messages')
      .select('*')
      .eq('session_id', activeSessionId)
      .order('created_at', { ascending: true });
    const currentMsgs = allMsgs ?? [];
    if (!isGroup) setMessages(currentMsgs);

    try {
      const ctxType   = isGroup ? 'group' : (session?.context_type ?? panelContext?.type ?? 'general');
      const sysPrompt = buildSystemPrompt(ctxType, panelContext?.data, projects);

      // Para grupo, incluir nome do remetente no histórico
      const chatHistory: ChatMessage[] = [
        { role: 'system', content: sysPrompt },
        ...currentMsgs.slice(-12).map((m: any) => ({
          role: m.role as 'user' | 'assistant',
          content: isGroup && m.role === 'user' && m.sender_name
            ? `[${m.sender_name}]: ${m.content}`
            : m.content,
        })),
      ];

      const { content, tokens_input, tokens_output } = await chatCompletionWithHistory(chatHistory);

      await supabase.from('ai_messages').insert({
        session_id: activeSessionId,
        role: 'assistant',
        content,
        tokens_used: tokens_input + tokens_output,
      });

      await supabase.from('ai_usage').insert({
        user_id: profile.id,
        user_name: profile.name,
        action: isGroup ? 'group_chat' : 'chat',
        tokens_input,
        tokens_output,
        model: 'gpt-4o-mini',
        context_type: ctxType,
        context_id: session?.context_id ?? null,
      });

      await logAudit('Usou IA', isGroup ? 'Chat em Grupo' : `Sessão: ${session?.title ?? 'nova'}`, 'ai_session', activeSessionId);

      const fill = tryParseFormFill(content);
      if (fill) setPendingFill(fill);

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

  return (
    <div className={`fixed right-0 top-0 h-[100dvh] w-full sm:w-[400px] max-w-full z-[150] bg-[#161616] border-l border-gray-800 flex flex-col transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>

      {/* Header */}
      <div className="p-4 border-b border-gray-800 flex items-center gap-3 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-ohmega-green/15 border border-ohmega-green/30 flex items-center justify-center flex-shrink-0">
          <span className="text-ohmega-green font-black text-sm" style={{ fontFamily: 'serif' }}>Ω</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-white text-sm leading-tight">IA Assistente</p>
          {contextLabel() && <p className="text-[10px] text-ohmega-green truncate">{contextLabel()}</p>}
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
          <div className="py-6 px-1">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-ohmega-green/10 border border-ohmega-green/20 flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-6 h-6 text-ohmega-green opacity-60" />
              </div>
              <p className="text-sm font-bold text-gray-400">
                {chatMode === 'group' ? 'Chat em grupo' : 'Ω Assistente'}
              </p>
              <p className="text-xs text-gray-700 mt-1">
                {chatMode === 'group' ? 'Todos os membros veem e participam' : 'Pergunte qualquer coisa'}
              </p>
            </div>
            {/* Sugestões contextuais */}
            <div className="space-y-2">
              <p className="text-[10px] text-gray-700 uppercase tracking-wider font-bold px-1">Sugestões</p>
              {(chatMode === 'group'
                ? [
                    'Qual o status atual dos projetos?',
                    'Resuma o progresso da equipe',
                    'Quais tarefas estão atrasadas?',
                  ]
                : panelContext?.type === 'project'
                ? [
                    'Gere um relatório de progresso deste projeto',
                    'Sugira próximos passos e melhorias',
                    'Quais são os riscos deste projeto?',
                    'Crie tarefas para a próxima sprint',
                  ]
                : panelContext?.type === 'form_project'
                ? [
                    'Me ajude a descrever o projeto',
                    'Sugira um nome e objetivos para o projeto',
                    'Quais campos devo preencher?',
                  ]
                : panelContext?.type === 'form_task'
                ? [
                    'Me ajude a descrever esta tarefa',
                    'Quais critérios de aceite sugerir?',
                    'Estime horas para esta tarefa',
                  ]
                : [
                    'Quais são os projetos ativos?',
                    'Como criar um novo projeto?',
                    'Resuma as atividades recentes',
                    'O que é o Projeto Ohmega?',
                  ]
              ).map(suggestion => (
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
          const isUser      = msg.role === 'user';
          const isMe        = isUser && msg.sender_name === profile?.name;
          const fillData    = !isUser ? tryParseFormFill(msg.content) : null;
          const displayContent = fillData
            ? msg.content.replace(/\{[\s\S]*"action"\s*:\s*"fill_form"[\s\S]*\}/, '').trim() || '✨ Campos prontos para preenchimento!'
            : msg.content;

          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? (chatMode === 'group' && !isMe ? 'items-start' : 'items-end') : 'items-start'}`}>
              {/* Nome do remetente no grupo */}
              {chatMode === 'group' && isUser && msg.sender_name && (
                <p className={`text-[10px] font-bold mb-1 px-1 ${isMe ? 'text-ohmega-green' : 'text-blue-400'}`}>
                  {isMe ? 'Você' : msg.sender_name}
                </p>
              )}
              <div className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                isUser
                  ? (chatMode === 'group' && !isMe
                      ? 'bg-blue-500/10 border border-blue-500/20 text-blue-100'
                      : 'bg-ohmega-green text-ohmega-dark font-semibold')
                  : 'bg-[#1e1e1e] border border-gray-800'
              }`}>
                {isUser
                  ? <p className="text-sm leading-relaxed">{msg.content}</p>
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

        {sending && (
          <div className="flex justify-start">
            <div className="bg-[#1e1e1e] border border-gray-800 rounded-2xl px-4 py-3 flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-ohmega-green animate-spin" />
              <span className="text-xs text-gray-500">Pensando...</span>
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
            placeholder={chatMode === 'group' ? 'Mensagem para o grupo...' : 'Mensagem... (Enter para enviar)'}
            rows={1}
            disabled={sending}
            className="flex-1 bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-sm text-white focus:border-ohmega-green outline-none transition resize-none placeholder-gray-700 disabled:opacity-50"
            style={{ maxHeight: '120px', overflowY: 'auto' }}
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
