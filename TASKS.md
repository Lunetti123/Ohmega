# Ohmega — Tarefas

O plano completo, a crítica do projeto e o guia de identidade estão em `_local/analise/`
(pasta fora do GitHub, só no computador do dono do projeto).

## Feito

- [x] Assistente de IA removido do sistema (v4.2): painel, chat, relatórios, sugestões,
      preenchimento por IA, "Stats IA" e Edge Function `openai-proxy`
- [x] Importação do almoxarifado sem IA: CSV ou Excel, modelo para baixar e pré-visualização
- [x] Hook de commit funcionando no Windows (`lint-staged` direto, sem `npx`) e erros antigos
      do ESLint registrados em `eslint-suppressions.json`
- [x] `AuthProvider`, rotas protegidas por `RequireAuth`, `<Sidebar>` único no `AppShell` e cargos e
      permissões em `src/lib/permissions.ts`
- [x] Identidade pública da equipe: tema e logo da marca, ícones do PWA, Home, Sobre, Login e 404
- [x] Hotfix de segurança da tabela `users` aplicado em produção em 02/12/2026 (gatilho `guard_users_role`
      e políticas novas): ninguém muda o próprio cargo, só a equipe muda o de outra pessoa e o visitante
      anônimo não escreve em `users`
- [x] CI no GitHub Actions (lint, tipos, testes e build em todo PR), Dependabot semanal e modelo de PR
      em `.github/`
- [x] Dependências de produção sem vulnerabilidade conhecida (`npm audit --omit=dev` dá 0):
      react-router, ws, dompurify, fflate e zod atualizados; `xlsx` trocado pelo SheetJS 0.20.3, do
      tarball oficial da SheetJS (o Dependabot não o atualiza: ver o README); `zod` movido para
      `dependencies`
- [x] `supabase/migrations/20260324_fix_inventory_items.sql` confirmada como aplicada em produção
- [x] Material de apoio fora do git (`_local/`), `README.md`, `CLAUDE.md` e `.env.example`

## Agora

- [ ] Banco de produção: limpar as políticas legadas, tabela por tabela, com teste por cargo (uma conta
      pendente ainda lê e escreve em várias tabelas). Até lá, deixar o cadastro novo desligado no painel
      de Auth
- [ ] Banco: registrar o hotfix de `users` no repositório (migration `20261202080000_users_hotfix_cargo.sql`,
      rollback e testes, na branch `fix/users-hotfix-cargo` da sessão de banco, ainda não enviada). Ele foi
      aplicado à mão no SQL Editor
- [ ] Banco: decidir o destino da migration `20261201_ensure_auth_profile_sync.sql` (não aplicada). A parte
      das políticas de `users` já foi coberta pelo hotfix; faltam o `search_path` das funções e a
      sincronização das contas do Auth sem perfil. Revisar antes de rodar
- [ ] GitHub: proteger a `main` (exigir PR e o check `Verificar` do CI verde, bloquear push direto e
      force-push)
- [ ] Painel do Supabase: apagar a function `swift-task` e o secret `OPENAI_API_KEY`; exportar e
      remover as tabelas `ai_sessions`, `ai_messages`, `ai_usage` e `project_ai_reports`
- [ ] Painel da OpenAI: revogar a chave (tratar como comprometida: já esteve no código do navegador) e
      apagar `VITE_OPENAI_API_KEY` na Vercel
- [ ] Identidade pública: decidir `noindex` no `index.html`, e-mail e Instagram públicos na Home, foto e
      número de integrantes
- [ ] Triar os PRs do Dependabot (`jsdom`, `vite-plugin-pwa`, `vitest`, `lucide-react` e o grupo de
      minor e patch)
- [ ] Formatar `src/` com o Prettier (48 arquivos fora do padrão) e religar o Prettier no `lint-staged`

## Depois

- [ ] Fundação: tipos do banco gerados (`supabase gen types`) no lugar dos `any` das páginas
- [ ] Quebrar `ProjetoDetalhe`, `Agenda`, `Dashboard`, `Projetos` e `Membros` (páginas com até 300 linhas)
- [ ] Identidade nas telas internas: trocar o neon que sobrou (`#00FFA3`, `emerald-*`, brilho e gradiente)
      pelos tokens da marca e tirar emoji e piada das mensagens de erro e de confirmação
- [ ] Banco: baseline de migrations (14 dígitos, sem versão duplicada), RLS de `users` só para membros
      aprovados, hierarquia de cargos, auditoria por trigger, testes de RLS
- [ ] PWA e push: ícones, quem envie as notificações, CSP sem `unsafe-eval`
- [ ] Mecânicas: fila de aprovação de membros e captação (editais e parcerias)
- [ ] Dependências: sobram 4 avisos moderados no `npm audit` completo (`glob` e `minimatch` dentro do
      `workbox-build`, só de desenvolvimento, sem correção sem quebra); tirar o `legacy-peer-deps` do
      `.npmrc` quando o conflito do `ajv` acabar (motivo no arquivo)
