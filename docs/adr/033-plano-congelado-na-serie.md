# ADR-033: Plano congelado na série

| Campo | Valor |
|---|---|
| Status | Aceita |
| Data | 2026-11-24 |
| Decisor | PO |
| Requisitos relacionados | F10, US-F10-01, US-F10-02, D41, D54, D57, ADR-010 |

Elaborada com apoio de IA, a partir do plano da onda 6a aprovado pelo PO em 2026-11-24. Sujeita a revisão humana.

## Contexto

Os pontos da série são relativos ao plano: a série que bate o planejado vale 10 (D41), e a razão entre o feito e o planejado usa a carga com as repetições, as repetições sozinhas ou os segundos (D57). O ganho do grupo também depende das séries planejadas do grupo na letra (D54).

Hoje a série não guarda o plano do momento:

- `workout_sets` tem só `planned_exercise_id`, com `ON DELETE SET NULL` (`apps/api/src/db/schema.ts`; `docs/arquitetura/dados.md`).
- A ferramenta `update_planned_exercise` altera a linha de `planned_exercises` no lugar (`apps/api/src/modules/programs/program.repository.ts`).
- Pela ADR-010, a API recalcula o jogo do histórico a cada leitura. Sem o plano na série, o recálculo usaria o plano atual: mudar o alvo pelo MCP mudaria os pontos e os níveis passados, e remover o exercício da letra deixaria a série sem plano.

A letra treinada já segue a mesma lógica: fica no treino mesmo se sair do programa (`workouts.letter`).

## Decisão

A série guarda o plano do momento do registro em três colunas novas de `workout_sets`: `planned_load_g`, `target_reps` e `target_seconds`. Detalhes que o código segue:

- **Gravação no registro.** A API lê o plano pelo `plannedExerciseId` da série e grava as três colunas na mesma transação do registro. O corpo do `POST /api/workouts/{workoutId}/sets` não muda.
- **Fato, não fórmula.** O plano da série é um fato do momento, como a carga e as repetições feitas. A ADR-010 continua: a fórmula dos pontos e do nível segue recalculável, e só a entrada da fórmula fica congelada.
- **Medida do tipo.** `target_reps` fica preenchido no exercício de repetição e `target_seconds` no exercício por tempo, com a mesma regra de exclusão de `planned_exercises`. `planned_load_g` é inteiro em gramas, maior ou igual a 0 (regra 3 do `CLAUDE.md`).
- **Correção não muda o plano.** A correção da última série (US-F04-02) e a ferramenta `update_workout_set` trocam só os valores executados; o plano da série fica como no registro.
- **Séries antigas.** A migração preenche as séries já gravadas com o plano atual do exercício do programa. A série sem plano (exercício removido da letra, `planned_exercise_id` nulo) fica com as colunas nulas, e a regra do jogo trata a série sem plano como razão 1.
- **Migração.** As colunas entram na migração da US-F10-01 (`0010_workout_sets_plan.sql`, nome provisório), com o modelo em `docs/arquitetura/dados.md`.

## Adendo da US-F10-02: séries planejadas do grupo

Decidido pelo PO em 2026-11-24, pelo coordenador da onda 6a; a decisão continua Aceita. O ganho do grupo principal depende das séries planejadas do grupo na letra (D54), e o recálculo pela letra atual faria uma edição do programa mudar os níveis passados, contra o motivo desta ADR.

- **Coluna nova.** `workout_sets.planned_group_sets` guarda, em JSON, as séries planejadas na letra de cada grupo principal do exercício da série, como `{ "chest": 6 }`. A API conta na gravação da série, pela letra do treino, na mesma transação.
- **Séries antigas.** A migração `0011_workout_sets_group_plan` preenche as séries já gravadas pela letra atual do treino. A série de treino sem letra (`program_day_id` nulo) fica com a coluna nula.
- **Treino sem letra.** O recálculo conta as séries registradas do grupo, como principal, naquele treino.
- **O app web.** O provisório conta as séries planejadas do grupo na letra do treino do dia congelada no início do treino, a mesma letra que a API lê no registro.

## Adendo da US-F21-01: RPE-alvo e carga-alvo

Decidido pelo PO em 2026-12-21, nas decisões comuns da F21; a decisão continua Aceita. A série precisa guardar o esforço e a carga que o atleta viu, para os pontos ficarem relativos a esse plano (ADR-043).

- **Coluna nova.** `workout_sets.target_rpe_tenths` guarda o RPE-alvo do exercício do programa no instante do registro, em décimos, na mesma transação, como `target_reps`.
- **Carga-alvo como carga planejada.** No exercício com faixa de %1RM e com 1RM, `planned_load_g` guarda a carga-alvo do momento do registro, calculada com o início do treino como instante de referência (ADR-043). No exercício sem faixa, ou com faixa e sem 1RM, `planned_load_g` continua a carga do programa.
- **Faixa fora do plano congelado.** Nenhuma regra lê a faixa depois do registro, então a faixa não entra na série.
- **Corpo sem mudança.** O corpo do `POST /api/workouts/{workoutId}/sets` não ganha o plano: a API calcula a carga-alvo com a mesma função do app web.
- **Séries antigas.** A migração `0020_effort_prescription` deixa `target_rpe_tenths` nulo nas séries já gravadas, porque o RPE-alvo não existia no dia do registro.
- **Correção.** A correção da última série e `update_workout_set` continuam sem mudar o plano congelado.

## Consequências

- Editar o programa pelo MCP não muda pontos nem níveis passados, inclusive o número de séries da letra (adendo da US-F10-02).
- A regra do jogo recebe da série tudo o que precisa: o feito e o planejado.
- O preenchimento das séries antigas usa o plano atual, que pode ser diferente do plano do dia do registro. O erro fica só nas séries gravadas antes da migração.
- A série guarda dados repetidos do programa. O custo de espaço é pequeno com um usuário só.

## Alternativas consideradas

| Alternativa | Motivo da recusa |
|---|---|
| Usar o plano atual no recálculo | Mudar o alvo ou remover o exercício da letra mudaria os pontos e os níveis passados |
| Versionar `planned_exercises` (nova linha a cada mudança) | Mais tabelas e consultas para o mesmo efeito; a série já é o registro dos fatos |
| Guardar os pontos calculados na série | Contradiz a ADR-010: uma mudança de parâmetro exigiria migrar os pontos |
