# ADR-034: Regras do jogo em pacote compartilhado

| Campo | Valor |
|---|---|
| Status | Aceita |
| Data | 2026-11-24 |
| Decisor | PO |
| Requisitos relacionados | F10, F18, F21, NFR06, H10, Q09, D41, D56, ADR-001, ADR-008, ADR-010, ADR-021 |

Elaborada com apoio de IA, a partir do plano da onda 6a aprovado pelo PO em 2026-11-24. Sujeita a revisão humana.

## Contexto

Na onda 6a, os pontos aparecem no toque em "Próximo", a barra de nível cresce no descanso e a série que passa do recorde é marcada na hora (`docs/prd.md`, Seção 9, F10 e F18). O registro funciona sem sinal: a série entra na fila de envio e chega à API depois (ADR-021, H10). A Q09 (sinal na academia) segue em aberto.

Dois fatos do projeto entram em conflito com isso:

- O app web não guarda regra de negócio: validação de domínio, cálculo do jogo e gravação ficam na API (`docs/arquitetura/app-web.md`, "Responsabilidade").
- O estado do jogo é derivado do histórico, em funções puras do módulo `windows` da API (ADR-010).

Sem decisão nova, o atleta sem sinal fica sem pontos, sem barra e sem recorde até a fila esvaziar. A ADR-001 e a ADR-008 dizem que um pacote compartilhado só entra quando dois apps importarem o mesmo código, por meio de uma ADR nova.

## Decisão

As regras puras do jogo (pontos, nível, perda e recorde) e os parâmetros delas ficam no pacote `@heavy-duty/game`, em `packages/game`, usado pela API e pelo app web. A API continua a fonte da verdade, e o app web mostra um valor provisório até a fila esvaziar. Detalhes que o código segue:

- **Pacote novo.** A tabela de pacotes da ADR-008 ganha a linha `packages/game` → `@heavy-duty/game`. O pacote é privado, só tem funções puras e tipos, sem acesso a banco, rede, DOM ou relógio: recebe séries, catálogo, parâmetros e o instante, e devolve o resultado.
- **Parâmetros.** Ficam em `packages/game/src/game.config.ts`: pontos por série, teto da razão, multiplicador da janela, `outsideWindowPercent` (D52), custo do nível, nível máximo, faixas e perda por dia (D41, D43). A regra da janela não muda de lugar: segue em `apps/api/src/modules/windows/` (ADR-031).
- **API como fonte da verdade.** A API recalcula pontos, nível, perda e recorde do histórico a cada leitura, com as funções do pacote. O que a API devolve vale sobre o que o app web calculou. Esta ADR substitui a ADR-010 só no lugar dessas funções e dos parâmetros delas, que saem do módulo `windows`; o estado derivado do histórico continua.
- **Provisório no app web.** No início do treino, o app web congela o que a conta precisa: janelas, níveis, recordes e o plano de cada exercício (D56). Com esse estado e as séries do treino em andamento, calcula os pontos, a barra e o recorde na hora, inclusive sem sinal.
- **Troca pelo valor da API.** Quando a fila de envio esvazia, o app web busca de novo os dados do jogo na API e troca o provisório pelo valor dela.
- **Fila sem jogo.** Nada do jogo entra na fila de envio: a fila continua só com série, fim, pulo, correção e descarte (ADR-021, ADR-022, ADR-023, ADR-025, ADR-032).
- **Build.** O app web e os testes usam o código-fonte TypeScript do pacote (`transpilePackages` no Next). A imagem de produção da API compila o pacote para JavaScript antes de compilar a API, porque o Node não executa TypeScript dentro de `node_modules`.

## Adendo da onda 6b: sugestão da letra e nível geral

Decidido pelo PO em 2026-11-24, no plano da onda 6b; a decisão continua Aceita. A sugestão pelas janelas (US-F12-01) e o nível geral (US-F10-05) dependem do estado da janela de cada grupo, que muda com o relógio. O treino do dia precisa acompanhar a abertura das janelas sem nova leitura e sem sinal (Q09).

- **Regras no pacote.** O pacote ganha a sugestão da letra pelas janelas (D39, D69 a D71) e o nível geral com o grupo que limita (D29, D67, D68), em funções puras. Na onda 8, a D112 tirou do treino do dia o grupo que limita e o atalho da D68: o app web usa só o nível, e a `letterForGroupOf` continua no pacote para o aviso de queda da API (D84). Os pesos da sugestão ficam em `game.config.ts`.
- **Valor final no app web.** O app web calcula a sugestão e o nível geral no treino do dia, com as cópias da API (treino do dia, janelas e níveis) e o relógio do aparelho. O resultado é o valor final, não provisório: nenhum valor da API o substitui.
- **A API não calcula.** A API não devolve a sugestão pelas janelas nem o nível geral. O `suggestedLetter` de `GET /api/today` continua com a rotação da US-F03-01, e a regra do pacote usa essa letra como último desempate (D70) e como sugestão sem histórico.
- **Sem estado novo.** A sugestão e o nível geral não entram na fila de envio nem no banco.

Consequências do adendo:

- A sugestão e o nível geral acompanham a abertura das janelas pelo relógio do aparelho, inclusive sem sinal.
- A sugestão do celular e o `suggestedLetter` da API divergem por desenho: a letra da API passa a ser só a rotação.
- Uma cópia velha dos níveis muda só o desempate da sugestão e o nível geral, até a próxima leitura.
- A frase "o app web não guarda regra de negócio" ganha uma segunda exceção, em `docs/arquitetura/app-web.md`.

## Adendo da onda 7b: pontos do treino e posição no ranking

Decidido pelo PO em 2026-11-27, no plano da onda 7b; a decisão continua Aceita. O treino concluído mostra os pontos do treino e a posição no ranking pessoal do período, como "2º do período" (US-F19-02, D105). Hoje a API não calcula os pontos da série: `setPointsOf` só roda no celular, com o multiplicador mais alto entre os grupos principais, e o recálculo dos níveis da API refaz só o ganho do grupo.

- **Regras no pacote.** O pacote ganha `shownSetPointsOf`, os pontos mostrados da série, com o multiplicador mais alto entre os grupos principais do exercício (D55, D56, D65), e `rankOf`, a posição de um total de pontos entre os treinos do período, com empate que divide a posição (D105). O app web troca a conta própria por essas funções.
- **Recálculo da API.** O recálculo dos níveis da API passa a devolver também os pontos mostrados de cada série, com o mesmo bônus do celular, e aceita um instante de corte, para o retrato do período (ADR-039). Os níveis que a API devolve não mudam.
- **Provisório no treino concluído.** No início do treino, o app web congela também o ranking do período. No treino concluído, mostra os pontos do treino e a posição provisórios, com `shownSetPointsOf` e `rankOf` sobre esse estado, e troca pelos valores da API quando a fila de envio esvazia, como os outros provisórios desta ADR.
- **O resto fica na API.** Período, sequência de semanas, retrato, medalhas e resumo semanal ficam na API, porque o celular só lê o resultado (ADR-039, ADR-040, ADR-041).

Consequências do adendo:

- Os pontos do treino e a posição aparecem no treino concluído sem sinal, com a mesma conta da API.
- A API passa a calcular os pontos da série, o que alimenta o ranking, os pontos da semana, o retrato, as medalhas e o resumo semanal.
- A posição provisória usa o ranking congelado no início do treino, e o recálculo da API pode diferir dela, como numa correção de série feita pelo Claude no meio do treino; a troca pelo valor da API fecha a diferença.

## Adendo da US-F21-01: prescrição da carga

Decidido pelo PO em 2026-12-21, nas decisões comuns da F21; a decisão continua Aceita. A carga-alvo pela faixa de %1RM precisa aparecer na academia sem sinal, com o mesmo valor que a API congela na série (ADR-043).

- **Regras no pacote.** O pacote ganha `prescription.rules.ts` (`availableOneRepMaxOf`, `targetLoadGOf`, `prescribedLoadGOf`) e `prescription.config.ts` (`PRESCRIPTION_CONFIG`), à parte de `GAME_CONFIG`, porque a prescrição não é regra do jogo.
- **Entradas congeladas.** O app web congela no início do treino as entradas do 1RM que o `GET /api/today` entrega (`oneRepMaxInput`) e calcula a carga-alvo com o início do treino. A API grava a dela na série com a mesma função e o mesmo instante (adendo da ADR-033).
- **Passo de carga.** O passo do ajuste por arrasto da carga (`DRAG_STEPS.loadG`) lê `PRESCRIPTION_CONFIG.loadStepG`, para a carga-alvo cair nos mesmos passos da roda.

Consequências do adendo:

- A carga-alvo aparece sem sinal e não diverge entre a API e o celular, salvo com uma cópia velha do treino do dia; o plano da API vale para os pontos.
- Mudar o passo de carga ou a janela das séries exige publicar as imagens da API e do app web.

## Adendo da US-F21-05: pontos pela aderência ao RPE-alvo

Decidido pelo PO em 2026-12-22, nas decisões comuns da F21 (DC-13); a decisão continua Aceita. A série rende menos pontos quando o RPE real fica bem abaixo do RPE-alvo congelado na série, e o celular e a API precisam chegar ao mesmo valor.

- **Fator de esforço.** O pacote ganha `effortPermilleOf`, o fator da série em permil: 1000 sem RPE real ou sem RPE-alvo, e com o RPE real até 1 ponto abaixo do alvo ou acima dele; abaixo disso, perde 25 permil por décimo de RPE, até o mínimo de 500. Com RPE-alvo 8, o RPE 6 dá 750 e o RPE 5 dá 500. Os parâmetros ficam em `GAME_CONFIG` (`effortToleranceRpeTenths`, `effortPermilleLostPerRpeTenth` e `minEffortPermille`).
- **Um ponto de mudança.** O fator entra em `planRatioOf`, depois do teto de 200% (D41), então os pontos da série (`setPointsOf`, `shownSetPointsOf`) e o ganho do grupo (`groupGainOf`) recebem o mesmo fator (D54). O multiplicador da janela, o bem-vindo de volta e a memória muscular continuam por cima do fator.
- **Aritmética.** A razão continua uma fração de inteiros com uma divisão só. A fração do fator entra reduzida (875 permil é 7/8), para o numerador não passar de `Number.MAX_SAFE_INTEGER` com uma série no teto e em dobro.
- **Entradas.** A série leva o RPE real na medida (`SetMeasure.rpeTenths`) e o RPE-alvo congelado no plano (`SetPlan.targetRpeTenths`). O recálculo da API lê `rpe_tenths` e `target_rpe_tenths`, e o app web passa o RPE da série e o RPE-alvo do exercício ao provisório.

Consequências do adendo:

- A série gravada antes da F21, sem RPE, fica com fator cheio: os pontos e os níveis do histórico não mudam.
- A correção do RPE da última série muda os pontos provisórios no celular e os pontos e níveis recalculados pela API.
- A janela não muda com o esforço.

## Adendo da US-F21-04: aquecimento na fila

Decidido pelo PO em 2026-12-21, nas decisões comuns da F21; a decisão continua Aceita. A fila de envio ganha o item `warmup`, a série de aquecimento (ADR-044).

- **Fila sem jogo.** A lista da fila passa a ser série, aquecimento, fim, pulo, correção e descarte. O aquecimento continua fora do jogo: não rende pontos, não enche a barra de progresso e não entra no replay do app web nem no da API.

Consequências do adendo:

- Os pontos provisórios do treino concluído não mudam com o aquecimento, e a troca pelos pontos da API continua só com a fila vazia.

## Consequências

- Pontos, barra e recorde aparecem na academia sem sinal, com a mesma regra da API.
- A API e o app web não divergem na fórmula, porque usam o mesmo código. Podem divergir no estado: o provisório usa o que foi congelado no início do treino, e a API usa o histórico inteiro. A troca quando a fila esvazia fecha a diferença.
- A frase "o app web não guarda regra de negócio" passa a ter uma exceção: o app web executa as regras puras do jogo do pacote, só para o provisório. Validação de domínio e gravação continuam na API.
- O pacote mexe no build do Next, nas imagens Docker de `infra/` e no CI.
- Mudar um parâmetro em `game.config.ts` exige publicar as duas imagens, a da API e a do app web, para o provisório seguir a regra nova.

## Alternativas consideradas

| Alternativa | Motivo da recusa |
|---|---|
| O app web só mostra o jogo depois do envio | Apaga o retorno na academia sem sinal (Q09 em aberto), justo no toque em "Próximo" que a F10 pede |
| Regras duplicadas na API e no app web | Duas fórmulas para manter iguais à mão; a calibração da ADR-010 mudaria uma e esqueceria a outra |
| O app web calcula e envia os pontos pela fila | Contradiz a ADR-010: os pontos guardados não mudariam com a fórmula, e a API teria de confiar no cliente |
| Regras no módulo `windows` da API, importadas pelo app web | O app web passaria a depender do código da API, com banco e servidor no mesmo pacote |
