# ADR-044: Séries de aquecimento em tabela própria

| Campo | Valor |
|---|---|
| Status | Aceita |
| Data | 2026-12-21 |
| Decisor | PO |
| Requisitos relacionados | F21, US-F21-04, ADR-021, ADR-022, ADR-032, ADR-033, ADR-034, ADR-040, ADR-043 |

Elaborada com apoio de IA, a partir das decisões delegadas pelo PO em 2026-12-21. Sujeita a revisão humana.

## Contexto

O programa do PO prescreve séries de aquecimento antes das séries de trabalho dos exercícios principais. Até a F21, toda série registrada ficava em `workout_sets` e contava nos pontos, no ganho do grupo, no volume, na janela, no recorde e na estimativa do 1RM. O aquecimento precisa ficar registrado, para o atleta repetir a carga no treino seguinte, sem entrar em nenhuma dessas contas.

Uma coluna `is_warmup` em `workout_sets` exigiria um filtro em cada leitura do jogo, do volume e dos recordes: `windows.repository`, `today.repository`, `workout.repository`, `workout-history.repository` e as regras do pacote `@heavy-duty/game`. Um filtro esquecido conta o aquecimento sem erro aparente.

## Decisão

O aquecimento fica numa tabela própria, com rota própria e um item próprio na fila de envio. Nenhuma leitura de `workout_sets` passa a ver o aquecimento.

- **Programa.** O exercício do programa ganha `warmup_sets`, de 0 a 10, com padrão 0, maior que 0 só em exercício de repetição. A API recusa outro valor com `planned_exercise_warmup_invalid`. As ferramentas `add_planned_exercise` e `update_planned_exercise` e as rotas do programa aceitam `warmupSets`; nulo vale 0. A migração `0022_warmup_sets` acrescenta a coluna com `ALTER TABLE ADD COLUMN`, sem recriar `planned_exercises`.
- **Tabela.** A tabela `workout_warmup_sets` guarda `id`, `workout_id` (`ON DELETE CASCADE`), `exercise_id` (`RESTRICT`), `planned_exercise_id` (`SET NULL`), `warmup_number` (≥ 1), `load_g` (≥ 0), `reps` (≥ 1) e `performed_at`, com índice único em (`workout_id`, `exercise_id`, `warmup_number`).
- **Rota.** `POST /api/workouts/{workoutId}/warmup-sets` recebe o mesmo bloco `workout` do registro da série e é idempotente pelo `id`: o mesmo `id` com os mesmos valores responde 200; com outros valores, 409 (`warmup_set_id_conflict`). A rota cria o treino quando o aquecimento é o primeiro item. Ela recusa o aquecimento depois da primeira série de trabalho do exercício (`warmup_after_work_set`, 409), o número repetido no treino (`warmup_set_duplicated`, 409) e o exercício por tempo (`warmup_set_kind_invalid`, 400).
- **Fila.** A fila de envio ganha o item `kind: 'warmup'`, com o `id` da série de aquecimento, na ordem de registro, junto das séries. A API que recusa o aquecimento por regra de domínio (400, 409 ou 422) tira o item da fila sem aviso, como o pulado, a correção e o fim do treino. A lista e o aviso de séries recusadas continuam só para as séries de trabalho (D-97-01).
- **No app.** O app oferece o aquecimento só antes da primeira série de trabalho do exercício no treino, com "Aquecimento n de N", sem RPE, sem faixa de %1RM, sem descanso, sem pontos e sem marca de recorde. Cada aquecimento começa com a carga e as repetições do mesmo aquecimento no último treino do exercício que teve aquecimento (`lastWarmups` do `GET /api/today`); sem aquecimento anterior, começa com 0 kg e as repetições do alvo.
- **Encerrar só com aquecimento.** O treino encerrado antes sem série de trabalho sai como descarte (ADR-032): a fila tira os aquecimentos e põe a remoção do treino. O histórico não ganha treino sem série de trabalho.
- **Leituras.** O histórico e o `list_workouts` devolvem o aquecimento de cada exercício em `warmupSets`, à parte das séries de trabalho. Os pontos, o ganho do grupo, o volume, a janela, o recorde e o 1RM leem só `workout_sets`.
- **Treino só com aquecimento.** As medalhas (`listMedalWorkouts`), o ranking pessoal, o retrato do período e o resumo semanal (`listWorkoutsStartedBetween`) só listam treinos com pelo menos uma série de trabalho (`EXISTS` em `workout_sets`). O histórico, o `list_workouts` e a letra sugerida continuam vendo o treino em andamento (D-97-02).

## Consequências

- Nenhuma regra do jogo, do volume ou do recorde precisa de filtro novo, e a regra que ler `workout_sets` no futuro já nasce sem aquecimento.
- O aquecimento custa uma rota e um tipo de item na fila, que copiam o caminho da série.
- Com a rota do aquecimento, o treino existe antes da primeira série de trabalho. O agendador do jogo roda a cada 60 s e a medalha nunca sai (ADR-040): sem o filtro de `EXISTS`, um treino só de aquecimento, depois descartado, daria medalha.
- O aquecimento recusado some sem aviso. O atleta não tem como corrigir o item, e o aquecimento não conta em nada.
- A correção da última série e o "Pular" não valem para o aquecimento.
- A API aceita um número de aquecimento acima do planejado: o programa pode mudar entre o início do treino e o envio.

## Alternativas consideradas

- **Coluna `is_warmup` em `workout_sets`.** Descartada: exige um filtro em cada leitura do jogo, do volume e dos recordes, e um filtro esquecido conta o aquecimento sem erro aparente.
- **Aquecimento só no aparelho, sem envio.** Descartada: o aquecimento do treino seguinte não sairia do histórico, e a troca de aparelho perderia o registro.
- **Aviso de aquecimento recusado.** Descartada: o atleta não tem o que fazer com o aviso, e o aviso das séries de trabalho perderia força.
- **Treino só com aquecimento no histórico.** Descartada: o treino apareceria sem série, com 0 pontos, no ranking e no retrato.
