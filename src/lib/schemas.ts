import { z } from 'zod';

// ─── Comunicados ──────────────────────────────────────────────────────────────
export const comunicadoSchema = z.object({
  title: z
    .string()
    .min(3, 'O título precisa ter pelo menos 3 caracteres.')
    .max(100, 'O título não pode ter mais de 100 caracteres.'),
  body: z
    .string()
    .min(5, 'O comunicado precisa ter pelo menos 5 caracteres.')
    .max(3000, 'O comunicado está muito longo (máx. 3000 caracteres).'),
  type: z.string(),
  is_pinned: z.boolean(),
});

export type ComunicadoForm = z.infer<typeof comunicadoSchema>;

// ─── Projetos ─────────────────────────────────────────────────────────────────
export const projetoSchema = z.object({
  title: z
    .string()
    .min(2, 'O nome do projeto precisa ter pelo menos 2 caracteres.')
    .max(100, 'O nome do projeto não pode ter mais de 100 caracteres.'),
  description: z.string().max(500, 'A descrição está muito longa (máx. 500 caracteres).'),
  type: z.string().min(1, 'Selecione o tipo do projeto.'),
  status: z.string(),
  priority: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  estimated_hours: z.string(),
  cover_color: z.string(),
  reviewer_id: z.string(),
  reviewer_name: z.string(),
});

export type ProjetoForm = z.infer<typeof projetoSchema>;

// ─── Agenda / Evento ──────────────────────────────────────────────────────────
export const eventoSchema = z.object({
  title: z
    .string()
    .min(2, 'O título do evento precisa ter pelo menos 2 caracteres.')
    .max(100, 'O título não pode ter mais de 100 caracteres.'),
  description: z.string().max(500, 'A descrição está muito longa (máx. 500 caracteres).'),
  event_date: z.string().min(1, 'A data do evento é obrigatória.'),
  start_time: z.string(),
  end_time: z.string(),
  event_type: z.string(),
  custom_emoji: z.string(),
  custom_color: z.string(),
  recurrence_type: z.string(),
  recurrence_end_date: z.string(),
  location: z.string().max(200, 'O local está muito longo (máx. 200 caracteres).'),
  priority: z.string(),
  status: z.string(),
  selectedMembers: z.array(z.string()),
  notify_1w: z.boolean(),
  notify_1d: z.boolean(),
});

export type EventoForm = z.infer<typeof eventoSchema>;

// ─── Almoxarifado / Item de Inventário ────────────────────────────────────────
export const inventarioSchema = z.object({
  name: z
    .string()
    .min(2, 'O nome precisa ter pelo menos 2 caracteres.')
    .max(100, 'O nome não pode ter mais de 100 caracteres.'),
  description: z.string().max(500, 'A descrição está muito longa (máx. 500 caracteres).'),
  quantity: z.coerce
    .number()
    .min(0, 'A quantidade não pode ser negativa.')
    .max(99999, 'Quantidade muito alta.'),
  location: z.string().max(200, 'O local está muito longo (máx. 200 caracteres).'),
  state: z.string().min(1, 'Selecione o estado do item.'),
});

export type InventarioForm = z.infer<typeof inventarioSchema>;

// ─── Equipes (Membros) ────────────────────────────────────────────────────────
export const equipeSchema = z.object({
  name: z
    .string()
    .min(2, 'O nome da equipe precisa ter pelo menos 2 caracteres.')
    .max(60, 'O nome da equipe não pode ter mais de 60 caracteres.'),
  description: z.string().max(300, 'A descrição está muito longa (máx. 300 caracteres).'),
  color: z.string().min(1, 'Selecione uma cor.'),
});

export type EquipeForm = z.infer<typeof equipeSchema>;

// ─── Helper ───────────────────────────────────────────────────────────────────
/** Retorna a primeira mensagem de erro de um ZodError, ou null se válido. */
export function getFirstZodError(schema: z.ZodTypeAny, data: unknown): string | null {
  const result = schema.safeParse(data);
  if (result.success) return null;
  return result.error.issues[0]?.message ?? 'Dados inválidos.';
}
