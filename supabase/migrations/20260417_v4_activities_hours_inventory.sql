-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega v4.0 — Migration: Diário de Atividades + Gestão de Horas
--
-- Novas tabelas:
--   project_activities — feed/diário de atividades por projeto
--   hour_logs          — registro de carga horária por membro/projeto
--   inventory_photos   — fotos de itens do almoxarifado
--   inventory_loans    — empréstimos de itens do almoxarifado
-- ═══════════════════════════════════════════════════════════════════════════════

-- ─── 1. project_activities ────────────────────────────────────────────────────
-- Diário/timeline do projeto: posts com texto, fotos, tags, horas
CREATE TABLE IF NOT EXISTS public.project_activities (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id),
  user_name       text,
  title           text NOT NULL,
  content         text,                              -- markdown
  activity_type   text NOT NULL DEFAULT 'geral',     -- reuniao, montagem, pesquisa, teste, decisao, firmware, geral
  hours_spent     numeric(5,1) DEFAULT 0,            -- carga horária desta atividade
  activity_date   date NOT NULL DEFAULT CURRENT_DATE,
  photos          text[] DEFAULT '{}',               -- URLs das fotos (Supabase Storage)
  tags            text[] DEFAULT '{}',               -- tags livres
  pinned          boolean DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz
);

ALTER TABLE public.project_activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "act_select" ON public.project_activities;
CREATE POLICY "act_select" ON public.project_activities FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "act_insert" ON public.project_activities;
CREATE POLICY "act_insert" ON public.project_activities FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "act_update" ON public.project_activities;
CREATE POLICY "act_update" ON public.project_activities FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "act_delete" ON public.project_activities;
CREATE POLICY "act_delete" ON public.project_activities FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_activities_project ON public.project_activities(project_id, activity_date DESC);

-- ─── 2. hour_logs ────────────────────────────────────────────────────────────
-- Registro de horas manuais ou estimativas automáticas
CREATE TABLE IF NOT EXISTS public.hour_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES auth.users(id),
  user_name       text,
  project_id      uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  hours           numeric(5,1) NOT NULL DEFAULT 0,
  description     text,
  log_date        date NOT NULL DEFAULT CURRENT_DATE,
  source          text NOT NULL DEFAULT 'manual',    -- manual, activity, task, auto_estimated
  source_id       uuid,                              -- ID da atividade/tarefa que gerou este log
  auto_estimated  boolean DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.hour_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "hours_select" ON public.hour_logs;
CREATE POLICY "hours_select" ON public.hour_logs FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "hours_insert" ON public.hour_logs;
CREATE POLICY "hours_insert" ON public.hour_logs FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "hours_update" ON public.hour_logs;
CREATE POLICY "hours_update" ON public.hour_logs FOR UPDATE TO authenticated USING (true);

DROP POLICY IF EXISTS "hours_delete" ON public.hour_logs;
CREATE POLICY "hours_delete" ON public.hour_logs FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_hours_user ON public.hour_logs(user_id, log_date DESC);
CREATE INDEX IF NOT EXISTS idx_hours_project ON public.hour_logs(project_id, log_date DESC);

-- ─── 3. inventory_items — colunas extras ─────────────────────────────────────
-- Foto e controle de empréstimo
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS photo_url text;
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS borrowed_by uuid REFERENCES auth.users(id);
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS borrowed_at timestamptz;
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS missing boolean DEFAULT false;
ALTER TABLE public.inventory_items ADD COLUMN IF NOT EXISTS missing_note text;

-- ─── 4. inventory_loans (histórico de movimentações) ─────────────────────────
CREATE TABLE IF NOT EXISTS public.inventory_loans (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id         uuid NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id),
  user_name       text,
  action          text NOT NULL,                     -- emprestimo, devolucao, sumiu, encontrado
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.inventory_loans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "loans_select" ON public.inventory_loans;
CREATE POLICY "loans_select" ON public.inventory_loans FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "loans_insert" ON public.inventory_loans;
CREATE POLICY "loans_insert" ON public.inventory_loans FOR INSERT TO authenticated WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_loans_item ON public.inventory_loans(item_id, created_at DESC);
