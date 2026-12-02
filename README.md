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
Auth e Storage) e Vercel. Testes com Vitest.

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
  lib/          acesso ao Supabase, autenticação, CSV, importação do almoxarifado, e-mail, push
  hooks/        hooks reutilizáveis
  stores/       estado global (Zustand)
  data/         changelog exibido na tela de Atualizações
  types/        tipos compartilhados
  test/         testes
public/         arquivos estáticos
supabase/
  migrations/   SQL aplicado ao banco (ver TASKS.md: a baseline ainda será refeita)
  reference/    políticas de RLS aplicadas à mão
```

## Banco e deploy

- **Supabase:** a segurança depende das políticas de RLS. O retrato delas está em
  `supabase/reference/rls-policies.sql`; o histórico de alterações, em `supabase/migrations/`.
- **Vercel:** o `vercel.json` faz o rewrite para a SPA e define os cabeçalhos de segurança.
  As variáveis de ambiente ficam no painel da Vercel.
- Quem sobe para a `main` publica em produção. Trabalhe em branch e abra PR.

## Contribuindo

- Branch `tipo/descricao` (`feat/`, `fix/`, `chore/`, `refactor/`) e PR para a `main`.
- Commits em português: `tipo(escopo): descrição`.
- O hook de commit roda o ESLint nos arquivos alterados. Rode `npm run lint`, `npm test` e
  `npm run build` antes de abrir o PR.
- As tarefas em andamento estão em `TASKS.md`.
