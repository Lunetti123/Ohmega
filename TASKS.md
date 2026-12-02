# Ohmega — Tarefas ⚡

> Acompanhamento de melhorias e correções do projeto Ohmega.

## ✅ Concluído (v3.2)

- [x] **Bug #1**: Almoxarifado — Identificar e documentar fix para `inventory_items` (schema mismatch + RLS)
- [x] **Bug #2**: CSV Export — Encoding UTF-8 BOM + separador `;` para Excel pt-BR
- [x] **Bug #3**: Sidebar "Configurações" → renomeado para "Meu Perfil" com ícone de usuário
- [x] **Bug #4**: Agenda — projetos sem prazo não mostram mais "Início" como atrasado
- [x] **Feature**: Dashboard — card "Última Atualização" com versão do changelog
- [x] **Feature**: Dashboard — removido heatmap "Minha Atividade — últimos 12 meses" (1 query a menos)
- [x] **UX**: Mensagens divertidas de erro/loading com trocadilhos elétricos (`funMessages.ts`)
- [x] **Organização**: Tipos TypeScript centralizados (`types/index.ts`)
- [x] **Organização**: Utilitário CSV reutilizável (`lib/csv.ts`)
- [x] **Organização**: Test exclusion no `tsconfig.app.json` (build não falha mais com tests)
- [x] **Testes**: `funMessages.test.ts` (7 tests) + `csv.test.ts` (5 tests) — total 42 tests passando
- [x] **Changelog**: Entradas v3.2 adicionadas em `data/changelog.ts`
- [x] **Version bump**: Sidebar versão v3.1 → v3.2

## ⏳ Pendente (futuro)

### Almoxarifado — Migração SQL (requer ação manual)
**O Almoxarifado não vai funcionar completamente até executar a migration SQL.**
A tabela `inventory_items` no Supabase tem colunas diferentes do que o código espera.
Execute `supabase/migrations/20260324_fix_inventory_items.sql` no SQL Editor do Supabase.

### Refatoração de Componentes (prioridade alta)
- [ ] Decompor `ProjetoDetalhe.tsx` (1909 linhas) em componentes menores
- [ ] Decompor `Dashboard.tsx` (~850 linhas) em componentes menores
- [ ] Decompor `Agenda.tsx` (~1030 linhas) em componentes menores
- [ ] Decompor `Membros.tsx` (~740 linhas) em componentes menores

### Organização de Código
- [x] Extrair autenticação centralizada (`src/lib/auth.ts` + `AuthErrorScreen`) — padrão repetido removido de todas as páginas e loops de logout silencioso corrigidos
- [ ] Extrair constantes compartilhadas (CATS, PRIORITIES, STATUSES, ROLES) para `constants/`
- [ ] Remover `any` dos estados das páginas — usar os tipos de `types/index.ts`

### UX / Novas Mecânicas
- [ ] Timer de sessão no footer da sidebar
- [ ] Streak de atividade ("X dias consecutivos!")
- [ ] Frases motivacionais aleatórias no Dashboard
- [ ] Páginas com loading usando mensagens do `funMessages.ts`
