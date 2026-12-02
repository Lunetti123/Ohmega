# Ohmega Web — regras para o Claude Code

Sistema interno da equipe de mobilidade elétrica Ohmega (UFMT, Engenharia Elétrica).
React 19, Vite, TypeScript estrito, Tailwind 4, Supabase (Postgres, RLS, Auth, Storage) e Vercel.
Idioma da interface, dos comentários e dos commits: português do Brasil.

## Antes de mexer

- Leia `TASKS.md`. A crítica, o plano completo e o guia de identidade estão em `_local/analise/`.
  Essa pasta não vai para o GitHub: existe só no computador do dono do projeto.
- `_local/` guarda zips, PDFs, logos e relatórios. Nunca importe nada dela no código e nunca
  faça commit dela.

## Comandos

- `npm run dev` abre o app. `npm run lint`, `npm test` e `npm run build` (roda `tsc -b` antes).
- Antes de commitar: lint, testes e build passando.

## Git

- Nunca commite direto na `main`: ela vai para produção na Vercel. Use uma branch
  `tipo/descricao` (`feat/`, `fix/`, `chore/`, `refactor/`) e abra PR.
- Commits em português no formato `tipo(escopo): descrição`, um assunto por commit.
- O hook roda `lint-staged` (ESLint). Nunca use `--no-verify`. O `eslint-suppressions.json`
  registra os erros antigos (quase todos `no-explicit-any`): erro novo barra o commit. Ao
  corrigir erros antigos, rode `npx eslint . --prune-suppressions`.
- O Prettier está fora do hook por enquanto: 48 arquivos de `src/` ainda não seguem o `.prettierrc`.
  Formatar tudo num commit só e religar o Prettier está em `TASKS.md`.
- Push, PR, merge e deploy só depois que o dono confirmar.

## Supabase e Vercel

- Os MCPs ficam em `.mcp.json` (ignorado pelo git): `supabase-ohmega`, fixo no projeto e em modo
  leitura, e `vercel`. Sem autorização expressa do dono, nada de SQL de escrita no banco de produção.
- Mudança de schema é migration em `supabase/migrations/AAAAMMDDHHMMSS_descricao.sql`
  (14 dígitos, versão única). Nunca edite migration já aplicada. Não crie `fix_..._v2`.
- Dados reais (e-mails, nomes) nunca em migration nem seed.
- Tabela nova: RLS ligada, uma política por operação, `TO authenticated`, `(select auth.uid())`,
  `WITH CHECK` em INSERT e UPDATE, e teste.
- A baseline de migrations existe: `20261201000000_baseline_producao.sql` é o schema de produção de 02/12/2026, e o
  hotfix de `users` vem logo depois dela. `supabase/reference/rls-policies.sql` é obsoleto (não bate com produção).
  Como testar migration no Supabase local e conferir produção contra as migrations: `supabase/README.md`.

## Código

- Sem `any` novo e sem `@ts-ignore`. Componente de página com até 300 linhas.
- Componente novo não chama `supabase.from(...)`: use funções em `src/features/<área>/api.ts`.
  `select('*')` é proibido; liste as colunas.
- Cargos e permissões ficam em `src/lib/permissions.ts`. Regra nova de cargo entra lá, com teste. O banco
  (RLS e o gatilho `guard_users_role`) é quem barra de verdade; o front só decide o que mostrar.
- Sessão e perfil vêm do `AuthProvider` (`useAuth()` e `useProfile()`). Página interna nova entra em
  `App.tsx` dentro do `AppShell` e do `RequireAuth`; ela não monta a própria Sidebar nem chama `getSession`.
- Nunca faça `await` de outra chamada do Supabase dentro de `onAuthStateChange` (só o `AuthProvider` assina).
- Regra de negócio nova leva teste (Vitest).

## Identidade e texto (guia completo em `_local/analise/03-IDENTIDADE.md`)

- Marca: Montserrat, verde `#59BE48`, verde-escuro `#3B7D30` para texto, tinta `#161616`, fundo
  `#F7F8F6`, símbolo Ω e wordmark. Só tokens do tema. Nada de neon (`#00FFA3`), brilho, gradiente
  em texto, efeito CRT, nem o caractere Ω ou um raio no lugar da logo.
- Tom: "você" e frases curtas. Erro e confirmação são sérios e dizem o que fazer. Trocadilhos
  elétricos só dentro da área logada, em lugares de baixo risco (carregando, sucesso, estado
  vazio, 404), no máximo um por tela e sem emoji. Nada de piada no login, nas mensagens de erro,
  nas confirmações de exclusão nem nas páginas públicas.
- Campo com `<label>` visível. Contraste de texto de pelo menos 4,5:1.

## Não faça

- Não reintroduza IA ou LLM no produto sem decisão registrada.
- Não acrescente funcionalidade que ninguém pediu.
