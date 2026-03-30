import emailjs from '@emailjs/browser';

const SERVICE_ID  = import.meta.env.VITE_EMAILJS_SERVICE_ID  as string;
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string;
const PUBLIC_KEY  = import.meta.env.VITE_EMAILJS_PUBLIC_KEY  as string;

export function isEmailConfigured(): boolean {
  return !!(SERVICE_ID && TEMPLATE_ID && PUBLIC_KEY);
}

interface EmailParams {
  to_email: string;
  to_name: string;
  subject: string;
  message: string;
  action_url?: string;
  action_label?: string;
}

/**
 * Envia um email via EmailJS.
 * Retorna true em caso de sucesso, false se não configurado ou se falhar.
 */
export async function sendEmail(params: EmailParams): Promise<boolean> {
  if (!isEmailConfigured()) return false;

  try {
    await emailjs.send(
      SERVICE_ID,
      TEMPLATE_ID,
      {
        to_email:     params.to_email,
        to_name:      params.to_name,
        subject:      params.subject,
        message:      params.message,
        action_url:   params.action_url  || 'https://ohmega.vercel.app/dashboard',
        action_label: params.action_label || 'Acessar o Ohmega',
        from_name:    'Ohmega — UFMT',
        reply_to:     'nao-responda@ohmega.app',
      },
      PUBLIC_KEY,
    );
    return true;
  } catch (e) {
    if (import.meta.env.DEV) console.error('[Ohmega] Falha ao enviar email:', e);
    return false;
  }
}

/** Email de boas-vindas ao ativar notificações */
export async function sendWelcomeEmail(toEmail: string, toName: string): Promise<boolean> {
  return sendEmail({
    to_email:     toEmail,
    to_name:      toName,
    subject:      '🔔 Notificações por e-mail ativadas — Ohmega',
    message:      `Olá, ${toName}!\n\nSuas notificações por e-mail foram ativadas com sucesso no sistema Ohmega da UFMT. A partir de agora você vai receber avisos sobre novos comunicados e tarefas atribuídas a você.`,
    action_url:   'https://ohmega.vercel.app/dashboard',
    action_label: 'Ir para o Dashboard',
  });
}

/** Email de novo comunicado — enviado para todos com notif_email = true */
export async function sendComunicadoEmail(
  toEmail: string,
  toName: string,
  comunicadoTitle: string,
  comunicadoBody: string,
  autorName: string,
): Promise<boolean> {
  return sendEmail({
    to_email:     toEmail,
    to_name:      toName,
    subject:      `📢 Novo comunicado: ${comunicadoTitle} — Ohmega`,
    message:      `Olá, ${toName}!\n\n${autorName} publicou um novo comunicado:\n\n"${comunicadoTitle}"\n\n${comunicadoBody.slice(0, 300)}${comunicadoBody.length > 300 ? '...' : ''}`,
    action_url:   'https://ohmega.vercel.app/comunicados',
    action_label: 'Ver comunicado completo',
  });
}

/** Email de tarefa atribuída */
export async function sendTaskAssignedEmail(
  toEmail: string,
  toName: string,
  taskTitle: string,
  projectTitle: string,
  projectId: string,
  dueDate?: string,
): Promise<boolean> {
  const dueLine = dueDate
    ? `\nPrazo: ${new Date(dueDate + 'T00:00:00').toLocaleDateString('pt-BR')}`
    : '';

  return sendEmail({
    to_email:     toEmail,
    to_name:      toName,
    subject:      `✅ Nova tarefa atribuída: ${taskTitle} — Ohmega`,
    message:      `Olá, ${toName}!\n\nUma nova tarefa foi atribuída a você no projeto "${projectTitle}":\n\n"${taskTitle}"${dueLine}\n\nAcesse o sistema para ver os detalhes.`,
    action_url:   `https://ohmega.vercel.app/projetos/${projectId}`,
    action_label: 'Ver projeto',
  });
}
