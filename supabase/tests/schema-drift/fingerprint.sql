-- Impressao digital do schema (public e storage). Rode em producao (SQL Editor) e no banco local e compare.
-- Cada campo e uma contagem ou um md5; campo diferente = o schema divergiu. So le o catalogo: nao altera nada.
-- Para ler o resultado em producao, role ate a coluna "r" (JSON).
SELECT json_build_object(
  'n_tabelas', (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'r'),
  'colunas', (SELECT md5(string_agg(c.relname || '.' || a.attname || ':' || format_type(a.atttypid, a.atttypmod) || ':' || coalesce(pg_get_expr(d.adbin, d.adrelid), '') || ':' || a.attnotnull::text, ',' ORDER BY c.relname, a.attnum)) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum WHERE n.nspname = 'public' AND c.relkind = 'r'),
  'n_constraints', (SELECT count(*) FROM pg_constraint k JOIN pg_namespace n ON n.oid = k.connamespace WHERE n.nspname = 'public'),
  'constraints', (SELECT md5(string_agg(c.relname || '.' || k.conname || ':' || pg_get_constraintdef(k.oid), ',' ORDER BY c.relname, k.conname)) FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public'),
  'indices', (SELECT md5(string_agg(indexdef, ',' ORDER BY indexname)) FROM pg_indexes WHERE schemaname = 'public'),
  'n_politicas', (SELECT count(*) FROM pg_policies WHERE schemaname IN ('public', 'storage')),
  'politicas', (SELECT md5(string_agg(schemaname || '.' || tablename || '.' || policyname || ':' || cmd || ':' || array_to_string(roles, ',') || ':' || permissive || ':' || coalesce(qual, '') || ':' || coalesce(with_check, ''), '|' ORDER BY schemaname, tablename, policyname)) FROM pg_policies WHERE schemaname IN ('public', 'storage')),
  'rls', (SELECT md5(string_agg(c.relname || ':' || c.relrowsecurity::text || ':' || c.relforcerowsecurity::text, ',' ORDER BY c.relname)) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'r'),
  'funcoes', (SELECT md5(string_agg(p.proname || ':' || p.prosecdef::text || ':' || coalesce(p.proconfig::text, '') || ':' || regexp_replace(p.prosrc, '\s+', '', 'g'), '|' ORDER BY p.proname)) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public'),
  'triggers', (SELECT md5(string_agg(c.relname || ':' || t.tgname || ':' || t.tgenabled::text, '|' ORDER BY c.relname, t.tgname)) FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE NOT t.tgisinternal AND (n.nspname = 'public' OR (n.nspname = 'auth' AND c.relname = 'users'))),
  'buckets', (SELECT md5(string_agg(id || ':' || name || ':' || public::text || ':' || coalesce(file_size_limit::text, '') || ':' || coalesce(allowed_mime_types::text, ''), '|' ORDER BY id)) FROM storage.buckets),
  'acl_tabelas', (SELECT md5(string_agg(c.relname || ':' || coalesce(c.relacl::text, ''), '|' ORDER BY c.relname)) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'r')
) AS r;
