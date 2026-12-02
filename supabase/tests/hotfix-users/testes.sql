-- Testes do hotfix de public.users. Rode DEPOIS do replica.sql.
--
--   psql -v ON_ERROR_STOP=1 -v fase=antes  -f testes.sql   confere que a réplica reproduz o furo de produção
--   psql -v ON_ERROR_STOP=1 -v fase=depois -f testes.sql   confere o comportamento com o hotfix aplicado
--   Acrescente -v verbose=1 para listar também os casos que passaram.
--
-- Cada caso roda como um tipo de conta (JWT simulado mais SET ROLE) dentro de uma subtransação que é
-- sempre desfeita: nada persiste entre os casos. Termina com erro se algum caso falhar.

\if :{?fase}
\else
  \set fase depois
\endif
\if :{?verbose}
\else
  \set verbose 0
\endif

SELECT set_config('t.fase', :'fase', false) AS _f, set_config('t.verbose', :'verbose', false) AS _v \gset

CREATE SCHEMA IF NOT EXISTS t;

-- UUIDs fictícios: 1 developer, 2 professora, 3 e 8 secretario, 4 e 5 membro, 6 pendente, 7 admin,
-- 9 e 10 contas do Auth sem perfil.
CREATE OR REPLACE FUNCTION t.u(n int) RETURNS uuid
LANGUAGE sql IMMUTABLE AS $$ SELECT ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;

CREATE OR REPLACE FUNCTION t.set_role(alvo int, novo text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT format('UPDATE public.users SET role = %L WHERE id = %L', novo, t.u(alvo))
$$;

CREATE OR REPLACE FUNCTION t.ins(quem int, cargo text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT format('INSERT INTO public.users (id, email, name, role) VALUES (%L, %L, %L, %L)',
                t.u(quem), 'conta' || quem || '@exemplo.test', 'Conta ' || quem, cargo)
$$;

CREATE OR REPLACE FUNCTION t.upsert_proprio(quem int, cargo text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT format('INSERT INTO public.users (id, email, name, role) VALUES (%L, %L, %L, %L) '
                'ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id, email = EXCLUDED.email, name = EXCLUDED.name, role = EXCLUDED.role '
                'RETURNING *',
                t.u(quem), 'conta' || quem || '@exemplo.test', 'Conta ' || quem, cargo)
$$;

-- Executa stmt como um tipo de conta e devolve 'ok (n)', '0 linhas' ou 'erro: mensagem'. Sempre desfaz.
-- papel: 'authenticated', 'anon', 'service_role' ou 'postgres' (SQL Editor: sem JWT e sem SET ROLE).
CREATE OR REPLACE FUNCTION t.run(uid uuid, papel text, stmt text) RETURNS text
LANGUAGE plpgsql AS $$
DECLARE
  res text;
  n   bigint;
BEGIN
  BEGIN
    IF papel = 'postgres' THEN
      PERFORM set_config('request.jwt.claims', '', true);
    ELSE
      PERFORM set_config('request.jwt.claims', json_build_object('sub', uid, 'role', papel)::text, true);
      EXECUTE format('SET LOCAL ROLE %I', papel);
    END IF;
    BEGIN
      EXECUTE stmt;
      GET DIAGNOSTICS n = ROW_COUNT;
      res := CASE WHEN n = 0 THEN '0 linhas' ELSE 'ok (' || n || ')' END;
    EXCEPTION WHEN OTHERS THEN
      res := 'erro: ' || SQLERRM;
    END;
    RAISE EXCEPTION 'desfazer' USING ERRCODE = 'P0001';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    NULL;
  END;
  RETURN res;
END
$$;

CREATE TEMP TABLE casos (n int, titulo text, ator uuid, papel text, sql text, antes text, depois text);

INSERT INTO casos (n, titulo, ator, papel, sql, antes, depois) VALUES
-- Os furos de produção
( 1, 'pendente se promove a developer',                  t.u(6),  'authenticated', t.set_role(6, 'developer'), 'ok%', 'erro%'),
( 2, 'membro se promove a admin',                        t.u(4),  'authenticated', t.set_role(4, 'admin'),     'ok%', 'erro%'),
( 3, 'membro promove outra pessoa a developer',          t.u(4),  'authenticated', t.set_role(5, 'developer'), 'ok%', '0 linhas'),
( 4, 'pendente edita o nome de outra pessoa',            t.u(6),  'authenticated', format('UPDATE public.users SET name = %L WHERE id = %L', 'x', t.u(4)), 'ok%', '0 linhas'),
( 5, 'conta nova cria o próprio perfil como developer',  t.u(9),  'authenticated', t.ins(9, 'developer'),      'ok%', 'erro%'),
( 6, 'conta nova cria o próprio perfil como pendente',   t.u(9),  'authenticated', t.ins(9, 'public'),         'ok%', 'ok%'),
( 7, 'conta nova cria o perfil de outra conta',          t.u(9),  'authenticated', t.ins(10, 'public'),        'ok%', 'erro%'),
-- Secretário (mesma regra da tela de Membros)
( 8, 'secretário aprova pendente como membro',           t.u(3),  'authenticated', t.set_role(6, 'member'),     'ok%', 'ok%'),
( 9, 'secretário rebaixa membro para pendente',          t.u(3),  'authenticated', t.set_role(4, 'public'),     'ok%', 'ok%'),
(10, 'secretário promove membro a secretário',           t.u(3),  'authenticated', t.set_role(4, 'secretario'), 'ok%', 'ok%'),
(11, 'secretário tenta promover a developer',            t.u(3),  'authenticated', t.set_role(4, 'developer'),  'ok%', 'erro%'),
(12, 'secretário tenta promover a professora',           t.u(3),  'authenticated', t.set_role(4, 'professora'), 'ok%', 'erro%'),
(13, 'secretário tenta promover a admin',                t.u(3),  'authenticated', t.set_role(4, 'admin'),      'ok%', 'erro%'),
(14, 'secretário tenta rebaixar um developer',           t.u(3),  'authenticated', t.set_role(1, 'member'),     'ok%', 'erro%'),
(15, 'secretário muda o próprio cargo',                  t.u(3),  'authenticated', t.set_role(3, 'member'),     'ok%', 'erro%'),
-- Professora, developer e admin
(16, 'professora promove membro a secretário',           t.u(2),  'authenticated', t.set_role(4, 'secretario'), 'ok%', 'ok%'),
(17, 'professora promove membro a developer (a tela permite)', t.u(2), 'authenticated', t.set_role(4, 'developer'), 'ok%', 'ok%'),
(18, 'developer muda o cargo de outra pessoa',           t.u(1),  'authenticated', t.set_role(5, 'professora'), 'ok%', 'ok%'),
(19, 'developer muda o próprio cargo',                   t.u(1),  'authenticated', t.set_role(1, 'member'),     'ok%', 'erro%'),
(20, 'admin muda o cargo de outra pessoa',               t.u(7),  'authenticated', t.set_role(5, 'member'),     'ok%', 'ok%'),
-- Perfil próprio (fluxos que o app usa hoje)
(21, 'membro edita o próprio nome',                      t.u(4),  'authenticated', format('UPDATE public.users SET name = %L WHERE id = %L', 'Novo Nome', t.u(4)), 'ok%', 'ok%'),
(22, 'membro sincroniza o próprio e-mail no login',      t.u(4),  'authenticated', format('UPDATE public.users SET email = %L WHERE id = %L', 'novo@exemplo.test', t.u(4)), 'ok%', 'ok%'),
(23, 'membro liga as notificações',                      t.u(4),  'authenticated', format('UPDATE public.users SET notif_push = true WHERE id = %L', t.u(4)), 'ok%', 'ok%'),
(24, 'membro reenvia o próprio cargo sem mudar',         t.u(4),  'authenticated', t.set_role(4, 'member'),     'ok%', 'ok%'),
(25, 'pendente refaz o upsert do próprio perfil',        t.u(6),  'authenticated', t.upsert_proprio(6, 'public'), 'ok%', 'ok%'),
(26, 'membro faz upsert do próprio perfil como pendente', t.u(4), 'authenticated', t.upsert_proprio(4, 'public'), 'ok%', 'erro%'),
-- Anônimo
(27, 'anônimo insere perfil como admin',                 t.u(10), 'anon',          t.ins(10, 'admin'),          'ok%', 'erro%'),
(28, 'anônimo atualiza perfis',                          NULL,    'anon',          'UPDATE public.users SET name = ''x''', '0 linhas', 'erro%'),
(29, 'anônimo apaga perfis',                             NULL,    'anon',          'DELETE FROM public.users',  '0 linhas', 'erro%'),
(30, 'anônimo lê perfis',                                NULL,    'anon',          'SELECT * FROM public.users', '0 linhas', '0 linhas'),
-- SQL Editor e service_role
(31, 'service_role altera cargo',                        NULL,    'service_role',  t.set_role(5, 'professora'), 'ok%', 'ok%'),
(32, 'SQL Editor (postgres, sem JWT) altera cargo',      NULL,    'postgres',      t.set_role(5, 'professora'), 'ok%', 'ok%'),
-- Funções e cadastro
(33, 'conta pendente chama get_my_role()',               t.u(6),  'authenticated', 'SELECT public.get_my_role()', 'ok%', 'ok%'),
(34, 'cadastro novo: o trigger do Auth cria o perfil como pendente', NULL, 'postgres',
     $q$DO $x$ BEGIN
          INSERT INTO auth.users (id, email, raw_user_meta_data)
          VALUES ('00000000-0000-0000-0000-0000000000f1', 'cadastro@exemplo.test', '{"name": "Cadastro Novo"}');
          ASSERT (SELECT role FROM public.users WHERE id = '00000000-0000-0000-0000-0000000000f1') = 'public',
                 'perfil nasceu com cargo errado';
        END $x$$q$, '0 linhas', '0 linhas'),
-- Mais fluxos e tentativas de contorno
(35, 'conta sem perfil faz o upsert do próprio perfil no login', t.u(9), 'authenticated', t.upsert_proprio(9, 'public'), 'ok%', 'ok%'),
(36, 'membro tenta apagar o próprio perfil',                  t.u(4),  'authenticated', format('DELETE FROM public.users WHERE id = %L', t.u(4)), '0 linhas', '0 linhas'),
(37, 'membro chama a função da guarda direto',                t.u(4),  'authenticated', 'SELECT public.guard_users_role()', 'erro%', 'erro%'),
-- Cargo inválido (a coluna role não tem CHECK)
(38, 'secretário muda o cargo para NULL',                     t.u(3),  'authenticated', t.set_role(4, NULL),       'ok%', 'erro%'),
(39, 'developer muda o cargo para um cargo inexistente',      t.u(1),  'authenticated', t.set_role(5, 'hacker'),   'ok%', 'erro%'),
(40, 'conta nova cria o próprio perfil com cargo NULL',       t.u(9),  'authenticated', t.ins(9, NULL),            'ok%', 'erro%');

CREATE TEMP TABLE resultado (n int, titulo text, obtido text, esperado text, ok boolean);

DO $$
DECLARE
  c    record;
  got  text;
  want text;
  fase text := current_setting('t.fase');
BEGIN
  FOR c IN SELECT * FROM casos ORDER BY n LOOP
    got  := t.run(c.ator, c.papel, c.sql);
    want := CASE WHEN fase = 'antes' THEN c.antes ELSE c.depois END;
    INSERT INTO resultado VALUES (c.n, c.titulo, got, want, got LIKE want);
  END LOOP;
END
$$;

SELECT lpad(n::text, 2) AS "#", CASE WHEN ok THEN 'passou' ELSE 'FALHOU' END AS situacao, titulo, obtido, esperado
FROM resultado
WHERE NOT ok OR current_setting('t.verbose') = '1'
ORDER BY n;

SELECT format('fase=%s: %s casos, %s falhas', current_setting('t.fase'), count(*), count(*) FILTER (WHERE NOT ok)) AS resumo
FROM resultado;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM resultado WHERE NOT ok) THEN
    RAISE EXCEPTION 'Há casos de teste falhando (veja a tabela acima).';
  END IF;
END
$$;
