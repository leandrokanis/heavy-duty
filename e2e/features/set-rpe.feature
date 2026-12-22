@US-F21-02
Feature: RPE of each set

  Background:
    Given these muscles are registered:
      | muscle          | group  |
      | bíceps braquial | biceps |
    And these exercises are registered:
      | exercise     | kind | primary         |
      | Rosca direta | reps | bíceps braquial |
    And no workout is recorded
    And the athlete signed in with a passkey
    And an active program with goal "hypertrophy" and the day "A":
      | exercise     | sets | target  | load  | rest |
      | Rosca direta | 2    | 10 reps | 14 kg | 90   |
    And the planner sets through Claude RPE "8" on "Rosca direta"

  Scenario: RPE of the set with the target as the default
    Given the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    When the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    Then the set 1 of "Rosca direta" should hold RPE "8" with the target RPE "8"
    And get_program should show RPE "8" on "Rosca direta"

  Scenario: RPE of the set other than the target
    Given the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    When the athlete raises the RPE by 3 steps
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    Then the set 1 of "Rosca direta" should hold RPE "9,5" with the target RPE "8"

  Scenario: the correction of the last set changes the RPE
    Given the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    When the athlete raises the RPE by 2 steps in the correction of the last set
    Then the set 1 of "Rosca direta" should hold RPE "9" with the target RPE "8"
    And the set 1 of "Rosca direta" should keep the instant "2026-11-21T18:31:05.000Z"

  Scenario: RPE in the history and in the MCP
    Given the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete raises the RPE by 2 steps
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    And the athlete skips the rest with "Próximo" at "2026-11-21T18:31:10.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:32:05.000Z"
    Then list_workouts should show the sets of "Rosca direta" with RPE "9" and "8" against the target RPE "8"
    When the athlete closes the finished workout
    And the athlete opens the history from the workout of the day
    And the athlete opens the workout "Letra A" of the history
    Then the detail should show these sets of "Rosca direta":
      | set                                          |
      | Série 1: 14 kg, 10 repetições, RPE 9, alvo 8 |
      | Série 2: 14 kg, 10 repetições, RPE 8, alvo 8 |
