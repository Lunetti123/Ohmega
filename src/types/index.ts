// ─── Tipos centrais do Ohmega ──────────────────────────────────────────────────

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: 'developer' | 'professora' | 'secretario' | 'admin' | 'member' | 'public';
  avatar_url: string | null;
  joined_project_at: string | null;
  notif_push: boolean;
  notif_email: boolean;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  location: string | null;
  state: 'disponivel' | 'em_uso' | 'danificado' | 'descartado';
  category: string | null;
  created_by: string;
  created_at: string;
  updated_at: string | null;
}

export interface Project {
  id: string;
  title: string;
  description: string | null;
  type: string;
  status: 'ativo' | 'pausado' | 'concluido' | 'cancelado';
  priority: string | null;
  start_date: string | null;
  end_date: string | null;
  estimated_hours: number | null;
  cover_color: string | null;
  reviewer_id: string | null;
  reviewer_name: string | null;
  created_by: string;
  created_by_name: string;
  created_at: string;
}

export interface ProjectTask {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: 'pendente' | 'em_andamento' | 'revisao' | 'concluida';
  priority: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  assigned_cargo: string | null;
  estimated_hours: number | null;
  due_date: string | null;
  task_type: string;
  checklist: { id: string; text: string; done: boolean }[];
  created_at: string;
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  user_name?: string;
  role: string;
}

export interface Team {
  id: string;
  name: string;
  description: string | null;
  color: string;
  created_by: string;
  created_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  sub_role: string | null;
  sub_role_description: string | null;
}

export interface OhmegaEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  event_type: string;
  custom_emoji: string | null;
  custom_color: string | null;
  recurrence_type: string;
  recurrence_end_date: string | null;
  location: string | null;
  priority: string;
  status: string;
  created_by: string;
  created_by_name: string;
  created_at: string;
  // Campos virtuais para project events
  _isProject?: boolean;
  _projectId?: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  user_name: string;
  action: string;
  details: string | null;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
}
