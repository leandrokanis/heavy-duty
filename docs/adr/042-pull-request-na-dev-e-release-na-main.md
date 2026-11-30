# ADR-042: Pull request para a dev e release por pull request para a main

| Campo | Valor |
|---|---|
| Status | Aceita |
| Data | 2026-11-30 |
| Decisor | PO |
| Requisitos relacionados | ADR-028, ADR-029, ADR-030, `docs/convencoes/git.md`, `docs/qualidade.md`, `docs/arquitetura/implantacao.md` |

Redigida com apoio de IA, a partir da decisão do PO em 2026-11-30. Sujeita a revisão humana.

## Contexto

Pela ADR-029 e pela ADR-030, a tarefa entrava na `dev` por merge fast-forward feito pelo mantenedor, sem PR, e a `main` avançava até a `dev` por `git push origin dev:main`, com a isenção de administrador da proteção.

Em 2026-11-29, o PR #75, da `dev` para a `main`, foi integrado por rebase pelo GitHub. O rebase criou cópias dos commits da `dev`, com outros hashes: o `b675be8` da `main` tem a mesma árvore do `21dafd1` da `dev`. O PR #79, da branch `release/body-map-v3` para a `main`, entrou do mesmo jeito. As duas branches divergiram desde o `592cf20`, com o mesmo conteúdo: a ponta da `main` (`a210dc9`) e a da `dev` (`05be88a`) têm a mesma árvore. O PR #1 já tinha causado a mesma divergência (ADR-029, Contexto).

Na consulta feita durante a redação desta ADR, o repositório tinha o merge commit desligado e o squash e o rebase ligados.

Em 2026-11-30, o PO decidiu: "O fluxo de PRs está errado. PR da branch de trabalho para a dev. PR da dev para a main é uma nova release."

## Decisão

Toda mudança entra na `dev` por PR a partir de uma branch de trabalho, e cada PR da `dev` para a `main` é uma nova release, integrada pelo PO.

- **Branch de trabalho.** Toda mudança nasce numa branch de trabalho criada a partir da `dev`, com o nome de `docs/convencoes/git.md`, Seção 3.
- **Integração na `dev`.** A branch de trabalho entra na `dev` por PR com base `dev`, com o modelo `.github/pull_request_template.md` e o CI verde. O mantenedor faz o merge pelo GitHub. O merge fast-forward local e o push direto na `dev` saem do fluxo.
- **Release.** O PR da `dev` para a `main` é uma nova release. O PO faz o merge. Ninguém faz push direto na `main`. O merge na `main` publica as imagens e faz o deploy (ADR-028).
- **Revisão.** O PR para a `dev` passa pela revisão automática. A revisão humana continua no PR da release (`docs/qualidade.md`).
- **Dependabot e contribuição externa.** Os PRs apontam para a `dev` e entram pelo mesmo caminho: CI verde e merge pelo GitHub.
- **Configuração do GitHub.** A escolha dos tipos de merge e as regras de proteção das branches são configuração do PO. Esta ADR só recomenda:

| Item | Recomendação |
|---|---|
| PR de release (`dev` → `main`) | Tipo "Create a merge commit". Os commits da `dev` entram na `main` com o mesmo hash, e a `dev` continua ancestral da `main` |
| PR da branch de trabalho (`dev`) | Squash ou rebase, para a `dev` manter o histórico linear. A branch de trabalho é apagada depois do merge, e a cópia dos commits não diverge de nenhuma branch |
| Proteção da `dev` | Exige PR e os checks do CI, com histórico linear; bloqueia push forçado e remoção |
| Proteção da `main` | Exige PR e os checks do CI, sem histórico linear, para aceitar o merge commit; bloqueia push forçado e remoção, sem isenção de administrador |
| Tipos de merge do repositório | Merge commit ligado, além do squash ou do rebase. Um ruleset da `main` pode limitar o PR ao merge commit [a confirmar: opção de tipos de merge permitidos nos rulesets do GitHub] |

## Consequências

- Toda mudança tem um PR, com o modelo preenchido e o CI verde. O histórico do GitHub lista as mudanças de cada release.
- O "Closes" do PR para a `dev` fecha a issue, porque a `dev` é a branch padrão. O PR da release não fecha issue.
- O merge por rebase pelo GitHub, da `dev` para a `main`, cria cópias dos commits e faz as duas branches divergirem, como nos PRs #1, #75 e #79. Por isso a recomendação do merge commit no PR de release: os commits da `dev` continuam na `main` com o mesmo hash.
- Com o merge commit, a `main` tem um commit de merge por release, que a `dev` não recebe. A `dev` não precisa dele, porque toda mudança passa antes pela `dev`.
- A primeira release por merge commit religa as duas branches: o merge junta as cópias da `main` e os commits originais da `dev`. As cópias continuam no histórico da `main`. O conteúdo das duas pontas é igual hoje, e o merge não deveria ter conflito [a confirmar: no PR da próxima release].
- `git push origin dev:main` e a isenção de administrador saem do fluxo. A ADR-030 fica substituída na parte do fluxo.
- Correção urgente da produção também passa pela `dev`: branch de trabalho, PR para a `dev` e PR de release.

## Alternativas consideradas

| Alternativa | Motivo da recusa |
|---|---|
| Merge fast-forward na `dev` e na `main`, por push (ADR-029, ADR-030) | O PO decidiu por PR em toda integração. O push na `main` dependia da isenção de administrador |
| Rebase pelo GitHub no PR de release | Cria cópias dos commits, e a `main` diverge da `dev` (PR #75) |
| Squash no PR de release | Junta a release num commit que a `dev` não tem, e a `main` diverge da `dev` |
| Branch de release direto para a `main`, como no PR #79 | A release é o PR da `dev` para a `main` |
