@US-F21-05
Feature: Points by the adherence to the target RPE

  Background:
    Given these muscles are registered:
      | muscle         | group |
      | peitoral maior | chest |
    And these exercises are registered:
      | exercise    | kind | primary        |
      | Supino reto | reps | peitoral maior |
    And no workout is recorded
    And the athlete signed in with a passkey
    And an active program with goal "hypertrophy" and the day "A":
      | exercise    | sets | target  | load  | rest |
      | Supino reto | 3    | 10 reps | 40 kg | 90   |
    And the planner sets through Claude RPE "8" on "Supino reto"

  Scenario: full points at the target RPE
    Given the athlete started the day "A" on the real clock
    When the athlete taps "Próximo" on the screen
    Then "+10" should rise from "Próximo"
    And the group "chest" should have 20 points on the bar through MCP

  Scenario: no extra points above the target RPE
    Given the athlete started the day "A" on the real clock
    When the athlete raises the RPE by 4 steps
    And the athlete taps "Próximo" on the screen
    Then "+10" should rise from "Próximo"

  Scenario: set much lighter than the target
    Given the athlete started the day "A" on the real clock
    When the athlete lowers the RPE by 6 steps
    And the athlete taps "Próximo" on the screen
    Then "+5" should rise from "Próximo"
    And the screen should announce "Série 1 de 3 registrada, 5 pontos"

  Scenario: the bar of the group follows the points
    Given the athlete started the day "A" on the real clock
    When the athlete lowers the RPE by 4 steps
    And the athlete taps "Próximo" on the screen
    Then the group "chest" should have 15 points on the bar through MCP
