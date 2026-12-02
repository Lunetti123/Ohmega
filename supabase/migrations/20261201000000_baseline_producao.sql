-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega — Baseline do schema de produção (projeto ohmega_site, Postgres 17)
--
-- Retrato do banco de produção em 02/12/2026, ANTES do hotfix de public.users
-- (20261202080000_users_hotfix_cargo.sql, que vem logo depois e muda só users).
-- Gerado por leitura do catálogo do Postgres (só SELECT) e conferido contra produção.
--
-- Em produção esta baseline JÁ ESTÁ APLICADA: tudo foi aplicado à mão pelo SQL Editor. Não rode
-- em produção. A tabela de migrations de lá está vazia; para o `supabase db push` funcionar,
-- marque esta e a do hotfix como aplicadas:
--   supabase migration repair --status applied 20261201000000 20261202080000
-- Em banco novo (supabase start, supabase db reset, CI) ela cria o schema inteiro.
--
-- O que tem aqui: 23 tabelas de public (as 8 que nunca estiveram no repositório e project_reports,
-- vazia e sem uso), chaves, índices, as 2 funções antigas (get_my_role e handle_new_user, sem
-- search_path: o passo "Funções" corrige), o gatilho do Auth, RLS ligada, as 94 políticas de public
-- (muitas legadas e permissivas: a limpeza vem em migrations próprias), os 2 buckets públicos e as
-- 7 políticas de storage.objects. Não tem dados.
-- As tabelas ai_* ainda existem aqui; removê-las é uma migration à parte, só depois de exportar.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── 1. Tabelas de public ─────────────────────────────────────────────────────────

CREATE TABLE public.ai_messages (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  session_id uuid NOT NULL,
  role text NOT NULL,
  content text NOT NULL,
  tokens_used integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  sender_name text
);

CREATE TABLE public.ai_sessions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  user_name text NOT NULL,
  title text DEFAULT 'Nova conversa'::text NOT NULL,
  context_type text DEFAULT 'general'::text NOT NULL,
  context_id text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  is_shared boolean DEFAULT false
);

CREATE TABLE public.ai_usage (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  user_name text NOT NULL,
  action text NOT NULL,
  tokens_input integer DEFAULT 0,
  tokens_output integer DEFAULT 0,
  model text DEFAULT 'gpt-4o-mini'::text,
  context_type text DEFAULT 'general'::text,
  context_id text,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.audit_log (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid,
  user_name text,
  action text NOT NULL,
  details text,
  entity_type text,
  entity_id text,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.comunicados (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text NOT NULL,
  body text,
  type text DEFAULT 'info'::text,
  is_pinned boolean DEFAULT false,
  created_by uuid,
  created_by_name text,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.event_members (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  event_id uuid,
  user_id uuid,
  completed boolean DEFAULT false,
  completed_at timestamp with time zone,
  completed_by_name text,
  assigned_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text NOT NULL,
  description text,
  event_date date NOT NULL,
  start_time time without time zone,
  end_time time without time zone,
  event_type text DEFAULT 'geral'::text,
  created_by uuid,
  created_by_name text,
  created_at timestamp with time zone DEFAULT now(),
  custom_emoji text,
  custom_color text,
  recurrence_type text DEFAULT 'none'::text,
  recurrence_end_date date,
  location text,
  priority text DEFAULT 'media'::text,
  status text DEFAULT 'pendente'::text,
  notify_1week boolean DEFAULT false,
  notify_1day boolean DEFAULT false
);

CREATE TABLE public.hour_logs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  user_name text,
  project_id uuid,
  hours numeric(5,1) DEFAULT 0 NOT NULL,
  description text,
  log_date date DEFAULT CURRENT_DATE NOT NULL,
  source text DEFAULT 'manual'::text NOT NULL,
  source_id uuid,
  auto_estimated boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.inventory_items (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  name text NOT NULL,
  category text,
  total_quantity integer DEFAULT 1,
  available_quantity integer DEFAULT 1,
  location text,
  created_at timestamp with time zone DEFAULT now(),
  state text DEFAULT 'disponivel'::text,
  created_by uuid,
  updated_at timestamp with time zone DEFAULT now(),
  description text,
  quantity integer DEFAULT 0,
  photo_url text,
  borrowed_by uuid,
  borrowed_at timestamp with time zone,
  missing boolean DEFAULT false,
  missing_note text
);

CREATE TABLE public.inventory_loans (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  item_id uuid NOT NULL,
  user_id uuid NOT NULL,
  user_name text,
  action text NOT NULL,
  notes text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.project_activities (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  user_id uuid NOT NULL,
  user_name text,
  title text NOT NULL,
  content text,
  activity_type text DEFAULT 'geral'::text NOT NULL,
  hours_spent numeric(5,1) DEFAULT 0,
  activity_date date DEFAULT CURRENT_DATE NOT NULL,
  photos text[] DEFAULT '{}'::text[],
  tags text[] DEFAULT '{}'::text[],
  pinned boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone,
  participant_users jsonb DEFAULT '[]'::jsonb
);

CREATE TABLE public.project_ai_reports (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid NOT NULL,
  report_type text DEFAULT 'geral'::text NOT NULL,
  level text DEFAULT 'normal'::text,
  title text NOT NULL,
  content text NOT NULL,
  tokens_used integer DEFAULT 0,
  created_by uuid NOT NULL,
  created_by_name text NOT NULL,
  is_bookmarked boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.project_comments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid,
  user_id uuid,
  user_name text,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.project_files (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid,
  name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  uploaded_by uuid,
  uploaded_by_name text,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.project_members (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid,
  user_id uuid,
  role text DEFAULT 'membro'::text,
  hours_logged numeric DEFAULT 0,
  joined_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.project_reports (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid,
  content text NOT NULL,
  is_ai_generated boolean DEFAULT false,
  created_by uuid,
  created_by_name text,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.project_tasks (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  project_id uuid,
  title text NOT NULL,
  description text,
  status text DEFAULT 'pendente'::text,
  priority text DEFAULT 'media'::text,
  assigned_to uuid,
  assigned_to_name text,
  estimated_hours numeric,
  actual_hours numeric DEFAULT 0,
  due_date date,
  created_at timestamp with time zone DEFAULT now(),
  checklist jsonb DEFAULT '[]'::jsonb,
  task_type text DEFAULT 'tarefa'::text,
  assigned_cargo text,
  assigned_users jsonb DEFAULT '[]'::jsonb
);

CREATE TABLE public.projects (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title text NOT NULL,
  description text,
  type text DEFAULT 'projeto'::text,
  status text DEFAULT 'ativo'::text,
  priority text DEFAULT 'media'::text,
  start_date date,
  end_date date,
  estimated_hours numeric,
  actual_hours numeric DEFAULT 0,
  cover_color text DEFAULT '#00FFA3'::text,
  created_by uuid,
  created_by_name text,
  created_at timestamp with time zone DEFAULT now(),
  reviewer_id uuid,
  reviewer_name text
);

CREATE TABLE public.push_subscriptions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.team_members (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  team_id uuid,
  user_id uuid,
  sub_role text,
  sub_role_description text,
  joined_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.team_roles (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  name text NOT NULL,
  description text,
  color text DEFAULT '#00FFA3'::text,
  created_by uuid,
  created_by_name text,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.teams (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  name text NOT NULL,
  description text,
  color text DEFAULT '#00FFA3'::text,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.users (
  id uuid NOT NULL,
  name text,
  email text,
  role text DEFAULT 'public'::text,
  avatar_url text,
  created_at timestamp with time zone DEFAULT now(),
  joined_project_at date,
  notif_push boolean DEFAULT false,
  notif_email boolean DEFAULT false
);

-- ── 2. Chaves primárias, unicidade e checagens ───────────────────────────────────

ALTER TABLE ONLY public.ai_messages ADD CONSTRAINT ai_messages_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.ai_messages ADD CONSTRAINT ai_messages_role_check CHECK ((role = ANY (ARRAY['user'::text, 'assistant'::text])));
ALTER TABLE ONLY public.ai_sessions ADD CONSTRAINT ai_sessions_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.ai_usage ADD CONSTRAINT ai_usage_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.audit_log ADD CONSTRAINT audit_log_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.comunicados ADD CONSTRAINT announcements_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.event_members ADD CONSTRAINT event_members_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.event_members ADD CONSTRAINT event_members_event_id_user_id_key UNIQUE (event_id, user_id);
ALTER TABLE ONLY public.events ADD CONSTRAINT events_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.hour_logs ADD CONSTRAINT hour_logs_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.inventory_items ADD CONSTRAINT inventory_items_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.inventory_loans ADD CONSTRAINT inventory_loans_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.project_activities ADD CONSTRAINT project_activities_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.project_ai_reports ADD CONSTRAINT project_ai_reports_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.project_comments ADD CONSTRAINT project_comments_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.project_files ADD CONSTRAINT project_files_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.project_members ADD CONSTRAINT project_members_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.project_members ADD CONSTRAINT project_members_project_id_user_id_key UNIQUE (project_id, user_id);
ALTER TABLE ONLY public.project_reports ADD CONSTRAINT project_reports_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.project_tasks ADD CONSTRAINT project_tasks_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.projects ADD CONSTRAINT projects_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.push_subscriptions ADD CONSTRAINT push_subscriptions_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.push_subscriptions ADD CONSTRAINT push_subscriptions_endpoint_key UNIQUE (endpoint);
ALTER TABLE ONLY public.team_members ADD CONSTRAINT team_members_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.team_members ADD CONSTRAINT team_members_team_id_user_id_key UNIQUE (team_id, user_id);
ALTER TABLE ONLY public.team_roles ADD CONSTRAINT team_roles_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.team_roles ADD CONSTRAINT team_roles_name_key UNIQUE (name);
ALTER TABLE ONLY public.teams ADD CONSTRAINT teams_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.users ADD CONSTRAINT users_pkey PRIMARY KEY (id);

-- ── 3. Chaves estrangeiras ───────────────────────────────────────────────────────

ALTER TABLE ONLY public.ai_messages ADD CONSTRAINT ai_messages_session_id_fkey FOREIGN KEY (session_id) REFERENCES ai_sessions(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.ai_sessions ADD CONSTRAINT ai_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.audit_log ADD CONSTRAINT audit_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE ONLY public.comunicados ADD CONSTRAINT announcements_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id);
ALTER TABLE ONLY public.event_members ADD CONSTRAINT event_members_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.event_members ADD CONSTRAINT event_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.events ADD CONSTRAINT events_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id);
ALTER TABLE ONLY public.hour_logs ADD CONSTRAINT hour_logs_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL;
ALTER TABLE ONLY public.hour_logs ADD CONSTRAINT hour_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);
ALTER TABLE ONLY public.inventory_items ADD CONSTRAINT inventory_items_borrowed_by_fkey FOREIGN KEY (borrowed_by) REFERENCES auth.users(id);
ALTER TABLE ONLY public.inventory_items ADD CONSTRAINT inventory_items_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE ONLY public.inventory_loans ADD CONSTRAINT inventory_loans_item_id_fkey FOREIGN KEY (item_id) REFERENCES inventory_items(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.inventory_loans ADD CONSTRAINT inventory_loans_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);
ALTER TABLE ONLY public.project_activities ADD CONSTRAINT project_activities_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.project_activities ADD CONSTRAINT project_activities_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);
ALTER TABLE ONLY public.project_ai_reports ADD CONSTRAINT project_ai_reports_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.project_comments ADD CONSTRAINT project_comments_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.project_comments ADD CONSTRAINT project_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE ONLY public.project_files ADD CONSTRAINT project_files_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.project_files ADD CONSTRAINT project_files_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES users(id);
ALTER TABLE ONLY public.project_members ADD CONSTRAINT project_members_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.project_members ADD CONSTRAINT project_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.project_reports ADD CONSTRAINT project_reports_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id);
ALTER TABLE ONLY public.project_reports ADD CONSTRAINT project_reports_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.project_tasks ADD CONSTRAINT project_tasks_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES users(id);
ALTER TABLE ONLY public.project_tasks ADD CONSTRAINT project_tasks_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.projects ADD CONSTRAINT projects_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id);
ALTER TABLE ONLY public.push_subscriptions ADD CONSTRAINT push_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.team_members ADD CONSTRAINT team_members_team_id_fkey FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.team_members ADD CONSTRAINT team_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.team_roles ADD CONSTRAINT team_roles_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE ONLY public.teams ADD CONSTRAINT teams_created_by_fkey FOREIGN KEY (created_by) REFERENCES users(id);
ALTER TABLE ONLY public.users ADD CONSTRAINT users_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id);

-- ── 4. Índices ───────────────────────────────────────────────────────────────────

CREATE INDEX idx_activities_project ON public.project_activities USING btree (project_id, activity_date DESC);
CREATE INDEX idx_hours_project ON public.hour_logs USING btree (project_id, log_date DESC);
CREATE INDEX idx_hours_user ON public.hour_logs USING btree (user_id, log_date DESC);
CREATE INDEX idx_loans_item ON public.inventory_loans USING btree (item_id, created_at DESC);

-- ── 5. Funções (versões antigas, sem search_path; o passo "Funções" corrige) ─────

CREATE OR REPLACE FUNCTION public.get_my_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
AS $function$
  SELECT role FROM public.users WHERE id = auth.uid();
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  INSERT INTO public.users (id, name, email, avatar_url)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'Usuário Sem Nome'),
    new.email,
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$function$;

-- ── 6. Gatilho do Auth: cria o perfil em public.users quando nasce uma conta ─────

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── 7. RLS ligada em todas as tabelas ────────────────────────────────────────────

ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comunicados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hour_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_ai_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- ── 8. Políticas de public ───────────────────────────────────────────────────────

CREATE POLICY ai_messages_own ON public.ai_messages AS PERMISSIVE FOR ALL TO public
  USING ((session_id IN ( SELECT ai_sessions.id
   FROM ai_sessions
  WHERE (ai_sessions.user_id = auth.uid()))));
CREATE POLICY ai_messages_shared_read ON public.ai_messages AS PERMISSIVE FOR SELECT TO public
  USING (((session_id IN ( SELECT ai_sessions.id
   FROM ai_sessions
  WHERE (ai_sessions.is_shared = true))) AND (auth.role() = 'authenticated'::text)));
CREATE POLICY ai_messages_shared_write ON public.ai_messages AS PERMISSIVE FOR INSERT TO public
  WITH CHECK (((session_id IN ( SELECT ai_sessions.id
   FROM ai_sessions
  WHERE (ai_sessions.is_shared = true))) AND (auth.role() = 'authenticated'::text)));
CREATE POLICY ai_sessions_own ON public.ai_sessions AS PERMISSIVE FOR ALL TO public
  USING ((auth.uid() = user_id));
CREATE POLICY ai_sessions_shared_read ON public.ai_sessions AS PERMISSIVE FOR SELECT TO public
  USING (((is_shared = true) AND (auth.role() = 'authenticated'::text)));
CREATE POLICY ai_usage_insert ON public.ai_usage AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((auth.uid() = user_id));
CREATE POLICY ai_usage_select ON public.ai_usage AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY "audit: autenticados podem inserir" ON public.audit_log AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY "audit: membros podem ler" ON public.audit_log AS PERMISSIVE FOR SELECT TO public
  USING (((auth.role() = 'authenticated'::text) AND (get_my_role() <> 'public'::text)));
CREATE POLICY insert_audit ON public.audit_log AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY select_audit ON public.audit_log AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY "comunicados: admin pode criar" ON public.comunicados AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "comunicados: admin pode editar" ON public.comunicados AS PERMISSIVE FOR UPDATE TO public
  USING ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "comunicados: admin pode excluir" ON public.comunicados AS PERMISSIVE FOR DELETE TO public
  USING (((created_by = auth.uid()) OR (get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text]))));
CREATE POLICY "comunicados: membros podem ler" ON public.comunicados AS PERMISSIVE FOR SELECT TO public
  USING (((auth.role() = 'authenticated'::text) AND (get_my_role() <> 'public'::text)));
CREATE POLICY comunicados_all ON public.comunicados AS PERMISSIVE FOR ALL TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY delete_announcements ON public.comunicados AS PERMISSIVE FOR DELETE TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY insert_announcements ON public.comunicados AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY select_announcements ON public.comunicados AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY update_announcements ON public.comunicados AS PERMISSIVE FOR UPDATE TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY delete_event_members ON public.event_members AS PERMISSIVE FOR DELETE TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY "event_members: admin pode excluir" ON public.event_members AS PERMISSIVE FOR DELETE TO public
  USING ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text])));
CREATE POLICY "event_members: autenticados inserir" ON public.event_members AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'member'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "event_members: membros podem ler" ON public.event_members AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY insert_event_members ON public.event_members AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY select_event_members ON public.event_members AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY update_event_members ON public.event_members AS PERMISSIVE FOR UPDATE TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY delete_own_events ON public.events AS PERMISSIVE FOR DELETE TO public
  USING ((auth.uid() = created_by));
CREATE POLICY "events: criador ou admin pode editar" ON public.events AS PERMISSIVE FOR UPDATE TO public
  USING (((created_by = auth.uid()) OR (get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'secretario'::text, 'professora'::text]))));
CREATE POLICY "events: criador ou admin pode excluir" ON public.events AS PERMISSIVE FOR DELETE TO public
  USING (((created_by = auth.uid()) OR (get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text]))));
CREATE POLICY "events: membros podem criar" ON public.events AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'member'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "events: membros podem ler" ON public.events AS PERMISSIVE FOR SELECT TO public
  USING (((auth.role() = 'authenticated'::text) AND (get_my_role() <> 'public'::text)));
CREATE POLICY insert_events ON public.events AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY select_events ON public.events AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY update_own_events ON public.events AS PERMISSIVE FOR UPDATE TO public
  USING ((auth.uid() = created_by));
CREATE POLICY hours_delete ON public.hour_logs AS PERMISSIVE FOR DELETE TO authenticated
  USING (true);
CREATE POLICY hours_insert ON public.hour_logs AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY hours_select ON public.hour_logs AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);
CREATE POLICY hours_update ON public.hour_logs AS PERMISSIVE FOR UPDATE TO authenticated
  USING (true);
CREATE POLICY "Leitura livre para logados" ON public.inventory_items AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY "Todos podem ver itens do inventário" ON public.inventory_items AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);
CREATE POLICY "Usuários autenticados podem adicionar itens" ON public.inventory_items AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY "Usuários autenticados podem editar itens" ON public.inventory_items AS PERMISSIVE FOR UPDATE TO authenticated
  USING (true);
CREATE POLICY "Usuários autenticados podem remover itens" ON public.inventory_items AS PERMISSIVE FOR DELETE TO authenticated
  USING (true);
CREATE POLICY inventory_all ON public.inventory_items AS PERMISSIVE FOR ALL TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY "inventory_items: admin pode excluir" ON public.inventory_items AS PERMISSIVE FOR DELETE TO public
  USING ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'secretario'::text])));
CREATE POLICY "inventory_items: membros podem criar" ON public.inventory_items AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'member'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "inventory_items: membros podem editar" ON public.inventory_items AS PERMISSIVE FOR UPDATE TO public
  USING ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'member'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "inventory_items: membros podem ler" ON public.inventory_items AS PERMISSIVE FOR SELECT TO public
  USING (((auth.role() = 'authenticated'::text) AND (get_my_role() <> 'public'::text)));
CREATE POLICY loans_insert ON public.inventory_loans AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY loans_select ON public.inventory_loans AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);
CREATE POLICY act_delete ON public.project_activities AS PERMISSIVE FOR DELETE TO authenticated
  USING (true);
CREATE POLICY act_insert ON public.project_activities AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY act_select ON public.project_activities AS PERMISSIVE FOR SELECT TO authenticated
  USING (true);
CREATE POLICY act_update ON public.project_activities AS PERMISSIVE FOR UPDATE TO authenticated
  USING (true);
CREATE POLICY project_ai_reports_all ON public.project_ai_reports AS PERMISSIVE FOR ALL TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY all_project_comments ON public.project_comments AS PERMISSIVE FOR ALL TO public
  USING ((auth.role() = 'authenticated'::text))
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY all_project_files ON public.project_files AS PERMISSIVE FOR ALL TO public
  USING ((auth.role() = 'authenticated'::text))
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY all_project_members ON public.project_members AS PERMISSIVE FOR ALL TO public
  USING ((auth.role() = 'authenticated'::text))
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY "project_members: admin pode gerenciar" ON public.project_members AS PERMISSIVE FOR ALL TO public
  USING ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "project_members: membros podem ler" ON public.project_members AS PERMISSIVE FOR SELECT TO public
  USING (((auth.role() = 'authenticated'::text) AND (get_my_role() <> 'public'::text)));
CREATE POLICY all_project_reports ON public.project_reports AS PERMISSIVE FOR ALL TO public
  USING ((auth.role() = 'authenticated'::text))
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY all_project_tasks ON public.project_tasks AS PERMISSIVE FOR ALL TO public
  USING ((auth.role() = 'authenticated'::text))
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY "project_tasks: admin pode excluir" ON public.project_tasks AS PERMISSIVE FOR DELETE TO public
  USING ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text])));
CREATE POLICY "project_tasks: membros podem criar" ON public.project_tasks AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'member'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "project_tasks: membros podem editar" ON public.project_tasks AS PERMISSIVE FOR UPDATE TO public
  USING ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'member'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "project_tasks: membros podem ler" ON public.project_tasks AS PERMISSIVE FOR SELECT TO public
  USING (((auth.role() = 'authenticated'::text) AND (get_my_role() <> 'public'::text)));
CREATE POLICY all_projects ON public.projects AS PERMISSIVE FOR ALL TO public
  USING ((auth.role() = 'authenticated'::text))
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY "projects: admin/dev edita qualquer" ON public.projects AS PERMISSIVE FOR UPDATE TO public
  USING ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "projects: excluir proprio ou admin" ON public.projects AS PERMISSIVE FOR DELETE TO public
  USING (((created_by = auth.uid()) OR (get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text]))));
CREATE POLICY "projects: membros podem criar" ON public.projects AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'member'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "projects: membros podem ler" ON public.projects AS PERMISSIVE FOR SELECT TO public
  USING (((auth.role() = 'authenticated'::text) AND (get_my_role() <> 'public'::text)));
CREATE POLICY push_own ON public.push_subscriptions AS PERMISSIVE FOR ALL TO public
  USING ((auth.uid() = user_id));
CREATE POLICY delete_team_members ON public.team_members AS PERMISSIVE FOR DELETE TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY insert_team_members ON public.team_members AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY select_team_members ON public.team_members AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY "team_members: admin pode gerenciar" ON public.team_members AS PERMISSIVE FOR ALL TO public
  USING ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "team_members: membros podem ler" ON public.team_members AS PERMISSIVE FOR SELECT TO public
  USING (((auth.role() = 'authenticated'::text) AND (get_my_role() <> 'public'::text)));
CREATE POLICY update_team_members ON public.team_members AS PERMISSIVE FOR UPDATE TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY team_roles_delete ON public.team_roles AS PERMISSIVE FOR DELETE TO public
  USING ((EXISTS ( SELECT 1
   FROM users
  WHERE ((users.id = auth.uid()) AND (users.role = ANY (ARRAY['developer'::text, 'professora'::text]))))));
CREATE POLICY team_roles_insert ON public.team_roles AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((EXISTS ( SELECT 1
   FROM users
  WHERE ((users.id = auth.uid()) AND (users.role = ANY (ARRAY['developer'::text, 'professora'::text, 'secretario'::text]))))));
CREATE POLICY team_roles_select ON public.team_roles AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY delete_teams ON public.teams AS PERMISSIVE FOR DELETE TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY insert_teams ON public.teams AS PERMISSIVE FOR INSERT TO public
  WITH CHECK ((auth.role() = 'authenticated'::text));
CREATE POLICY select_teams ON public.teams AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY "teams: admin pode gerenciar" ON public.teams AS PERMISSIVE FOR ALL TO public
  USING ((get_my_role() = ANY (ARRAY['admin'::text, 'developer'::text, 'secretario'::text, 'professora'::text])));
CREATE POLICY "teams: membros podem ler" ON public.teams AS PERMISSIVE FOR SELECT TO public
  USING (((auth.role() = 'authenticated'::text) AND (get_my_role() <> 'public'::text)));
CREATE POLICY update_teams ON public.teams AS PERMISSIVE FOR UPDATE TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY select_users ON public.users AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY update_own_profile ON public.users AS PERMISSIVE FOR UPDATE TO public
  USING ((auth.uid() = id));
CREATE POLICY "users: autenticados podem ler" ON public.users AS PERMISSIVE FOR SELECT TO public
  USING ((auth.role() = 'authenticated'::text));
CREATE POLICY "users: editar proprio perfil" ON public.users AS PERMISSIVE FOR UPDATE TO public
  USING ((id = auth.uid()));

-- Políticas de users como estavam antes do hotfix: o hotfix troca users_update_role e insert_users.
CREATE POLICY insert_users ON public.users AS PERMISSIVE FOR INSERT TO public
  WITH CHECK (true);
CREATE POLICY users_update_role ON public.users AS PERMISSIVE FOR UPDATE TO public
  USING ((auth.role() = 'authenticated'::text))
  WITH CHECK ((auth.role() = 'authenticated'::text));

-- ── 9. Storage: buckets públicos e políticas de storage.objects ──────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('avatars', 'avatars', true, NULL, NULL) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('project-files', 'project-files', true, NULL, NULL) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Leitura pública de avatares" ON storage.objects AS PERMISSIVE FOR SELECT TO public
  USING ((bucket_id = 'avatars'::text));
CREATE POLICY "Permitir deletar arquivos" ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated
  USING (((bucket_id = 'project-files'::text) AND (auth.uid() = owner)));
CREATE POLICY "Permitir modificar arquivos" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated
  USING (((bucket_id = 'project-files'::text) AND (auth.uid() = owner)));
CREATE POLICY "Permitir uploap para autenticados em project-files" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK ((bucket_id = 'project-files'::text));
CREATE POLICY "Permitir visualizar imagens project-files" ON storage.objects AS PERMISSIVE FOR SELECT TO public
  USING ((bucket_id = 'project-files'::text));
CREATE POLICY "Upload liberado para autenticados" ON storage.objects AS PERMISSIVE FOR INSERT TO public
  WITH CHECK (((bucket_id = 'avatars'::text) AND (auth.role() = 'authenticated'::text)));
CREATE POLICY "Usuário pode atualizar sua imagem" ON storage.objects AS PERMISSIVE FOR UPDATE TO public
  USING (((bucket_id = 'avatars'::text) AND (auth.role() = 'authenticated'::text)));
