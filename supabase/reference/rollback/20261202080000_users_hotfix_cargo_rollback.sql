-- ═══════════════════════════════════════════════════════════════════════════════
-- Rollback do hotfix de public.users (migrations/20261202080000_users_hotfix_cargo.sql)
--
-- ATENÇÃO: devolve a tabela ao estado de produção de 02/12/2026 ANTES do hotfix, ou seja,
-- COM o furo de segurança (qualquer conta logada muda o próprio cargo; anônimo escreve em users).
-- Use só se o hotfix quebrar uma tela e a correção não puder esperar.
--
-- Retrato de produção antes do hotfix (lido só com SELECT em 02/12/2026):
--   Privilégios de tabela em public.users (anon, authenticated, service_role e postgres):
--     DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE.
--   Políticas (todas PERMISSIVE, TO public):
--     insert_users                    INSERT  WITH CHECK (true)
--     select_users                    SELECT  USING (auth.role() = 'authenticated')
--     update_own_profile              UPDATE  USING (auth.uid() = id)
--     "users: autenticados podem ler" SELECT  USING (auth.role() = 'authenticated')
--     "users: editar proprio perfil"  UPDATE  USING (id = auth.uid())
--     users_update_role               UPDATE  USING e WITH CHECK (auth.role() = 'authenticated')
--   Trigger do Auth: on_auth_user_created (AFTER INSERT em auth.users) -> public.handle_new_user().
--   Sem triggers em public.users.
-- O hotfix só mexe em insert_users, users_update_role, nos privilégios de anon e no trigger novo.
-- ═══════════════════════════════════════════════════════════════════════════════

BEGIN;

DROP TRIGGER IF EXISTS guard_users_role ON public.users;
DROP FUNCTION IF EXISTS public.guard_users_role();

DROP POLICY IF EXISTS "users: admin altera cargo" ON public.users;
DROP POLICY IF EXISTS "users: criar proprio perfil" ON public.users;
DROP POLICY IF EXISTS users_update_role ON public.users;
DROP POLICY IF EXISTS insert_users ON public.users;

CREATE POLICY users_update_role ON public.users AS PERMISSIVE FOR UPDATE TO public
  USING ((auth.role() = 'authenticated'::text))
  WITH CHECK ((auth.role() = 'authenticated'::text));

CREATE POLICY insert_users ON public.users AS PERMISSIVE FOR INSERT TO public
  WITH CHECK (true);

GRANT INSERT, UPDATE, DELETE ON public.users TO anon;

COMMIT;
