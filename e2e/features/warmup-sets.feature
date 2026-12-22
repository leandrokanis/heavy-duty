@US-F21-04
Feature: Warm-up sets apart from the work sets

  Background:
    Given these muscles are registered:
      | muscle       | group      |
      | reto femoral | quadriceps |
    And these exercises are registered:
      | exercise          | kind | primary      |
      | Agachamento livre | reps | reto femoral |
    And no workout is recorded
    And the athlete signed in with a passkey
    And an active program with goal "hypertrophy" and the day "A":
      | exercise          | sets | target | load   | rest |
      | Agachamento livre | 1    | 5 reps | 100 kg | 180  |

  Scenario: warm-up out of the count
    Given the planner sets through Claude 4 warm-up sets on "Agachamento livre"
    And the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    When the athlete records the warm-up sets of "Agachamento livre" with "60 kg" from "2026-11-21T18:31:00.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:35:00.000Z"
    Then the screen should announce "Série 1 de 1 registrada, 10 pontos. Treino concluído. Quadríceps subiu para o nível 2"
    And the server should hold 4 warm-up sets and 1 work set of "Agachamento livre"
    When the planner asks for the muscle group volume from "2026-11-21T00:00:00.000Z" to "2026-11-22T00:00:00.000Z" through MCP
    Then the group "quadriceps" should have a volume of "500 kg"

  Scenario: warm-up before the work set, with no rest
    Given the planner sets through Claude 2 warm-up sets on "Agachamento livre"
    When the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    Then the set should show "Aquecimento 1 de 2"
    When the athlete records a warm-up set at "2026-11-21T18:31:00.000Z"
    Then the set should show "Aquecimento 2 de 2"
    And the rest should not run
    When the athlete records a warm-up set at "2026-11-21T18:31:30.000Z"
    Then the screen should show the work set 1 of 1

  Scenario: the planner sets the warm-up through Claude
    When the planner sets through Claude 4 warm-up sets on "Agachamento livre"
    Then get_program should show 4 warm-up sets on "Agachamento livre"

  Scenario: warm-up in the history
    Given the planner sets through Claude 2 warm-up sets on "Agachamento livre"
    And the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete records the warm-up sets of "Agachamento livre" with "60 kg" from "2026-11-21T18:31:00.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:35:00.000Z"
    And the server should hold 2 warm-up sets and 1 work set of "Agachamento livre"
    And the athlete closes the finished workout
    When the athlete opens the history from the workout of the day
    And the athlete opens the workout "Letra A" of the history
    Then the detail should show these warm-up sets of "Agachamento livre":
      | set                                 |
      | Aquecimento 1: 60 kg, 5 repetições  |
      | Aquecimento 2: 60 kg, 5 repetições  |
    And the detail should show these sets of "Agachamento livre":
      | set                            |
      | Série 1: 100 kg, 5 repetições  |
