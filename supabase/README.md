# Banco de dados (Supabase)

Projeto de produção: `ohmega_site` (Postgres 17). O banco de produção não recebe SQL de agente: o dono lê o SQL,
aprova e cola no SQL Editor do Supabase. Tudo que muda o schema entra aqui como migration, com teste.

## Migrations (`supabase/migrations/`)

| Versão | Arquivo | O que é |
|---|---|---|
| `20261201000000` | `baseline_producao` | Retrato do schema de produção em 02/12/2026, antes do hotfix de `users`. Em produção já está aplicada (foi tudo à mão). |
| `20261202080000` | `users_hotfix_cargo` | Fecha a auto-promoção de cargo e a escrita anônima em `users`. Aplicada em produção às 08h11 de 02/12/2026. |

- Versão com 14 dígitos (`AAAAMMDDHHMMSS`) e única. Nunca edite migration já aplicada: crie outra.
- Dado real (e-mail, nome) nunca entra em migration nem em seed.
- As 11 migrations antigas (versões de 8 dígitos e repetidas, com correções de dados reais) foram removidas: a
  baseline as substitui. Continuam no histórico do git: `git show c498e97:supabase/migrations/<arquivo>`.
- A tabela de migrations do Supabase de produção está vazia. Para o `supabase db push` funcionar um dia, marque as
  duas como aplicadas: `supabase migration repair --status applied 20261201000000 20261202080000`.
- `supabase/reference/rls-policies.sql` é obsoleto e fica só como histórico.

## Rodar localmente (precisa do Docker ligado)

Banco, Auth e Storage bastam para aplicar as migrations e gerar os tipos. Na raiz do repositório:

```powershell
npx supabase start -x studio,imgproxy,mailpit,edge-runtime,logflare,vector,supavisor,realtime,kong,postgrest,postgres-meta
npx supabase db reset
npx supabase stop
```

`db reset` apaga o banco local e aplica `supabase/migrations/` do zero. O banco local sobe na porta 54322
(usuário e senha `postgres`).

## Conferir se produção e as migrations ainda concordam

`supabase/tests/schema-drift/fingerprint.sql` devolve uma impressão digital do schema (tabelas, colunas, constraints,
índices, políticas, RLS, funções, gatilhos, buckets e permissões). Rode a mesma consulta em produção (SQL Editor) e no
banco local depois do `db reset`: os valores precisam ser iguais. Se algum campo divergir, alguém mudou produção à mão
sem migration, ou uma migration nova ainda não foi aplicada lá.

## Tipos do banco (TypeScript)

`src/types/database.types.ts` é gerado a partir do banco local, que reproduz produção. Não edite à mão. Depois de uma
migration nova, rode `npx supabase db reset` e regenere (PowerShell, na raiz do repositório):

```powershell
cmd /c "npx supabase gen types typescript --schema public > src\types\database.types.ts"
npx prettier --write src/types/database.types.ts
```

O `cmd /c` evita que o PowerShell 5.1 grave o arquivo em UTF-16, e o Prettier é necessário porque a CLI 3.x devolve o
TypeScript sem formatação.

## Testes

- `supabase/tests/hotfix-users/`: réplica mínima de `users` e 40 casos do hotfix (Postgres 17 no Docker; o README da
  pasta traz os comandos).
