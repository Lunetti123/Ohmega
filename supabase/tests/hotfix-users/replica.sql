-- Réplica mínima de produção para testar o hotfix de public.users.
--
-- O que é: papéis do Supabase, auth.uid() e auth.role(), auth.users, public.users, get_my_role(),
-- handle_new_user() com o trigger do Auth e as 6 políticas reais de users, como estavam em produção
-- em 02/12/2026 (retrato lido só com SELECT). Não é o Supabase inteiro.
-- Dados: todos fictícios (e-mails @exemplo.test).
-- Rode num Postgres 17 vazio (veja o README).

CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;

CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;

CREATE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(
    NULLIF(current_setting('request.jwt.claim.sub', true), ''),
    (NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;

CREATE FUNCTION auth.role() RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(
    NULLIF(current_setting('request.jwt.claim.role', true), ''),
    (NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  )::text
$$;

GRANT EXECUTE ON FUNCTION auth.uid(), auth.role() TO anon, authenticated, service_role;

CREATE TABLE auth.users (
  id uuid PRIMARY KEY,
  email text,
  raw_user_meta_data jsonb DEFAULT '{}'::jsonb
);

-- public.users como em produção: colunas, chaves e privilégios de tabela.
CREATE TABLE public.users (
  id uuid NOT NULL,
  name text,
  email text,
  role text DEFAULT 'public'::text,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  joined_project_at date,
  notif_push boolean DEFAULT false,
  notif_email boolean DEFAULT false,
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_id_fkey FOREIGN KEY (id) REFERENCES auth.users (id)
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE
  ON public.users TO anon, authenticated, service_role;

-- Funções antigas (sem search_path, executáveis por PUBLIC), como em produção.
CREATE FUNCTION public.get_my_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
AS $function$
  SELECT role FROM public.users WHERE id = auth.uid();
$function$;

CREATE FUNCTION public.handle_new_user()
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

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- As 6 políticas reais de public.users (cópia literal do retrato de produção).
CREATE POLICY insert_users ON public.users AS PERMISSIVE FOR INSERT TO public WITH CHECK (true);
CREATE POLICY select_users ON public.users AS PERMISSIVE FOR SELECT TO public USING ((auth.role() = 'authenticated'::text));
CREATE POLICY update_own_profile ON public.users AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = id));
CREATE POLICY "users: autenticados podem ler" ON public.users AS PERMISSIVE FOR SELECT TO public USING ((auth.role() = 'authenticated'::text));
CREATE POLICY "users: editar proprio perfil" ON public.users AS PERMISSIVE FOR UPDATE TO public USING ((id = auth.uid()));
CREATE POLICY users_update_role ON public.users AS PERMISSIVE FOR UPDATE TO public USING ((auth.role() = 'authenticated'::text)) WITH CHECK ((auth.role() = 'authenticated'::text));

-- Contas fictícias. O trigger cria o perfil de cada uma; depois ajustamos o cargo.
--   1 developer | 2 professora | 3 secretario | 4 membro | 5 membro | 6 pendente
--   7 admin | 8 secretario | 9 e 10 contas do Auth sem perfil
INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-000000000001', 'developer@exemplo.test'),
  ('00000000-0000-0000-0000-000000000002', 'professora@exemplo.test'),
  ('00000000-0000-0000-0000-000000000003', 'secretario@exemplo.test'),
  ('00000000-0000-0000-0000-000000000004', 'membro@exemplo.test'),
  ('00000000-0000-0000-0000-000000000005', 'membro2@exemplo.test'),
  ('00000000-0000-0000-0000-000000000006', 'pendente@exemplo.test'),
  ('00000000-0000-0000-0000-000000000007', 'admin@exemplo.test'),
  ('00000000-0000-0000-0000-000000000008', 'secretario2@exemplo.test'),
  ('00000000-0000-0000-0000-000000000009', 'nova@exemplo.test'),
  ('00000000-0000-0000-0000-000000000010', 'nova2@exemplo.test');

UPDATE public.users SET role = 'developer'  WHERE id = '00000000-0000-0000-0000-000000000001';
UPDATE public.users SET role = 'professora' WHERE id = '00000000-0000-0000-0000-000000000002';
UPDATE public.users SET role = 'secretario' WHERE id IN ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000008');
UPDATE public.users SET role = 'member'     WHERE id IN ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000005');
UPDATE public.users SET role = 'admin'      WHERE id = '00000000-0000-0000-0000-000000000007';
DELETE FROM public.users WHERE id IN ('00000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000010');
