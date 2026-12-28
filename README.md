# Ohmega Web

Site público institucional e plataforma interna de gestão da equipe **Ohmega**, projeto de extensão e pesquisa em mobilidade elétrica do curso de Engenharia Elétrica da Universidade Federal de Mato Grosso (**FAET/DENE — UFMT**).

Endereço em produção: https://ohmega.vercel.app

## O que tem

### Site público (sem login)

- **Início (`/`) e Sobre (`/sobre`):** apresentação oficial da equipe, missão, visão, projetos concluídos e em andamento e canais institucionais.
- **Infraestrutura e Procedimentos (`/infraestrutura`):** ambientes físicos, bancadas, instrumentação, recursos de simulação e fluxo passo a passo para solicitação de acesso, agendamento e utilização.
- **Regras de Uso (`/regras`):** normas formalizadas de credenciamento, agendamento, segurança elétrica em bancada, empréstimo de almoxarifado e responsabilidades, com suporte a impressão/PDF.

### Plataforma interna (membros autenticados)

- **Visão geral (`/dashboard`):** próximos prazos, tarefas atribuídas e atividade do dia.
- **Projetos e atividades (`/projetos`):** tarefas em quadro (kanban), múltiplos responsáveis, diário técnico de atividades com fotos e horas, arquivos e comentários.
- **Agenda Oficial (`/agenda`):** calendário e lista de eventos com recorrência, responsáveis, filtros e prazos de projetos.
- **Almoxarifado (`/almoxarifado`):** catálogo de itens, localização, estados de conservação, empréstimos e importação por planilha (CSV ou Excel).
- **Horas (`/horas`):** registro e consulta de carga horária por integrante e por projeto.
- **Comunicados (`/comunicados`):** avisos internos com fixação e confirmação de leitura.
- **Gerir equipe (`/membros`):** membros, cargos, subequipes e aprovação de novos cadastros (restrito à gestão).
- **Auditoria (`/auditoria`) e Atualizações (`/atualizacoes`):** histórico de ações do sistema e registro de versões.
- **PWA:** instalável no celular e no computador, com service worker próprio (`src/sw.ts`).

## Tecnologias

React 19, Vite 8, TypeScript estrito, Tailwind CSS 4, Zustand, React Router 7, Zod 4, Supabase (Postgres, RLS, Auth e Storage) e Vercel. Testes automatizados com Vitest e Testing Library, lint com ESLint 9 + Husky (`lint-staged`), CI no GitHub Actions e leitura de planilhas com SheetJS (`xlsx`).

## Como rodar localmente

Requisitos: **Node.js 22+** (testado também no Node 24) e **Git**.

```bash
git clone https://github.com/Lunetti123/Ohmega.git
cd Ohmega
npm install
```

Crie o arquivo `.env.local` a partir do `.env.example` (ele é opcional apenas para compilar ou testar telas públicas, mas necessário para login e dados do Supabase):

```bash
# Linux / macOS / Git Bash
cp .env.example .env.local

# Windows (PowerShell)
Copy-Item .env.example .env.local
```

| Variável | Para que serve |
|---|---|
| `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` | conexão com o Supabase (somente a chave pública `anon`) |
| `VITE_VAPID_PUBLIC_KEY` | notificações push no navegador (chave pública VAPID) |
| `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID` e `VITE_EMAILJS_PUBLIC_KEY` | envio de e-mails pelo EmailJS |
| `VITE_SENTRY_DSN` | monitoramento de erros em produção (opcional) |

```bash
npm run dev
```

> **Segurança:** o `.env.local` nunca vai para o Git. Nunca coloque chave `service_role` ou segredos privados no front-end nem em commits.

## Scripts disponíveis

| Comando | O que faz |
|---|---|
| `npm run dev` | inicia o servidor local de desenvolvimento |
| `npm run lint` | roda o ESLint (`eslint-suppressions.json` congela avisos legados; qualquer erro novo reprova) |
| `npm test` | executa toda a suíte de testes com Vitest |
| `npm run test:watch` | executa o Vitest em modo interativo |
| `npm run build` | valida os tipos (`tsc -b`) e gera o pacote de produção + PWA em `dist/` |
| `npm run preview` | testa localmente o build gerado em `dist/` |

## Estrutura de pastas

```text
src/
  components/   layout público, AppShell, Sidebar, RequireAuth, Logo e modais compartilhados
  data/         dados institucionais públicos (equipe, infraestrutura, regras) e changelog
  features/     módulos por domínio (auth/, membros/) com AuthProvider e chamadas api.ts
  hooks/        hooks reutilizáveis (título da aba, atalhos, estado persistente)
  lib/          cliente Supabase, permissões, schemas Zod, auditoria, CSV, planilhas, e-mail e push
  pages/        páginas das rotas públicas e internas (carregadas com lazy loading em App.tsx)
  stores/       estado global leve com Zustand
  test/         suíte de testes unitários e de integração (Vitest + Testing Library)
  types/        tipos TypeScript compartilhados
public/         marca oficial (public/brand/), ícones PWA e arquivos estáticos
supabase/
  migrations/   histórico de SQL do banco
  reference/    retrato de referência das políticas de RLS
.github/
  workflows/    integração contínua (ci.yml)
  dependabot.yml, pull_request_template.md
```

## Como contribuir (Fork + Pull Request e uso com IA)

Como a branch `main` publica automaticamente em produção na Vercel, toda contribuição externa entra via **Fork** e **Pull Request**:

1. **Faça um Fork** deste repositório para a sua conta do GitHub (botão **Fork** no topo da página).
2. **Clone o seu Fork** e configure o repositório original como `upstream`:
   ```bash
   git clone https://github.com/SEU-USUARIO/Ohmega.git
   cd Ohmega
   git remote add upstream https://github.com/Lunetti123/Ohmega.git
   npm install
   ```
3. **Se estiver usando IA (Claude Code, Cursor, Antigravity, Copilot, Windsurf, etc.):**
   - Peça para a IA ler primeiro os arquivos **`CLAUDE.md`**, **`README.md`** e **`TASKS.md`** na raiz do projeto. Todas as regras de arquitetura, identidade visual (tokens de cor, tipografia, tom de texto), permissões e testes estão documentadas em `CLAUDE.md`.
4. **Crie uma branch descritiva** antes de alterar qualquer código (`feat/`, `fix/`, `refactor/`, `chore/`):
   ```bash
   git fetch upstream
   git checkout -b feat/minha-melhoria upstream/main
   ```
5. **Valide tudo localmente antes de commitar** (o GitHub Actions rodará exatamente estes 4 passos no PR):
   ```bash
   npm run lint
   npx tsc -b
   npm test
   npm run build
   ```
   - Sempre crie ou atualize testes em `src/test/` para cobrir o que mudou.
   - Commits em português no padrão `tipo(escopo): descrição` (ex.: `feat(agenda): adiciona filtro por equipe`). Nunca use `--no-verify`.
6. **Envie sua branch para o seu Fork e abra o Pull Request**:
   ```bash
   git push -u origin feat/minha-melhoria
   ```
   No GitHub, clique em **Compare & pull request** apontando para `Lunetti123/Ohmega` (branch `main`) e preencha o modelo do PR. Assim que o check automático **Verificar** ficar verde, o mantenedor revisa e aprova o merge.

## Banco, CI e observações técnicas

- **Supabase e RLS:** permissões de interface ficam em `src/lib/permissions.ts`, mas a proteção real está nas políticas de RLS e triggers do Postgres. Componentes novos não devem chamar `supabase.from(...)` direto na tela — concentre chamadas em `src/features/<area>/api.ts` listando colunas explícitas (sem `select('*')`).
- **CI (`.github/workflows/ci.yml`):** roda em todo PR e push na `main` em Node 22 sem depender de secrets.
- **`xlsx` (SheetJS):** instalado a partir do tarball oficial `0.20.3` da SheetJS (com integridade travada no `package-lock.json`), pois o pacote do registro npm parou na `0.18.5`.
- **`.npmrc`:** mantém `legacy-peer-deps=true` devido a conflito de peer dependency de `ajv` na cadeia de ferramentas de lint.
