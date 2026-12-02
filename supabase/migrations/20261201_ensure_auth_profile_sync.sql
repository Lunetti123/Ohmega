-- ═══════════════════════════════════════════════════════════════════════════════
-- Ohmega — Auth <-> Profile sync, search_path hardening & users RLS security fix
--
-- 1. Hardens public.handle_new_user() & public.get_my_role() (search_path + revokes)
-- 2. Syncs confirmed auth.users missing from public.users
-- 3. Replaces permissive users INSERT/UPDATE policies to prevent privilege escalation
-- ═══════════════════════════════════════════════════════════════════════════════

-- 1. Trigger function: auto-create/sync public.users row when auth.users is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  derived_name text;
BEGIN
  derived_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Membro'
  );

  INSERT INTO public.users (id, email, name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    derived_name,
    NEW.raw_user_meta_data->>'avatar_url',
    'public'
  )
  ON CONFLICT (id) DO UPDATE
    SET email = COALESCE(NULLIF(EXCLUDED.email, ''), public.users.email),
        name  = CASE
                  WHEN public.users.name IS NULL OR public.users.name = '' OR public.users.name = 'Usuário Sem Nome'
                    THEN EXCLUDED.name
                  ELSE public.users.name
                END;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 2. Harden get_my_role() search_path and revoke anon access
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;

-- 3. Backfill confirmed auth.users that do not have a public.users profile yet
INSERT INTO public.users (id, email, name, role)
SELECT
  au.id,
  COALESCE(au.email, ''),
  COALESCE(
    NULLIF(trim(au.raw_user_meta_data->>'full_name'), ''),
    NULLIF(trim(au.raw_user_meta_data->>'name'), ''),
    NULLIF(split_part(COALESCE(au.email, ''), '@', 1), ''),
    'Membro'
  ),
  'public'
FROM auth.users au
LEFT JOIN public.users pu ON pu.id = au.id
WHERE pu.id IS NULL
  AND au.email_confirmed_at IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- 4. Tighten RLS policies on public.users (prevent self-role escalation)
DROP POLICY IF EXISTS "insert_users" ON public.users;
DROP POLICY IF EXISTS "select_users" ON public.users;
DROP POLICY IF EXISTS "update_own_profile" ON public.users;
DROP POLICY IF EXISTS "users_update_role" ON public.users;
DROP POLICY IF EXISTS "users: autenticados podem ler" ON public.users;
DROP POLICY IF EXISTS "users: criar proprio perfil" ON public.users;
DROP POLICY IF EXISTS "users: editar proprio perfil" ON public.users;
DROP POLICY IF EXISTS "users: admin altera cargo" ON public.users;

CREATE POLICY "users: autenticados podem ler"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "users: criar proprio perfil"
  ON public.users
  FOR INSERT
  TO authenticated
  WITH CHECK (id = (select auth.uid()) AND role = 'public');

CREATE POLICY "users: editar proprio perfil"
  ON public.users
  FOR UPDATE
  TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()) AND role IS NOT DISTINCT FROM get_my_role());

CREATE POLICY "users: admin altera cargo"
  ON public.users
  FOR UPDATE
  TO authenticated
  USING (get_my_role() IN ('admin', 'developer', 'professora', 'secretario'))
  WITH CHECK (get_my_role() IN ('admin', 'developer', 'professora', 'secretario'));
