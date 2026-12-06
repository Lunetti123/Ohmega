# Ohmega — Tarefas

O plano completo, a crítica do projeto e o guia de identidade estão em `_local/analise/`
(pasta fora do GitHub, só no computador do dono do projeto).

## Feito

- [x] Assistente de IA removido do sistema (v4.2): painel, chat, relatórios, sugestões,
      preenchimento por IA, "Stats IA" e Edge Function `openai-proxy`
- [x] Importação do almoxarifado sem IA: CSV ou Excel, modelo para baixar e pré-visualização
- [x] Hook de commit funcionando no Windows (`lint-staged` direto, sem `npx`) e erros antigos
      do ESLint registrados em `eslint-suppressions.json`
- [x] Migration `20261201_ensure_auth_profile_sync.sql` escrita (ainda não aplicada em produção: ver "Agora")
- [x] `AuthProvider`, rotas protegidas por `RequireAuth`, `<Sidebar>` único no `AppShell` e cargos e
      permissões em `src/lib/permissions.ts`
- [x] Material de apoio fora do git (`_local/`), `README.md`, `CLAUDE.md` e `.env.example`
- [x] Páginas quebradas: `ProjetoDetalhe`, `Agenda`, `Dashboard`, `Projetos`, `Membros`, `Profile`,
      `Comunicados`, `Almoxarifado` e `Login` agora têm até 300 linhas, com o acesso ao banco em
      `src/features/<área>/api.ts`, estado em hooks e blocos de tela em `components/`; cada uma tem teste
      de renderização, e `src/test/paginasEnxutas.test.ts` barra página nova com mais de 300 linhas

## Agora

- [ ] **Banco de produção, urgente**: aplicar o hotfix de segurança da tabela `users` (a migration
      `20261201` não está aplicada e as políticas de `users` estão largas demais); roteiro e testes em
      `_local/analise/hotfix-users/LEIA-ME.md`. Até lá, deixar o cadastro novo desligado no painel de Auth
- [ ] Painel do Supabase: apagar a function `swift-task` e o secret `OPENAI_API_KEY`; exportar e
      remover as tabelas `ai_sessions`, `ai_messages`, `ai_usage` e `project_ai_reports`
- [ ] Painel da OpenAI: revogar a chave
- [ ] Confirmar se `supabase/migrations/20260324_fix_inventory_items.sql` foi aplicada (o
      almoxarifado depende dela)
- [ ] Identidade da equipe: tokens, logo, favicon e ícones do PWA, Home, Sobre e Login
- [ ] Formatar `src/` com o Prettier (48 arquivos fora do padrão) e religar o Prettier no `lint-staged`

## Depois

- [ ] Fundação: tipos do banco gerados (`supabase gen types`) no lugar dos `any` das páginas
- [ ] Levar para `src/features/<área>/api.ts` o acesso direto ao Supabase que sobrou em `Horas`,
      `Auditoria`, `ActivityTimeline`, `AlmoxarifadoImportModal` e `TeamRoleModal`, e trocar o
      `select('*')` de `Auditoria`, `ActivityTimeline`, `useSupabaseCRUD`, `lib/auth.ts` e
      `useProfileStore` por lista de colunas
- [ ] Banco: baseline de migrations (14 dígitos, sem versão duplicada), RLS de `users` só para membros
      aprovados, hierarquia de cargos, auditoria por trigger, testes de RLS
- [ ] PWA e push: ícones, quem envie as notificações, CSP sem `unsafe-eval`, trocar o `xlsx`
- [ ] Mecânicas: fila de aprovação de membros e captação (editais e parcerias)
- [ ] CI no GitHub Actions: lint, tipos, testes e build em todo PR
