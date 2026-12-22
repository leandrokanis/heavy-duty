# ADR-043: Prescrição da carga pelo esforço

| Campo | Valor |
|---|---|
| Status | Aceita |
| Data | 2026-12-21 |
| Decisor | PO |
| Requisitos relacionados | F21, US-F21-01, US-F21-03, US-F21-06, D114, ADR-010, ADR-026, ADR-033, ADR-034 |

Elaborada com apoio de IA, a partir das decisões delegadas pelo PO em 2026-12-21. Sujeita a revisão humana.

## Contexto

O programa do PO prescreve o esforço de cada exercício pelo RPE e, nos exercícios principais, a carga por uma faixa de porcentagem do 1RM, como "4 repetições, RPE 7, 75% a 80%" (D114). Até a F21, o exercício do programa só guardava séries, alvo, carga e descanso (`planned_exercises`), e a carga da primeira série vinha do último treino ou do programa (US-F03-01).

A carga precisa aparecer na academia sem sinal (Q09, ADR-021), e a API e o celular precisam chegar ao mesmo valor, porque a série congela o plano do momento do registro (ADR-033) e os pontos são relativos a esse plano.

## Decisão

O exercício do programa ganha o RPE-alvo e a faixa de %1RM, o planejador informa o 1RM pelo Claude, e a carga-alvo sai de uma regra pura do pacote `@heavy-duty/game`, usada pela API e pelo app web.

- **RPE em décimos.** O RPE-alvo fica em inteiro, em décimos de ponto: `75` é RPE 7,5. Valores de 10 a 100, de meio em meio ponto (múltiplos de 5). Nulo quer dizer "sem RPE-alvo". A API recusa outro valor com `planned_exercise_rpe_invalid`. A tela mostra "RPE 7,5".
- **Faixa em permil.** A faixa de %1RM fica em dois inteiros em permil, `one_rep_max_min_permille` e `one_rep_max_max_permille`: "82,5% a 87,5%" é `825` e `875`. Valores de 1 a 1000, com o mínimo até o máximo, os dois juntos ou nenhum, só em exercício de repetição. A API recusa outro valor com `planned_exercise_one_rep_max_invalid`. Uma porcentagem só ("80%") é a faixa de `800` a `800`.
- **1RM informado.** A tabela `informed_one_rep_maxes` guarda um 1RM por exercício de repetição, em gramas, com o instante em que o planejador informou. A ferramenta `set_one_rep_max` grava direto, sem prévia, como `set_weekly_goal`: a mudança não apaga histórico (ADR-026). O 1RM informado só vale enquanto o exercício não tem série de trabalho com repetições e carga antes do instante de referência; a resposta da ferramenta diz a fonte em uso (`informed` ou `sets`).
- **Carga-alvo.** Os limites da faixa em gramas são `1RM × permil ÷ 1000`. A carga-alvo é o menor múltiplo do passo de carga (2,5 kg, `loadStepG`) dentro da faixa; sem múltiplo dentro, é o múltiplo mais perto do meio da faixa. Exemplo: 1RM de 140 kg e faixa de 75% a 80% dão a faixa de 105 kg a 112 kg e a carga-alvo de 105 kg. A conta usa só inteiros e uma divisão no fim.
- **Primeira série.** A carga-alvo preenche a carga da primeira série do exercício no treino. Da segunda série em diante, a carga passa da série anterior, como antes. O exercício com faixa e sem 1RM se comporta como o exercício sem faixa: carga do último treino ou do programa.
- **Regra no pacote.** `packages/game/src/prescription.rules.ts` (`oneRepMaxOfSet`, `estimatedOneRepMaxOf`, `oneRepMaxOf`, `availableOneRepMaxOf`, `targetLoadGOf`, `prescribedLoadGOf`) e `prescription.config.ts` (`PRESCRIPTION_CONFIG`, com `loadStepG`, `recentWindowDays` e `maxRepsToFailure`). O passo de carga do ajuste por arrasto do app web lê `loadStepG`.
- **Sem sinal.** O `GET /api/today` entrega, por exercício de repetição, as entradas do 1RM em `oneRepMaxInput`: `informedG` e `workSets`, as séries de trabalho do exercício nos 28 dias que terminam na última série de trabalho. O app web congela as entradas no início do treino, com o resto do treino do dia, e calcula a carga-alvo com o `startedAt` do treino. A API grava a dela com a mesma função e o mesmo instante.
- **Treino do dia.** O `GET /api/today` também devolve a carga já calculada para o instante da leitura, com `loadSource: 'one_rep_max'`, para a lista de letras. A tela de treino recalcula com o início do treino.
- **Módulo da API.** O 1RM e a carga-alvo ficam no módulo `apps/api/src/modules/prescription`, que não é do programa nem do treino.

## 1RM estimado (US-F21-03)

- **1RM da série.** Fórmula de Epley com as repetições na reserva: as repetições até a falha são `reps + (10 − RPE)`. Em inteiros, `round(loadG × (300 + 10 × reps + (100 − rpeTenths)) ÷ 300)`, com uma divisão só no fim, para a API e o celular arredondarem igual. Com até 1 repetição até a falha (1 repetição a RPE 10), o 1RM é a própria carga. A série sem RPE, como as gravadas antes da F21, vale RPE 10, e a estimativa fica igual ou abaixo da real. A série com mais de 12 repetições até a falha fica fora (`maxRepsToFailure`). Só entram séries de trabalho de exercício de repetição com carga acima de 0. Exemplo: 100 kg × 5 a RPE 8 dão 123,333 kg.
- **Janela e pesos.** O 1RM estimado do exercício é a média ponderada das séries dos 28 dias antes do instante de referência (`recentWindowDays`), arredondada ao grama com uma divisão só. A série pesa `28 − idade em dias inteiros`: a de hoje pesa 28, a de 27 dias pesa 1, e a de 28 dias ou mais fica fora. A média é por série, não pela melhor série do treino: o RPE já corrige o cansaço das séries seguintes. O peso linear dispensa `Math.exp`, que pode diferir entre o motor do Node e o do Safari (ADR-034).
- **Instante de referência.** O início do treino (`startedAt`) durante o treino, e o instante da consulta fora dele. As séries do treino em andamento não entram, e a carga-alvo muda de um treino para o outro (D114).
- **Precedência.** Com série de trabalho na janela, vale a estimativa; sem série de trabalho antes da referência, vale o 1RM informado; sem nenhum dos dois, não há 1RM (`oneRepMaxOf`, com a fonte `sets` ou `informed`). A estimativa é derivada do histórico, sem tabela (ADR-010): a correção de uma série antiga muda a estimativa dali em diante, sem mudar o plano congelado das séries já gravadas (ADR-033).
- **Consulta.** A tela da série mostra "1RM estimado 140 kg" abaixo da carga, no exercício de repetição com estimativa, ao 0,1 kg mais perto. A ferramenta `list_one_rep_maxes`, só de leitura, lista o 1RM em uso de cada exercício de repetição ativo que tem um, com a fonte, o número de séries da estimativa e a última série.

## Retomada (US-F21-06)

- **Pausa.** O exercício está em retomada quando tem série de trabalho no histórico e a última veio mais de 14 dias antes do início do treino (`pauseDays`). Com 14 dias exatos, não é retomada; o exercício nunca treinado também não. A pausa é por exercício, e todas as séries do exercício nesse treino mostram "Retomada" na tela da série.
- **1RM antes da pausa.** A estimativa com a referência na última série de trabalho, essa série incluída. A pausa de mais de 28 dias continua com 1RM: as entradas congeladas no início do treino são as séries dos 28 dias que terminam na última série.
- **Primeira série com faixa.** A faixa se aplica sobre 90% do 1RM antes da pausa (`comebackLoadPercent`). Exemplo: 1RM de 140 kg antes da pausa e faixa de 75% a 80% dão a faixa sobre 126 kg e a carga-alvo de 95 kg. A tela mostra "75–80% de 126 kg".
- **Séries seguintes com faixa.** Depois da primeira série de trabalho do exercício no treino, o 1RM é a média, com peso igual, do 1RM de cada série do próprio treino, sem a redução e limitado ao 1RM antes da pausa. A carga-alvo recalculada substitui a carga passada da série anterior. Exemplo: 95 kg × 4 a RPE 9 estimam 110,833 kg, e a série seguinte vem com 85 kg.
- **Sem faixa.** A carga da primeira série é 90% da carga da última série de trabalho, arredondada para baixo ao passo de 2,5 kg: 14 kg dão 12,5 kg. Da segunda série em diante, a carga passa da série anterior, e o plano congelado continua a carga do programa (ADR-033).
- **Plano congelado.** No exercício com faixa, a API congela a carga-alvo da retomada com as entradas antes do início do treino e as séries do próprio treino gravadas antes da série (`plannedLoadAtRecord`). Com a fila em ordem (ADR-021), o celular e a API chegam ao mesmo valor, e os pontos da série seguem esse plano.
- **Treino do dia.** O `TodayExercise` ganha `comeback`, calculado no instante da leitura, com a carga já reduzida em `loadG`. O app web decide de novo com o início do treino, pelas entradas congeladas: não reduz outra vez a carga da cópia, e, se a cópia veio com `comeback` e o início não é retomada, usa a carga da última série de trabalho.
- **Regra no pacote.** `isComebackOf`, `comebackOneRepMaxOf`, `comebackLoadGOf` e `prescribedLoadGOf`, que recebe as séries do treino, em `prescription.rules.ts`; `pauseDays` e `comebackLoadPercent` em `PRESCRIPTION_CONFIG`.

## Consequências

- O planejador prescreve o esforço pelo Claude, e o atleta vê o RPE-alvo e a carga pela faixa na série, inclusive sem sinal.
- Sem RPE-alvo e sem faixa, o exercício se comporta como antes em todo o app.
- O passo de carga e a janela das séries passam a morar no pacote. Mudar um parâmetro exige publicar as imagens da API e do app web, como as regras do jogo (ADR-034).
- Com uma cópia velha do treino do dia, a carga do celular pode diferir da carga que a API grava; o plano congelado da API é o que vale para os pontos (ADR-034).
- Com séries só fora da janela, o exercício entra em retomada, com a carga-alvo sobre 90% do 1RM antes da pausa: o 1RM informado não volta a valer.
- A redução de 90% e a pausa de 14 dias são valores iniciais a calibrar com o uso (D114); mudar um deles exige publicar as duas imagens (ADR-034).
- As séries antigas, sem RPE, deixam a estimativa baixa nas primeiras semanas, até as séries novas, com RPE, entrarem na janela.

## Alternativas consideradas

- **RPE em meio ponto (`19` para 9,5).** Descartada: o décimo é mais legível e mantém a regra de inteiro na menor unidade.
- **Faixa em porcentagem inteira.** Descartada: o programa do PO usa meio por cento ("82,5%").
- **Carga-alvo no meio ou no topo da faixa.** Descartada: o limite inferior é a escolha segura, e o atleta sobe a carga por arrasto.
- **Carga-alvo calculada só na API.** Descartada: a carga não apareceria sem sinal.
- **1RM informado só na US-F21-03.** Descartada: a US-F21-01 não seria testável sozinha.
- **Peso exponencial pela idade da série.** Descartada: `Math.exp` pode diferir entre motores, e o peso linear já dá mais peso às séries novas.
- **Melhor série de cada treino na média.** Descartada: a regra fica mais complexa, e o RPE já corrige o cansaço das séries seguintes.
- **Tela de exercício para consultar o 1RM.** Descartada nesta história: o app não tem tela de exercício, e a tela da série já mostra a estimativa.
- **Retomada sem limite pelo 1RM antes da pausa.** Descartada: uma primeira série fácil subiria a carga acima do que o atleta fazia antes da pausa.
