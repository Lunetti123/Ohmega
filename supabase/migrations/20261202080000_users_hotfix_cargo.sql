-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega — Hotfix de segurança da tabela public.users (02/12/2026)
--
-- Fecha dois furos que existem hoje em produção:
--   1. Qualquer conta logada, mesmo pendente, muda o próprio cargo ou o de qualquer pessoa
--      (políticas users_update_role, update_own_profile e "users: editar proprio perfil").
--   2. Visitante anônimo (anon) escreve em users (política insert_users e privilégios de tabela).
--
-- O que NÃO muda: leitura de users, as outras tabelas, get_my_role() e handle_new_user(),
-- o trigger on_auth_user_created, a edição do próprio perfil (nome, avatar, notificações).
--
-- Regra de cargos (espelha a tela de Membros, src/pages/Membros.tsx):
--   - Só admin, developer, professora e secretario mudam o cargo de outra pessoa.
--   - Ninguém muda o próprio cargo pela API.
--   - Secretário não cria nem mexe em developer, professora e admin.
--   - O cargo novo precisa ser um dos seis do sistema (public, member, secretario, professora, admin,
--     developer): NULL e cargo inexistente são recusados, porque a coluna role não tem CHECK.
--   - Perfil novo criado pela API nasce pendente ('public').
--   - Sem auth.uid() (SQL Editor, service_role, trigger do Auth) a guarda libera.
--
-- Rollback: supabase/reference/rollback/20261202080000_users_hotfix_cargo_rollback.sql
-- Testes:   supabase/tests/hotfix-users/
-- ═══════════════════════════════════════════════════════════════════════════════

BEGIN;

-- 0. Conferência: aborta se o banco não é o esperado.
DO $$
BEGIN
  IF to_regclass('public.users') IS NULL THEN
    RAISE EXCEPTION 'public.users não existe: hotfix abortado.';
  END IF;
  IF to_regprocedure('public.get_my_role()') IS NULL THEN
    RAISE EXCEPTION 'public.get_my_role() não existe: hotfix abortado.';
  END IF;
END
$$;

-- 1. Guarda de cargo por trigger. Vale mesmo que sobre alguma política permissiva.
CREATE OR REPLACE FUNCTION public.guard_users_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor_id   uuid := auth.uid();
  actor_role text;
BEGIN
  -- UPDATE que não troca o cargo: nada a conferir.
  IF TG_OP = 'UPDATE' AND NEW.role IS NOT DISTINCT FROM OLD.role THEN
    RETURN NEW;
  END IF;

  -- Sem auth.uid(): SQL Editor, service_role, migrations e o trigger do Auth (cadastro).
  -- O visitante anônimo também cai aqui, mas perde INSERT, UPDATE e DELETE no REVOKE abaixo.
  IF actor_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Cargo vazio ou fora dos seis cargos do sistema não entra (a coluna não tem CHECK).
  -- Ao criar ou renomear cargos, atualize esta lista.
  IF NEW.role IS NULL OR NEW.role NOT IN ('public', 'member', 'secretario', 'professora', 'admin', 'developer') THEN
    RAISE EXCEPTION 'Cargo inválido.' USING ERRCODE = '22023';
  END IF;

  SELECT role INTO actor_role FROM public.users WHERE id = actor_id;

  IF TG_OP = 'INSERT' THEN
    -- Perfil novo nasce pendente. Só a equipe cria com outro cargo.
    IF NEW.role IS DISTINCT FROM 'public'
       AND (actor_role IS NULL OR actor_role NOT IN ('admin', 'developer', 'professora', 'secretario')) THEN
      RAISE EXCEPTION 'Perfil novo só pode ser criado como pendente.' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE que troca o cargo.
  IF OLD.id = actor_id THEN
    RAISE EXCEPTION 'Você não pode alterar o próprio cargo.' USING ERRCODE = '42501';
  END IF;

  IF actor_role IS NULL OR actor_role NOT IN ('admin', 'developer', 'professora', 'secretario') THEN
    RAISE EXCEPTION 'Sem permissão para alterar cargos.' USING ERRCODE = '42501';
  END IF;

  IF actor_role = 'secretario'
     AND (NEW.role IN ('developer', 'professora', 'admin') OR OLD.role IN ('developer', 'professora', 'admin')) THEN
    RAISE EXCEPTION 'Secretário não altera cargos de liderança.' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_users_role() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_users_role ON public.users;
CREATE TRIGGER guard_users_role
  BEFORE INSERT OR UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.guard_users_role();

-- 2. Anônimo não escreve em users.
REVOKE INSERT, UPDATE, DELETE ON public.users FROM anon;

-- 3. Troca as duas políticas largas por versões estreitas (nomes iguais aos de supabase/reference/rls-policies.sql).
DROP POLICY IF EXISTS users_update_role ON public.users;
DROP POLICY IF EXISTS "users: admin altera cargo" ON public.users;
CREATE POLICY "users: admin altera cargo" ON public.users
  FOR UPDATE TO authenticated
  USING      ((SELECT public.get_my_role()) IN ('admin', 'developer', 'professora', 'secretario'))
  WITH CHECK ((SELECT public.get_my_role()) IN ('admin', 'developer', 'professora', 'secretario'));

DROP POLICY IF EXISTS insert_users ON public.users;
DROP POLICY IF EXISTS "users: criar proprio perfil" ON public.users;
CREATE POLICY "users: criar proprio perfil" ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (id = (SELECT auth.uid()) AND role = 'public');

COMMIT;
