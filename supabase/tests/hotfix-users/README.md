# Teste do hotfix de `public.users`

Valida `supabase/migrations/20261202080000_users_hotfix_cargo.sql` e o rollback em um Postgres 17
descartável, com uma réplica mínima de produção (`replica.sql`: papéis do Supabase, `auth.uid()`,
`auth.users`, `public.users`, `get_my_role()`, o trigger do Auth e as 6 políticas reais de `users`).
Os dados são fictícios. Não é o Supabase inteiro: o teste cobre só o que o hotfix toca.

Precisa do Docker ligado. Na raiz do repositório, em PowerShell:

```powershell
docker run -d --rm --name pg-hotfix -e POSTGRES_PASSWORD=postgres postgres:17-alpine
docker cp supabase/tests/hotfix-users pg-hotfix:/t
docker cp supabase/migrations/20261202080000_users_hotfix_cargo.sql pg-hotfix:/t/hotfix.sql
docker cp supabase/reference/rollback/20261202080000_users_hotfix_cargo_rollback.sql pg-hotfix:/t/rollback.sql
docker exec pg-hotfix psql -U postgres -v ON_ERROR_STOP=1 -q -f /t/replica.sql
docker exec pg-hotfix psql -U postgres -v ON_ERROR_STOP=1 -v fase=antes -f /t/testes.sql
docker exec pg-hotfix psql -U postgres -v ON_ERROR_STOP=1 -q -f /t/hotfix.sql
docker exec pg-hotfix psql -U postgres -v ON_ERROR_STOP=1 -v fase=depois -f /t/testes.sql
docker stop pg-hotfix
```

- `fase=antes` confere que a réplica reproduz o furo de produção (os casos esperam o comportamento perigoso).
- `fase=depois` confere o comportamento com o hotfix. Acrescente `-v verbose=1` para listar todos os casos.
- Para testar o rollback, rode `rollback.sql` e depois `fase=antes` de novo.
