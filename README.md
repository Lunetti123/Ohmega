# Ohmega Web

Sistema interno da equipe **Ohmega**, projeto de extensão de mobilidade elétrica da Engenharia
Elétrica da UFMT. Reúne projetos e tarefas, agenda, horas, almoxarifado, comunicados e membros.

## O que tem

- **Visão geral:** próximos prazos, minhas tarefas e a atividade do dia.
- **Projetos e atividades:** tarefas em quadro (kanban), membros, diário de atividades com fotos
  e horas, arquivos e comentários.
- **Agenda:** eventos com recorrência, responsáveis e progresso.
- **Almoxarifado:** itens, estados, empréstimos e importação por planilha (CSV ou Excel).
- **Horas:** registro e consulta por pessoa e por projeto.
- **Comunicados:** avisos para a equipe, com fixação e controle de leitura.
- **Gerir equipe:** membros, cargos, equipes e aprovação de novos acessos.
- **Auditoria:** quem fez o quê e quando.
- **PWA:** instalável no celular (os ícones ainda estão por fazer; ver `TASKS.md`).

## Tecnologias

React 19, Vite, TypeScript, Tailwind CSS 4, Zustand, React Router, Supabase (Postgres, RLS,
Auth e Storage) e Vercel. Testes com Vitest, CI no GitHub Actions e planilhas Excel lidas com
a SheetJS (`xlsx`).

## Como rodar

Precisa de Node.js 22 ou mais novo (testado na 24) e de um projeto no Supabase.

```bash
git clone https://github.com/Lunetti123/Ohmega.git
cd Ohmega
npm install
```

Crie o `.env.local` a partir do exemplo e preencha as variáveis (no PowerShell:
`Copy-Item .env.example .env.local`):

| Variável | Para que serve |
|---|---|
| `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` | conexão com o Supabase (só a chave anon, que é pública) |
| `VITE_VAPID_PUBLIC_KEY` | notificações push (chave pública) |
| `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID` e `VITE_EMAILJS_PUBLIC_KEY` | e-mails pelo EmailJS |
| `VITE_SENTRY_DSN` | monitoramento de erros (opcional) |

```bash
npm run dev
```

O `.env.local` nunca vai para o git. Chave `service_role` nunca entra no front nem no repositório.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | confere os tipos (`tsc -b`) e gera a versão de produção em `dist/` |
| `npm run lint` | ESLint (o `eslint-suppressions.json` registra os erros antigos; erro novo falha) |
| `npm test` | testes com Vitest |

## Pastas

```
src/
  pages/        telas (uma rota por arquivo)
  components/   componentes compartilhados
  lib/          acesso ao Supabase, autenticação, CSV, planilhas, importação do almoxarifado, e-mail, push
  hooks/        hooks reutilizáveis
  stores/       estado global (Zustand)
  data/         changelog exibido na tela de Atualizações
  types/        tipos compartilhados
  test/         testes
public/         arquivos estáticos
supabase/
  migrations/   SQL aplicado ao banco (ver TASKS.md: a baseline ainda será refeita)
  reference/    políticas de RLS aplicadas à mão
.github/
  workflows/    CI (ci.yml)
  dependabot.yml, pull_request_template.md
```

## Banco e deploy

- **Supabase:** a segurança depende das políticas de RLS. O retrato delas está em
  `supabase/reference/rls-policies.sql`; o histórico de alterações, em `supabase/migrations/`.
- **Vercel:** o `vercel.json` faz o rewrite para a SPA e define os cabeçalhos de segurança.
  As variáveis de ambiente ficam no painel da Vercel.
- Quem sobe para a `main` publica em produção. Trabalhe em branch e abra PR; o CI precisa passar.

## CI e dependências

- **CI:** o GitHub Actions (`.github/workflows/ci.yml`) roda em todo PR e em todo push na `main`:
  `npm ci`, `npm run lint`, `npx tsc -b`, `npm test` e `npm run build`, no Node 22. O check se
  chama `Verificar`. Não usa secrets: o build compila sem as variáveis `VITE_*`.
- **Dependabot:** `.github/dependabot.yml` abre PRs de atualização: npm toda segunda-feira (minor e
  patch juntos, major separado) e GitHub Actions uma vez por mês, com no máximo 5 PRs abertos.
- **Vulnerabilidades:** rode `npm audit --omit=dev` de vez em quando. Hoje dá 0.
- **`xlsx` (SheetJS):** o pacote do npm parou na 0.18.5, que tem falhas de segurança. Por isso o
  `package.json` aponta para o tarball oficial da SheetJS
  (`https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`) e o `package-lock.json` guarda o hash.
  O Dependabot não atualiza essa dependência: para subir a versão, troque a URL no `package.json`
  (as versões estão em https://cdn.sheetjs.com), rode `npm install` e teste a importação de
  planilha no almoxarifado.
- **`.npmrc`:** mantém `legacy-peer-deps=true` por causa de um conflito de peer do `ajv`; o
  motivo está comentado no arquivo.

## Contribuindo

- Branch `tipo/descricao` (`feat/`, `fix/`, `chore/`, `refactor/`) e PR para a `main`.
- Commits em português: `tipo(escopo): descrição`.
- O hook de commit roda o ESLint nos arquivos alterados. Rode `npm run lint`, `npm test` e
  `npm run build` antes de abrir o PR: o CI repete esses passos.
- O PR já abre com um modelo (`.github/pull_request_template.md`): preencha o que muda, como testar
  e o checklist.
- As tarefas em andamento estão em `TASKS.md`.
