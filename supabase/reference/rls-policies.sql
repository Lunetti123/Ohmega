-- ═══════════════════════════════════════════════════════════════════════════════
-- OBSOLETO desde 02/12/2026. Não use este arquivo como fonte da verdade.
-- O schema e as políticas reais de produção estão em supabase/migrations/: a baseline
-- 20261201000000 e o hotfix 20261202080000. Este arquivo não bate com produção: das 35
-- políticas daqui, 33 existiam e as de users tinham outra definição. Fica só como histórico.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════
-- RLS (Row Level Security) — Ohmega
-- Execute este SQL no Supabase > SQL Editor
-- Pode rodar múltiplas vezes sem erro (DROP IF EXISTS em cada policy)
-- ═══════════════════════════════════════════════════════════════════

-- ── 1. HABILITAR RLS NAS TABELAS ────────────────────────────────────

ALTER TABLE projects          ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_tasks     ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members   ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE comunicados       ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log         ENABLE ROW LEVEL SECURITY;
ALTER TABLE events            ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_members     ENABLE ROW LEVEL SECURITY;
ALTER TABLE users             ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams             ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members      ENABLE ROW LEVEL SECURITY;


-- ── 2. FUNÇÃO HELPER: pega o role do usuário autenticado ─────────────

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;


-- ── 3. POLÍTICAS — users ─────────────────────────────────────────────

DROP POLICY IF EXISTS "insert_users"                     ON users;
DROP POLICY IF EXISTS "select_users"                     ON users;
DROP POLICY IF EXISTS "update_own_profile"               ON users;
DROP POLICY IF EXISTS "users_update_role"                ON users;
DROP POLICY IF EXISTS "users: autenticados podem ler"    ON users;
DROP POLICY IF EXISTS "users: criar proprio perfil"      ON users;
DROP POLICY IF EXISTS "users: editar proprio perfil"     ON users;
DROP POLICY IF EXISTS "users: admin altera cargo"        ON users;

CREATE POLICY "users: autenticados podem ler"
  ON users FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "users: criar proprio perfil"
  ON users FOR INSERT TO authenticated
  WITH CHECK (id = (select auth.uid()) AND role = 'public');

CREATE POLICY "users: editar proprio perfil"
  ON users FOR UPDATE TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()) AND role IS NOT DISTINCT FROM get_my_role());

CREATE POLICY "users: admin altera cargo"
  ON users FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'developer', 'professora', 'secretario'))
  WITH CHECK (get_my_role() IN ('admin', 'developer', 'professora', 'secretario'));


-- ── 4. POLÍTICAS — comunicados ───────────────────────────────────────

DROP POLICY IF EXISTS "comunicados: membros podem ler"  ON comunicados;
DROP POLICY IF EXISTS "comunicados: admin pode criar"   ON comunicados;
DROP POLICY IF EXISTS "comunicados: admin pode editar"  ON comunicados;
DROP POLICY IF EXISTS "comunicados: admin pode excluir" ON comunicados;

CREATE POLICY "comunicados: membros podem ler"
  ON comunicados FOR SELECT
  USING (auth.role() = 'authenticated' AND get_my_role() != 'public');

CREATE POLICY "comunicados: admin pode criar"
  ON comunicados FOR INSERT
  WITH CHECK (get_my_role() IN ('admin', 'developer', 'secretario', 'professora'));

CREATE POLICY "comunicados: admin pode editar"
  ON comunicados FOR UPDATE
  USING (get_my_role() IN ('admin', 'developer', 'secretario', 'professora'));

CREATE POLICY "comunicados: admin pode excluir"
  ON comunicados FOR DELETE
  USING (created_by = auth.uid() OR get_my_role() IN ('admin', 'developer'));


-- ── 5. POLÍTICAS — projects ──────────────────────────────────────────

DROP POLICY IF EXISTS "projects: membros podem ler"      ON projects;
DROP POLICY IF EXISTS "projects: membros podem criar"    ON projects;
DROP POLICY IF EXISTS "projects: admin/dev edita qualquer" ON projects;
DROP POLICY IF EXISTS "projects: excluir proprio ou admin" ON projects;

CREATE POLICY "projects: membros podem ler"
  ON projects FOR SELECT
  USING (auth.role() = 'authenticated' AND get_my_role() != 'public');

CREATE POLICY "projects: membros podem criar"
  ON projects FOR INSERT
  WITH CHECK (get_my_role() IN ('admin', 'developer', 'member', 'secretario', 'professora'));

CREATE POLICY "projects: admin/dev edita qualquer"
  ON projects FOR UPDATE
  USING (get_my_role() IN ('admin', 'developer', 'secretario', 'professora'));

CREATE POLICY "projects: excluir proprio ou admin"
  ON projects FOR DELETE
  USING (created_by = auth.uid() OR get_my_role() IN ('admin', 'developer'));


-- ── 6. POLÍTICAS — project_tasks ─────────────────────────────────────

DROP POLICY IF EXISTS "project_tasks: membros podem ler"   ON project_tasks;
DROP POLICY IF EXISTS "project_tasks: membros podem criar" ON project_tasks;
DROP POLICY IF EXISTS "project_tasks: membros podem editar" ON project_tasks;
DROP POLICY IF EXISTS "project_tasks: admin pode excluir"  ON project_tasks;

CREATE POLICY "project_tasks: membros podem ler"
  ON project_tasks FOR SELECT
  USING (auth.role() = 'authenticated' AND get_my_role() != 'public');

CREATE POLICY "project_tasks: membros podem criar"
  ON project_tasks FOR INSERT
  WITH CHECK (get_my_role() IN ('admin', 'developer', 'member', 'secretario', 'professora'));

CREATE POLICY "project_tasks: membros podem editar"
  ON project_tasks FOR UPDATE
  USING (get_my_role() IN ('admin', 'developer', 'member', 'secretario', 'professora'));

CREATE POLICY "project_tasks: admin pode excluir"
  ON project_tasks FOR DELETE
  USING (get_my_role() IN ('admin', 'developer'));


-- ── 7. POLÍTICAS — project_members ───────────────────────────────────

DROP POLICY IF EXISTS "project_members: membros podem ler"    ON project_members;
DROP POLICY IF EXISTS "project_members: admin pode gerenciar" ON project_members;

CREATE POLICY "project_members: membros podem ler"
  ON project_members FOR SELECT
  USING (auth.role() = 'authenticated' AND get_my_role() != 'public');

CREATE POLICY "project_members: admin pode gerenciar"
  ON project_members FOR ALL
  USING (get_my_role() IN ('admin', 'developer', 'secretario', 'professora'));


-- ── 8. POLÍTICAS — inventory_items ───────────────────────────────────

DROP POLICY IF EXISTS "inventory_items: membros podem ler"   ON inventory_items;
DROP POLICY IF EXISTS "inventory_items: membros podem criar" ON inventory_items;
DROP POLICY IF EXISTS "inventory_items: membros podem editar" ON inventory_items;
DROP POLICY IF EXISTS "inventory_items: admin pode excluir"  ON inventory_items;

CREATE POLICY "inventory_items: membros podem ler"
  ON inventory_items FOR SELECT
  USING (auth.role() = 'authenticated' AND get_my_role() != 'public');

CREATE POLICY "inventory_items: membros podem criar"
  ON inventory_items FOR INSERT
  WITH CHECK (get_my_role() IN ('admin', 'developer', 'member', 'secretario', 'professora'));

CREATE POLICY "inventory_items: membros podem editar"
  ON inventory_items FOR UPDATE
  USING (get_my_role() IN ('admin', 'developer', 'member', 'secretario', 'professora'));

CREATE POLICY "inventory_items: admin pode excluir"
  ON inventory_items FOR DELETE
  USING (get_my_role() IN ('admin', 'developer', 'secretario'));


-- ── 9. POLÍTICAS — audit_log ─────────────────────────────────────────

DROP POLICY IF EXISTS "audit: membros podem ler"        ON audit_log;
DROP POLICY IF EXISTS "audit: autenticados podem inserir" ON audit_log;

CREATE POLICY "audit: membros podem ler"
  ON audit_log FOR SELECT
  USING (auth.role() = 'authenticated' AND get_my_role() != 'public');

CREATE POLICY "audit: autenticados podem inserir"
  ON audit_log FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');


-- ── 10. POLÍTICAS — events ───────────────────────────────────────────

DROP POLICY IF EXISTS "events: membros podem ler"            ON events;
DROP POLICY IF EXISTS "events: membros podem criar"          ON events;
DROP POLICY IF EXISTS "events: criador ou admin pode editar" ON events;
DROP POLICY IF EXISTS "events: criador ou admin pode excluir" ON events;

CREATE POLICY "events: membros podem ler"
  ON events FOR SELECT
  USING (auth.role() = 'authenticated' AND get_my_role() != 'public');

CREATE POLICY "events: membros podem criar"
  ON events FOR INSERT
  WITH CHECK (get_my_role() IN ('admin', 'developer', 'member', 'secretario', 'professora'));

CREATE POLICY "events: criador ou admin pode editar"
  ON events FOR UPDATE
  USING (created_by = auth.uid() OR get_my_role() IN ('admin', 'developer', 'secretario', 'professora'));

CREATE POLICY "events: criador ou admin pode excluir"
  ON events FOR DELETE
  USING (created_by = auth.uid() OR get_my_role() IN ('admin', 'developer'));


-- ── 11. POLÍTICAS — event_members ────────────────────────────────────

DROP POLICY IF EXISTS "event_members: membros podem ler"    ON event_members;
DROP POLICY IF EXISTS "event_members: autenticados inserir" ON event_members;
DROP POLICY IF EXISTS "event_members: admin pode excluir"   ON event_members;

CREATE POLICY "event_members: membros podem ler"
  ON event_members FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "event_members: autenticados inserir"
  ON event_members FOR INSERT
  WITH CHECK (get_my_role() IN ('admin', 'developer', 'member', 'secretario', 'professora'));

CREATE POLICY "event_members: admin pode excluir"
  ON event_members FOR DELETE
  USING (get_my_role() IN ('admin', 'developer'));


-- ── 12. POLÍTICAS — teams / team_members ─────────────────────────────

DROP POLICY IF EXISTS "teams: membros podem ler"        ON teams;
DROP POLICY IF EXISTS "teams: admin pode gerenciar"     ON teams;
DROP POLICY IF EXISTS "team_members: membros podem ler" ON team_members;
DROP POLICY IF EXISTS "team_members: admin pode gerenciar" ON team_members;

CREATE POLICY "teams: membros podem ler"
  ON teams FOR SELECT
  USING (auth.role() = 'authenticated' AND get_my_role() != 'public');

CREATE POLICY "teams: admin pode gerenciar"
  ON teams FOR ALL
  USING (get_my_role() IN ('admin', 'developer', 'secretario', 'professora'));

CREATE POLICY "team_members: membros podem ler"
  ON team_members FOR SELECT
  USING (auth.role() = 'authenticated' AND get_my_role() != 'public');

CREATE POLICY "team_members: admin pode gerenciar"
  ON team_members FOR ALL
  USING (get_my_role() IN ('admin', 'developer', 'secretario', 'professora'));


-- ── FIM ──────────────────────────────────────────────────────────────
-- Pode rodar novamente a qualquer momento sem conflito.
