# Convenção de Git

## Resumo

Este documento define as branches principais, o nome das branches, o formato das mensagens de commit, o pull request de uma tarefa para a `dev` e o pull request de release para a `main` (ADR-042).

## 1. Linguagem de requisitos

As palavras-chave seguem o BCP 14 [RFC2119] [RFC8174], com a tabela de `docs/convencoes/comentarios.md`, Seção 2. Elas têm esse sentido só quando aparecem em caixa alta.

## 2. Branches principais

| Branch | Papel |
|---|---|
| `dev` | Branch de desenvolvimento e branch padrão do repositório. Recebe cada tarefa por pull request (Seção 5) |
| `main` | Produção. Recebe cada release por pull request da `dev` (Seção 6), e cada merge publica as imagens e faz o deploy (ADR-028, ADR-042) |

- A `dev` DEVE receber código só por pull request de uma branch de trabalho. Ela NÃO DEVE receber push direto nem push forçado.
- A `main` DEVE receber código só por pull request da `dev`. Ela NÃO DEVE receber push direto nem push forçado.

## 3. Nome de branch

Cada tarefa DEVE ter uma branch de trabalho própria, criada a partir da `dev`. A branch DEVE seguir o formato `<tipo>/<id-da-story>-<slug>`, com o tipo da Seção 4.2 e o slug em inglês e em kebab-case.

```text
feat/US-F03-02-one-tap-set
fix/US-F04-01-negative-load
docs/architecture-auth
```

O ID da story PODE faltar quando o trabalho não vem de uma story.

## 4. Mensagem de commit

A mensagem DEVE seguir o Conventional Commits 1.0.0 [CONVENTIONAL] e DEVE estar em inglês.

### 4.1. Formato

```text
<tipo>(<escopo>)!: <assunto>

<corpo>

<rodapé>
```

| Parte | Regra |
|---|---|
| Tipo | OBRIGATÓRIO. Um dos tipos da Seção 4.2 |
| Escopo | DEVERIA estar presente. Um dos escopos da Seção 4.3 |
| `!` | DEVE estar presente quando o commit quebra compatibilidade |
| Assunto | OBRIGATÓRIO. Imperativo, em minúscula, até 72 caracteres na linha inteira, sem ponto final |
| Corpo | PODE estar presente. Diz o motivo da mudança, não o que o diff já mostra. Separado do assunto por uma linha em branco |
| Rodapé | `Refs: <id-da-story>` quando há story. `BREAKING CHANGE: <descrição>` quando há `!` |

### 4.2. Tipos

| Tipo | Uso |
|---|---|
| `feat` | Comportamento novo para o usuário ou para o cliente MCP |
| `fix` | Correção de defeito |
| `docs` | Só documentação |
| `test` | Só testes, sem mudança de comportamento |
| `refactor` | Mudança de código sem mudança de comportamento |
| `perf` | Mudança que reduz tempo ou consumo, sem mudança de comportamento |
| `build` | Sistema de build, dependências e configuração de pacote |
| `ci` | Configuração da integração contínua |
| `chore` | Manutenção que não cabe nos outros tipos |
| `revert` | Reversão de um commit. O corpo DEVE trazer o hash do commit revertido |

### 4.3. Escopos

| Escopo | Área |
|---|---|
| `ui` | `apps/ui` |
| `api` | `apps/api`, exceto o servidor MCP |
| `mcp` | Servidor e ferramentas MCP |
| `e2e` | `e2e/` |
| `docs` | `docs/` e arquivos Markdown da raiz |
| `deps` | Atualização de dependência |
| `repo` | Configuração da raiz do monorepo |

Um commit DEVERIA tocar um escopo só. Se o commit precisa de dois escopos, o escopo PODE ficar de fora.

### 4.4. Exemplos

```text
feat(api): dedupe sets by idempotency key

A double tap on "done" sent two requests with the same key.

Refs: US-F03-02
```

```text
fix(ui): keep load at zero on downward drag

Refs: US-F04-01
```

```text
feat(mcp)!: rename list_history to list_workouts

BREAKING CHANGE: clients that call list_history must call list_workouts.
```

### 4.5. Apoio de IA

O commit feito com apoio de IA DEVERIA ter o rodapé `Co-Authored-By` da ferramenta.

### 4.6. Verificação automática

A mensagem de commit ainda não tem verificação automática. A verificação entra no scaffold da onda 1 [a confirmar: commitlint com `@commitlint/config-conventional`, no hook `commit-msg` e na CI].

## 5. Pull request para a dev

1. Crie a branch de trabalho a partir da `dev` atualizada.
2. Ao terminar, rebaseie a branch na `dev` atualizada. A tarefa DEVERIA ter um commit só; junte os commits da tarefa antes do rebase.
3. Envie a branch ao GitHub. O workflow de CI roda no push de qualquer branch (`docs/qualidade.md`).
4. Abra o pull request com base `dev`. O pull request DEVE usar o modelo de `.github/pull_request_template.md`.
5. O pull request DEVE ter os checks verdes antes do merge. O mantenedor faz o merge pelo GitHub (ADR-042).
6. Depois do merge, apague a branch de trabalho, local e remota.

```sh
git switch dev && git pull --ff-only
git switch -c feat/US-F07-01-group-window
# ... commits da tarefa ...
git fetch origin && git rebase origin/dev
git push -u origin feat/US-F07-01-group-window
gh pr create --base dev --head feat/US-F07-01-group-window
# depois do merge pelo GitHub:
git switch dev && git pull --ff-only
git branch -D feat/US-F07-01-group-window && git push origin --delete feat/US-F07-01-group-window
```

O `git pull --ff-only` acima só atualiza a cópia local da `dev` e não envia nada ao GitHub.

O "Closes #N" do pull request fecha a issue no merge, porque a `dev` é a branch padrão.

O pull request de contribuição externa e o do Dependabot apontam para a `dev` e seguem o mesmo caminho: CI verde e merge pelo GitHub.

## 6. Pull request de release para a main

- O pull request da `dev` para a `main` é uma nova release, e é o ponto da revisão humana de código (`docs/qualidade.md`). Uma correção urgente da produção também entra por uma release.
- O pull request DEVE usar o modelo de `.github/pull_request_template.md` e listar as stories e as correções da release.
- O pull request DEVE passar nas verificações de `docs/qualidade.md` antes do merge.
- O PO faz o merge. A `main` NÃO DEVE receber push direto.
- A ADR-042 recomenda o tipo "Create a merge commit": os commits da `dev` entram na `main` com o mesmo hash. O rebase pelo GitHub cria cópias dos commits e faz a `main` divergir da `dev`. A escolha do tipo de merge e as regras de proteção das branches são configuração do PO.
- O "Closes" do pull request de release não fecha issue, porque a `main` não é a branch padrão. A issue fecha no merge do pull request para a `dev`.

```sh
gh pr create --base main --head dev
```

## 7. Referências

- [RFC2119] Bradner, S., "Key words for use in RFCs to Indicate Requirement Levels", BCP 14, RFC 2119, março de 1997, https://www.rfc-editor.org/info/rfc2119.
- [RFC8174] Leiba, B., "Ambiguity of Uppercase vs Lowercase in RFC 2119 Key Words", BCP 14, RFC 8174, maio de 2017, https://www.rfc-editor.org/info/rfc8174.
- [CONVENTIONAL] "Conventional Commits 1.0.0", https://www.conventionalcommits.org/en/v1.0.0/.
