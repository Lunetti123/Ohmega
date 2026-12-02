## O que muda

<!-- Em poucas linhas: o que este PR faz e por quê. Cite a tarefa do TASKS.md, se houver. -->

## Como testar

<!-- Passo a passo para quem vai revisar. Diga em que tela e com qual cargo você testou.
     Se mexeu na interface, confira em 360 px e em 1280 px e anexe um print. -->

1.
2.

## Checklist

- [ ] `npm run lint` sem erros (se corrigiu erros antigos, rodei `npx eslint . --prune-suppressions` e commitei o `eslint-suppressions.json`)
- [ ] `npx tsc -b` sem erros
- [ ] `npm test` passando, com teste novo para regra de negócio nova
- [ ] `npm run build` passando
- [ ] Sem `any` novo e sem `@ts-ignore`
- [ ] Sem hex solto e sem emoji na interface: só tokens do tema
- [ ] Texto no tom do guia: "você", frases curtas, erro diz o que fazer, sem piada em login, erro ou exclusão
- [ ] Sem segredo no código, no SQL ou neste PR: chave, token, senha, e-mail ou nome de pessoa real
- [ ] Migrations, se houver: nome com 14 dígitos (`AAAAMMDDHHMMSS_descricao.sql`), versão única e nenhuma migration antiga editada
