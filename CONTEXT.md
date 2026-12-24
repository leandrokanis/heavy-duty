# Glossário do domínio

Termos do Heavy Duty, com o nome que cada termo tem no código. Use sempre o termo da coluna "Termo" na documentação e o da coluna "Código" no código. A coluna "Não usar" lista os sinônimos que causam confusão.

Os nomes da coluna "Código" são propostas até o scaffold da onda 1. Quem mudar um nome no código atualiza esta tabela no mesmo PR.

## Catálogo

| Termo | Definição | Código | Não usar |
|---|---|---|---|
| Grupo muscular | Conjunto de músculos que soma volume e progresso. O catálogo inicial tem 11: peito, costas, lombar, ombros, bíceps, tríceps, abdômen, quadríceps, posteriores de coxa, glúteos e panturrilhas | `MuscleGroup` | área, região, braço, perna, core |
| Músculo | Músculo ativado por um exercício. Cada músculo pertence a um grupo muscular | `Muscle` | — |
| Exercício | Movimento cadastrado, do tipo repetição ou tempo, que ativa um ou mais músculos principais e, opcionalmente, músculos secundários | `Exercise` | atividade, movimento |
| Músculo secundário | Músculo que o exercício ativa de forma auxiliar, como o tríceps no supino. Conta metade do volume para o grupo (proposta da Q08) | `role: 'secondary'`; na entrada do cadastro, `secondaryMuscleSlugs` | sinergista |
| Tipo de exercício | `repetição` (medido em repetições) ou `tempo` (medido em segundos) | `ExerciseKind = 'reps' \| 'time'` | modalidade |

## Programa

| Termo | Definição | Código | Não usar |
|---|---|---|---|
| Programa | Plano de treino com um objetivo e uma ou mais letras. Só um programa é o ativo por vez, e o programa criado passa a ser o ativo | `Program`, com `isActive` | ficha, rotina, plano |
| Objetivo | Finalidade do programa: força, hipertrofia ou resistência. Corrige o volume no cálculo da janela (ADR-031) | `Goal = 'strength' \| 'hypertrophy' \| 'endurance'` | meta |
| Letra | Divisão do programa (A, B, C…) com a lista de exercícios de um dia de treino e um nome livre opcional, como "Superior" | `ProgramDay`, com `letter` e `label` | treino A, split |
| Exercício do programa | Exercício dentro de uma letra, com séries, alvo, carga e descanso | `PlannedExercise` | — |
| Alvo | Repetições (exercício de repetição) ou segundos (exercício de tempo) por série | `targetReps`, `targetSeconds` | — |
| Carga | Peso usado na série. Guardada e trafegada como inteiro em gramas; a tela mostra em kg | `loadG` | peso |
| Descanso | Intervalo planejado entre séries, em segundos | `restSeconds` | pausa, intervalo |

## Execução

| Termo | Definição | Código | Não usar |
|---|---|---|---|
| Treino | Sessão realizada de uma letra, com data e séries registradas. Guarda a letra treinada, que continua no treino mesmo se a letra sair do programa | `Workout` | sessão, sessão de treino, sessão de acesso |
| Treino do dia | Tela inicial do atleta: um cartão por letra do programa ativo, com o nível do treino e a janela do treino, a letra sugerida para hoje (a seguinte à do último treino do programa) e os valores preenchidos de cada exercício (carga do último treino ou do programa, alvo do programa) | `Today`, `today` | treino de hoje, rotina do dia |
| Janela do treino | Janela de uma letra, tirada das janelas dos grupos principais da letra: abre quando a maioria (mais da metade) dos grupos já entrou em janela e fecha quando a maioria já saiu. Com menos da maioria dos grupos já treinados, a letra fica sem janela. Aparece na faixa do cartão do treino do dia (D115) | `letterWindowOf`, `LetterWindow` | janela da letra, janela geral |
| Nível do treino | Média dos níveis dos grupos principais da letra, com a fração da barra de cada grupo, ponderada pelas séries de trabalho planejadas de cada grupo na letra; o aquecimento não conta. O cartão mostra a parte inteira, e o anel, a fração até o próximo nível (D115) | `letterLevelOf`, `LetterLevel` | nível da letra, nível geral |
| Série | Execução registrada de um exercício, com carga e repetições ou tempo | `WorkoutSet` | set |
| Série de trabalho | Série que conta no treino: nos pontos, no ganho do grupo, no volume, na janela, no recorde e no 1RM. Distingue a série da série de aquecimento | `WorkoutSet`, tabela `workout_sets` | série válida |
| Série de aquecimento | Série registrada antes da primeira série de trabalho do exercício, só em exercício de repetição, sem descanso, sem RPE, sem pontos e sem marca de recorde. Fica à parte das séries de trabalho e não conta em nada; o programa define quantas, de 0 a 10. O treino encerrado antes só com aquecimento vira descarte (ADR-044) | `WarmupSet`, tabela `workout_warmup_sets`, `warmupSets` (programa), `kind: 'warmup'` (fila) | aquecer, série leve |
| Plano da série | Carga e alvo do exercício do programa no instante do registro, e as séries planejadas na letra de cada grupo principal do exercício, guardados na série. Não muda quando o programa muda nem com a correção da série, e é a base dos pontos e do ganho do grupo (ADR-033) | `planned_load_g`, `target_reps`, `target_seconds`, `planned_group_sets` | plano atual |
| Sequência do treino | Lista dos exercícios da letra em andamento, na ordem do programa, com o estado de cada um (feito, atual ou por fazer). O toque no controle do topo da tela de treino abre a lista, e o toque num exercício por fazer leva a ele | `SequenceSheet`, `sequenceOf` | roteiro, fila de exercícios |
| Encerrar | Ação do atleta que termina o treino antes da última série, pelo botão da sequência do treino e com confirmação. Grava o motivo "encerrado antes" | `endReason: 'ended_early'` | abandonar, sair do treino |
| Descartar | Ação do atleta que tira o treino em andamento do aparelho e do histórico, pelo botão da sequência do treino e com confirmação própria, que diz quantas séries saem. As séries saem da fila de envio, e a remoção do treino segue pela fila (ADR-032) | `discard` (ação e item da fila), `DiscardSheet` (folha), `phase: 'discarded'` | cancelar, abandonar, apagar |
| Tempo total | Tempo do treino desde o toque em "Começar": no controle do topo da tela de treino, em `m:ss` (`h:mm:ss` depois de 1 h), e no resumo do treino concluído, em minutos. O treino encerrado antes mostra o tempo total num aviso na lista de letras | `WorkoutClock`, `formatElapsedClock` | duração da sessão, cronômetro |
| Fim do treino | Instante e motivo com que o treino terminou: na última série (`completed`) ou encerrado antes (`ended_early`). Segue para a API pela fila local, depois das séries | `finish`, `finishedAt`, `endReason` | conclusão, término |
| Exercício pulado | Exercício que o atleta deixou para depois com a ação "Pular". Pode ser feito depois; o que resta pulado no fim do treino fica de fora | `skipped` (estado), `skip` (ação), `WorkoutSkip` e `workout_skips` (API) | ignorar, descartar |
| Ficaram de fora | Exercícios pulados e não feitos, listados na tela de treino terminado | `leftOutOf`, `LeftOutSummary` | não feitos, restantes |
| Passo | Ação do atleta no fluxo da academia que pede um toque: registrar a série, pular o descanso | — | etapa |
| Correção da última série | Troca da carga e da medida da última série registrada, pela folha que o botão da série abre no descanso e no treino concluído. A série mantém o número e o instante; a correção segue pela fila de envio, depois da série | `correctLastSet` (ação), `CorrectionSheet` (folha), `kind: 'correction'` (fila) | edição, desfazer |
| Descanso acelerado | Descanso que corre 3 vezes mais rápido enquanto o atleta segura o anel do cronômetro. Ao soltar, o descanso volta ao ritmo normal a partir do tempo que falta | `holdRest`, `releaseRest` (ações), `restHoldStartedAtMs` (estado) | adiantar, avanço rápido |
| Ajuste por arrasto | Mudança de carga, repetições ou tempo por arrasto, em passos fixos, sem teclado | `dragAdjust` | slider |
| Histórico | Conjunto dos treinos registrados | `history` | log |
| Apagar treino | Ação do atleta que tira do histórico um treino terminado, pelo detalhe do histórico no celular e com confirmação. Chama a API direto, só com conexão. Diferente de "remover", que é a ação do planejador pelo MCP (`remove_workout`, com prévia e código de confirmação) (ADR-032) | `deleteHistoryWorkout`, `DeleteWorkoutSheet` | remover (no celular), excluir |
| Fila de envio | Séries registradas no celular que aguardam a confirmação da API, guardadas no aparelho e enviadas em ordem de registro. A série que a API recusa por regra de domínio sai da fila e vira aviso | `pendingSets` | buffer, cache |
| Volume | Soma de carga × repetições por grupo muscular num intervalo. O exercício por tempo soma segundos à parte, fora do volume (D46) | `volume` | — |

## Esforço (F21)

| Termo | Definição | Código | Não usar |
|---|---|---|---|
| RPE | Escala de esforço percebido da série, de 1 a 10, com meio ponto: 10 é a falha, 8 deixa cerca de 2 repetições na reserva. Guardado como inteiro em décimos (`75` é RPE 7,5); a tela mostra "RPE 7,5" (ADR-043) | — | RIR |
| RPE-alvo | RPE que o programa prescreve para o exercício. Opcional; congelado na série no registro (adendo da ADR-033) | `targetRpeTenths` | RPE planejado |
| RPE real | RPE que o atleta registra na série, ajustado por arrasto na roda "RPE" da tela da série. Começa no RPE-alvo a cada série, ou vazio sem RPE-alvo, e não passa de uma série para a próxima. A correção da última série e `update_workout_set` trocam o RPE (adendo da ADR-025) | `rpeTenths` | RPE feito, esforço |
| Faixa de %1RM | Faixa de porcentagens do 1RM que prescreve a carga do exercício de repetição, como "75% a 80%". Guardada em permil (`750` e `800`), os dois limites ou nenhum | `oneRepMaxMinPermille`, `oneRepMaxMaxPermille` | intensidade, zona |
| 1RM informado | 1RM de um exercício que o planejador informa pelo Claude, um por exercício, em gramas. Vale só enquanto o exercício não tem série de trabalho no histórico | `InformedOneRepMax`, tabela `informed_one_rep_maxes`, ferramenta MCP `set_one_rep_max` | PR, recorde, máximo |
| 1RM estimado | 1RM de um exercício calculado pelas séries de trabalho dos 28 dias antes do instante de referência: Epley com as repetições na reserva em cada série, numa média ponderada que pesa mais as séries novas. Vence o 1RM informado; a tela da série mostra "1RM estimado 140 kg" (ADR-043) | `estimatedOneRepMaxOf`, `oneRepMaxOfSet`, `oneRepMaxOf`; ferramenta MCP `list_one_rep_maxes` | 1RM calculado, recorde |
| Carga-alvo | Carga da primeira série do exercício com faixa de %1RM e com 1RM: o menor múltiplo de 2,5 kg dentro da faixa aplicada ao 1RM, ou o mais perto do meio da faixa. Calculada com o início do treino e congelada na série como carga planejada; na retomada, também das séries seguintes (ADR-043) | `targetLoadG`, `targetLoadGOf`, `prescribedLoadGOf` | carga sugerida |
| Retomada | Volta a um exercício cuja última série de trabalho veio mais de 14 dias antes do início do treino. A carga-alvo aplica a faixa sobre 90% do 1RM antes da pausa e, depois da primeira série, sobre o 1RM das séries do próprio treino; sem faixa, a primeira série vem com 90% da última carga. A tela da série mostra "Retomada" (ADR-043) | `comeback`, `isComebackOf`, `comebackOneRepMaxOf`, `comebackLoadGOf` | volta, recomeço, deload |

## Acesso

| Termo | Definição | Código | Não usar |
|---|---|---|---|
| Chave de acesso | Credencial do atleta para entrar no app: uma passkey (WebAuthn) guardada no celular, confirmada com biometria ou senha do aparelho. O app aceita mais de uma | `AuthCredential` | senha, passkey, credencial |
| Sessão de acesso | Período em que o navegador fica autenticado depois da entrada, no cookie `hd_session`. Vence com 30 dias sem uso | `AuthSession` | sessão, login, token |
| Link de cadastro | Link de uso único, válido por 15 minutos, que o PO gera no servidor com `auth:enroll` para cadastrar uma chave de acesso | `EnrollmentToken` | convite, link mágico |

"Sessão" sozinha não é termo do domínio: o treino é `Workout`, e a autenticação é a sessão de acesso.

## Operação

| Termo | Definição | Código | Não usar |
|---|---|---|---|
| Execução de backup | Uma tentativa do backup diário ou sob demanda, com início, fim, situação (`succeeded` ou `failed`), tamanho da cópia em bytes e motivo da falha. Fica na tabela `backup_runs` | `BackupRun` | job, rodada |
| Situação do app | O que o planejador consulta sobre a operação do app: a execução de backup mais recente, a última bem-sucedida e as recentes | `SystemStatus` | saúde, health |

## Gamificação (ondas 5 a 7)

| Termo | Definição | Código | Não usar |
|---|---|---|---|
| Janela de atividade | Intervalo, por grupo muscular, em que treinar o grupo rende mais progresso. Abre depois de uma base mais o volume ajustado, com teto, e fecha a um prazo fixo do treino (ADR-031) | `ActivityWindow` | janela de treino |
| Estado da janela | Situação atual da janela de um grupo muscular, pelo último treino do grupo: descansando (`resting`, antes da abertura), em janela (`open`), esfriando (`cooling`, desde o fechamento) ou sem janela (`none`, grupo nunca treinado) | `WindowState` | fase, status |
| Relação com a janela anterior | Posição de um treino do grupo em relação à janela do treino anterior do mesmo grupo: `first` (sem treino anterior), `early` (antes de abrir), `in_window` (aberta) ou `late` (depois de fechar) | `WindowRelation` | — |
| Desfecho da janela | O que aconteceu com a janela de um treino: `used` (o próximo treino caiu nela), `replaced` (o próximo treino veio antes de abrir), `missed` (fechou sem treino), `open` (aberta agora) ou `pending` (abre depois de agora) | `WindowOutcome` | — |
| Janela aproveitada | Janela de um grupo muscular em que o grupo foi treinado enquanto ela estava aberta (desfecho `used`). Conta na semana do treino que caiu nela; a janela perdida conta na semana do fechamento (D72). A taxa por semana mede o O1 | `windowsUsed` | janela cumprida, janela batida |
| Esfriar | Estado do grupo muscular quando a janela passa sem treino. Enquanto esfria, o grupo perde nível aos poucos | `cooling` | zerar |
| Progresso | Barra por grupo muscular que cresce com o treino, mais dentro da janela, e esvazia enquanto o grupo esfria. Cheia, sobe o nível do grupo; vazia, o grupo cai um nível | `progress` | — |
| Volume ajustado | Volume vezes o fator do objetivo do programa (força 130%, hipertrofia 100%, resistência 75%). Entra só no cálculo da janela (ADR-031) | `adjustedVolume` | intensidade |
| Pontos | O que cada série rende, relativo ao plano e ao RPE-alvo: a série que bate o planejado no esforço do alvo vale 10; em dobro dentro da janela | `points` | XP, moedas |
| Fator de esforço | Parte dos pontos e do ganho do grupo que a série mantém pelo RPE real contra o RPE-alvo: cheio até 1 ponto abaixo do alvo e acima dele, e menos 2,5% por décimo abaixo disso, até a metade. Cheio na série sem RPE (adendo da ADR-034) | `effortPermilleOf`; parâmetros `effortToleranceRpeTenths`, `effortPermilleLostPerRpeTenth`, `minEffortPermille` | bônus de esforço |
| Pontos do treino | Soma dos pontos mostrados das séries de um treino. Ordenam o ranking pessoal e somam os pontos da semana; o treino concluído mostra o valor provisório até a fila de envio esvaziar (D102, D105, ADR-034) | `workoutPoints` | XP do treino, placar |
| Ganho do grupo | Parte da série que enche a barra de progresso de cada grupo do exercício, com o multiplicador do próprio grupo. O grupo principal recebe 10 × razão × 6 ÷ séries planejadas do grupo na letra, cerca de 60 por treino completo; o secundário recebe 10 × razão × 0,5 (D54) | `groupGain` | XP do grupo, pontos do grupo |
| Bem-vindo de volta | Pontos em dobro no primeiro treino de um grupo depois do esfriamento, sem somar com a janela nem com a memória muscular: o máximo é ×2 (D53). Vale para o treino cuja primeira série do grupo veio depois do fechamento da janela | `welcomeBack` | bônus de retorno |
| Nível | Degrau de 1 a 20 de cada grupo muscular, que mede a forma atual: sobe quando a barra de progresso enche e cai aos poucos quando o grupo esfria | `level` | rank |
| Nível geral | Nível do grupo mais fraco entre os grupos principais das letras do programa ativo; no empate, limita o grupo com menos saldo na barra e, depois, o primeiro do catálogo (D29, D67). Calculado no aparelho (ADR-034) | `overallLevel`, `overallLevelOf` | nível do atleta, média |
| Faixa | Grupo de níveis que define a forma e a cor do selo: círculo de bronze (1 a 4), escudo de prata (5 a 10), hexágono de ouro (11 a 16) e estrela violeta (17 a 20) | `tier` | liga, divisão |
| Faixa de jogo | Área no topo do treino do dia com o nível geral e a meta semanal; a sequência de semanas e os pontos da semana entram na onda 7b (D78). Diferente da faixa de níveis do selo | `GameStrip` | barra do jogo, painel, placar |
| Barra de abas | Navegação entre as três seções do app: Treino, Mapa e Período. Não aparece na tela de treino em andamento nem no histórico; o histórico e os avisos ficam no cabeçalho do treino do dia (D108) | `TabBar` | menu, rodapé, barra de navegação |
| Melhor nível | Maior nível que um grupo já teve. O esfriamento não o reduz; a correção ou a remoção de um treino o recalculam com o histórico (D66) | `bestLevel` | recorde de nível |
| Memória muscular | Pontos em dobro para um grupo que está abaixo do melhor nível, em qualquer estado da janela, até alcançá-lo de novo, sem somar com a janela nem com o bem-vindo de volta. Vale pelo nível antes da série: a série que alcança o melhor nível rende em dobro inteira (D63, D64). Marca ↺ ×2 | `muscleMemory` | — |
| Aviso de queda | Aviso antes de um grupo esfriando cair de nível | `levelDropNotice` | — |
| Recorde | Maior carga de um exercício para um número de repetições | `personalRecord` | PR, marca |
| Medalha | Conquista por um marco; algumas ficam ocultas até a conquista. A API grava a conquista com o instante do evento, e a medalha nunca sai (D103, D104, ADR-040) | `Medal`; a conquista gravada é `MedalAward` (tabela `medal_awards`) | troféu, badge, conquista |
| Ranking pessoal | Ordem dos treinos do período por pontos do treino, só contra o próprio histórico. No empate, os treinos dividem a posição (D105) | `personalRanking` | placar, leaderboard |
| Sequência de semanas | Semanas seguidas com a meta semanal de janelas cumprida. A semana sem meta é neutra, e a sequência atravessa os períodos (D101) | `weekStreak` | streak, ofensiva |
| Proteção da sequência | Uma semana perdida por período que não quebra a sequência de semanas. Gasta-se sozinha na primeira semana perdida com a sequência acima de 0, não acumula e volta a cada período (D42, D101) | `streakProtection` | escudo, congelamento |
| Meta semanal | Número de janelas a aproveitar na semana, definido pelo planejador pelo Claude. A meta de uma semana é a última definida até o fim dela (D75) | `weeklyGoal`; tabela `weekly_goals`; ferramenta MCP `set_weekly_goal` | — |
| Período | Ciclo de 12 semanas que termina com um retrato congelado. Os períodos são blocos de 84 dias seguidos a partir do período 1, que começa na segunda-feira 00:00 da semana do deploy da onda 7b, no fuso `NOTICE_TIME_ZONE`, sem realinhar ao trimestre (D94 a D96, ADR-039) | `Period` | temporada, ciclo |
| Frase de intenção | Frase opcional do período, com até 120 caracteres, que o atleta escreve na tela Período ou o planejador define pelo Claude, editável até o fim do período (D98) | `intention`; ferramenta MCP `set_period_intention` | meta, lema, objetivo |
| Retrato | Registro congelado do progresso ao fim de um período: por grupo, nível, pontos da barra, melhor nível, estado da janela e janelas aproveitadas e perdidas; no período, frase de intenção, janelas, pontos, melhor treino e sequência de semanas. Gravado uma vez e nunca alterado (D99, ADR-039) | `PeriodSnapshot` | relatório |
| Agendador do jogo | Ciclo de 60 s no processo da API, sempre ligado, que abre o período novo, congela o retrato do período que terminou e grava as medalhas conquistadas. Diferente do agendador dos avisos, que só parte com canal configurado (ADR-039, ADR-040) | `gameScheduler` | cron, job |
| Mapa do corpo | Visualização do estado das janelas por grupo muscular | `BodyMap` | — |
| Aviso | Notificação perto de a janela abrir ou fechar, ou antes de uma queda de nível. Vai pelos dois canais, celular e e-mail | `notification` | alerta, lembrete |
| Inscrição de push | Registro do aparelho no serviço de push do navegador, que a API guarda para enviar os avisos no celular. O app web cria a inscrição quando o atleta ativa os avisos no app instalado e manda a inscrição de novo à API a cada abertura (ADR-035) | `PushSubscription` | assinatura, token de push |
| Antecedência | Tempo entre o aviso e o evento: 12 h antes de a letra abrir, 12 h antes de a letra fechar e 24 h antes da queda de nível (D79) | `leadHours` | prazo, aviso prévio |
| Horário de silêncio | Intervalo das 22h às 7h, no fuso dos avisos, em que nenhum aviso sai. O aviso devido nesse intervalo sai antes, às 21h (D80) | `quietHours` | não perturbe, modo noturno |
| Link de desligar | Link de cada e-mail que leva à página que desliga os e-mails, sem entrar no app. Os avisos no celular continuam, e o planejador religa os e-mails pelo Claude (D89 a D91, ADR-037) | `emailOptOut` | descadastro, unsubscribe |
| Resumo semanal | E-mail semanal com janelas aproveitadas, níveis, recordes e medalhas da semana do período que terminou, na segunda-feira às 7h, só por e-mail (D106, D107, ADR-041) | `weeklyDigest`; `kind: 'weekly_digest'` (`notifications`); ferramenta MCP `get_weekly_digest` | newsletter, relatório |

## Pessoas e canais

| Termo | Definição | Código | Não usar |
|---|---|---|---|
| PO | Dono do produto e único usuário | — | cliente |
| Atleta (P1) | Persona do PO na academia, usando o celular | — | usuário |
| Planejador (P2) | Persona do PO administrando o app pelo Claude e, depois do MVP, pelas telas de administração no Mac | — | admin |
| MCP | Model Context Protocol. Canal de administração do app pelo Claude | `mcp` | — |
| Cliente do MCP | Programa que se registra no servidor de autorização do app para chamar o `/mcp`, como o conector do Claude. Declara um nome, que não é confiável; o host do endereço de retorno é o dado que vale | `OAuthClient` | conector, app |
| Autorização do MCP | Acesso que o PO aprovou para um cliente do MCP, com a sessão de acesso. Renova a credencial do MCP sem nova aprovação até ser revogada | `OAuthGrant` | permissão, consentimento |
| Credencial do MCP | Valor que o cliente do MCP manda em `Authorization: Bearer` para chamar o `/mcp`. Vale 1 hora; o banco guarda só o hash | `accessToken` | token do MCP, chave do MCP |
| Prévia | Resultado de uma ferramenta do MCP que mostra a mudança antes de aplicá-la, com `applied: false`. Não altera o histórico | `applied: false` | simulação, dry run |
| Código de confirmação | Texto de 32 caracteres hexadecimais que a prévia devolve e que o planejador repete para aplicar a mudança. Só vale para o mesmo pedido sobre o mesmo estado do treino | `confirmationCode` | token de confirmação |
| Onda | Grupo de features entregue em sequência, conforme o roadmap do PRD | — | sprint, release |
