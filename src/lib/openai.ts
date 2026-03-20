const OPENAI_KEY = import.meta.env.VITE_OPENAI_API_KEY as string;
const MODEL = 'gpt-4o-mini';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function chatCompletionWithHistory(
  messages: ChatMessage[],
  maxTokens = 1200,
): Promise<{ content: string; tokens_input: number; tokens_output: number }> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.7,
      max_tokens: maxTokens,
    }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message ?? 'Erro na API OpenAI');
  }
  const data = await res.json();
  return {
    content: data.choices[0].message.content as string,
    tokens_input: data.usage?.prompt_tokens ?? 0,
    tokens_output: data.usage?.completion_tokens ?? 0,
  };
}

async function chatCompletion(systemPrompt: string, userPrompt: string): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 1200,
    }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message ?? 'Erro na API OpenAI');
  }
  const data = await res.json();
  return data.choices[0].message.content as string;
}

export async function generateProjectReport(project: any, tasks: any[], members: any[]): Promise<string> {
  const sys = `Você é um assistente técnico do Projeto Ohmega, equipe de engenharia elétrica da UFMT.
Escreva em português brasileiro, tom profissional mas acessível. Use markdown.`;

  const user = `Gere um relatório de progresso para o projeto abaixo:

**Projeto:** ${project.title}
**Tipo:** ${project.type}
**Status:** ${project.status}
**Prioridade:** ${project.priority}
**Descrição:** ${project.description || 'Não informada'}
**Início:** ${project.start_date || 'Não definido'} | **Fim previsto:** ${project.end_date || 'Não definido'}
**Horas estimadas:** ${project.estimated_hours ?? '?'} | **Horas registradas:** ${project.actual_hours ?? 0}

**Membros (${members.length}):** ${members.map((m: any) => `${m.user_name} (${m.role})`).join(', ') || 'Nenhum'}

**Tarefas:**
${tasks.map((t: any) => `- [${t.status}] ${t.title} — ${t.assigned_to_name ?? 'Sem responsável'} (prioridade: ${t.priority})`).join('\n') || '- Nenhuma tarefa cadastrada'}

Inclua: resumo executivo, progresso geral, principais conquistas, pontos de atenção, e próximos passos sugeridos.`;

  return chatCompletion(sys, user);
}

export async function suggestImprovements(project: any, tasks: any[]): Promise<string> {
  const sys = `Você é um consultor técnico de projetos de engenharia elétrica. Responda em português, seja direto e prático.`;

  const user = `Analise este projeto e sugira melhorias:

**Projeto:** ${project.title} (${project.type})
**Descrição:** ${project.description || 'Não informada'}
**Status:** ${project.status} | **Prioridade:** ${project.priority}
**Tarefas:** ${tasks.map((t: any) => `${t.title} [${t.status}]`).join(', ') || 'Nenhuma'}

Dê 3-5 sugestões práticas e objetivas para melhorar o projeto.`;

  return chatCompletion(sys, user);
}

export async function chatAssistant(projectContext: string, question: string): Promise<string> {
  const sys = `Você é o assistente do Projeto Ohmega (UFMT Engenharia Elétrica).
Contexto do projeto: ${projectContext}
Responda perguntas sobre o projeto de forma clara e útil, em português.`;

  return chatCompletion(sys, question);
}
