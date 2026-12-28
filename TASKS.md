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

## Agora

- [x] Identidade da equipe: tokens, logo, favicon e ícones do PWA, Home, Sobre, Infraestrutura, Regras e Login
- [x] CI no GitHub Actions: lint, tipos, testes e build em todo PR
- [ ] Banco de produção: aplicar a migration `20261201_ensure_auth_profile_sync.sql` e consolidar políticas de RLS de `users`
- [ ] Painel do Supabase: limpar recursos legados do antigo módulo de IA (functions e tabelas antigas)
- [ ] Confirmar aplicação de `supabase/migrations/20260324_fix_inventory_items.sql` no ambiente de produção
- [ ] Formatar `src/` por completo com o Prettier e religar o Prettier no `lint-staged`

## Depois

- [ ] Fundação: tipos do banco gerados (`supabase gen types`) no lugar dos `any` das páginas
- [ ] Quebrar `ProjetoDetalhe`, `Agenda`, `Dashboard`, `Projetos` e `Membros` (páginas com até 300 linhas)
- [ ] Banco: baseline de migrations (14 dígitos, sem versão duplicada), RLS de `users` só para membros
      aprovados, hierarquia de cargos, auditoria por trigger, testes de RLS
- [ ] PWA e push: ícones, quem envie as notificações, CSP sem `unsafe-eval`, trocar o `xlsx`
- [ ] Mecânicas: fila de aprovação de membros e captação (editais e parcerias)
