# Ohmega — Tarefas

O plano completo, a crítica do projeto e o guia de identidade estão em `_local/analise/`
(pasta fora do GitHub, só no computador do dono do projeto).

## Feito

- [x] Assistente de IA removido do sistema (v4.2): painel, chat, relatórios, sugestões,
      preenchimento por IA, "Stats IA" e Edge Function `openai-proxy`
- [x] Importação do almoxarifado sem IA: CSV ou Excel, modelo para baixar e pré-visualização
- [x] Hook de commit funcionando no Windows (`lint-staged` direto, sem `npx`) e erros antigos
      do ESLint registrados em `eslint-suppressions.json`
- [x] Perfil criado por trigger no banco e RLS de `users` endurecida (`20261201_ensure_auth_profile_sync.sql`)
- [x] Material de apoio fora do git (`_local/`), `README.md`, `CLAUDE.md` e `.env.example`
- [x] CI no GitHub Actions (lint, tipos, testes e build em todo PR), Dependabot semanal e modelo de PR
      em `.github/`
- [x] Dependências de produção sem vulnerabilidade conhecida (`npm audit --omit=dev` dá 0):
      react-router, ws, dompurify, fflate e zod atualizados; `xlsx` trocado pelo SheetJS 0.20.3, do
      tarball oficial da SheetJS (o Dependabot não o atualiza: ver o README); `zod` movido para
      `dependencies`

## Agora

- [ ] GitHub: proteger a `main` (exigir PR e o check `Verificar` do CI verde, bloquear push direto e
      force-push)
- [ ] Painel do Supabase: apagar a function `swift-task` e o secret `OPENAI_API_KEY`; exportar e
      remover as tabelas `ai_sessions`, `ai_messages`, `ai_usage` e `project_ai_reports`
- [ ] Painel da OpenAI: revogar a chave
- [ ] Confirmar se `supabase/migrations/20260324_fix_inventory_items.sql` foi aplicada (o
      almoxarifado depende dela)
- [ ] Identidade da equipe: tokens, logo, favicon e ícones do PWA, Home, Sobre e Login
- [ ] Formatar `src/` com o Prettier (48 arquivos fora do padrão) e religar o Prettier no `lint-staged`

## Depois

- [ ] Fundação: tipos do banco gerados (`supabase gen types`), `AuthProvider` com rotas protegidas e
      um único `<Sidebar>`, cargos e permissões em `src/lib/permissions.ts`
- [ ] Quebrar `ProjetoDetalhe`, `Agenda`, `Dashboard`, `Projetos` e `Membros` (páginas com até 300 linhas)
- [ ] Banco: baseline de migrations (14 dígitos, sem versão duplicada), RLS de `users` só para membros
      aprovados, hierarquia de cargos, auditoria por trigger, testes de RLS
- [ ] PWA e push: ícones, quem envie as notificações, CSP sem `unsafe-eval`
- [ ] Mecânicas: fila de aprovação de membros e captação (editais e parcerias)
- [ ] Dependências: sobram 4 avisos moderados no `npm audit` completo (`glob` e `minimatch` dentro do
      `workbox-build`, só de desenvolvimento, sem correção sem quebra); tirar o `legacy-peer-deps` do
      `.npmrc` quando o conflito do `ajv` acabar (motivo no arquivo)
