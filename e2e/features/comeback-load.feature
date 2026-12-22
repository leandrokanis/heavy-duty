@US-F21-06
Feature: Reduced load back from a pause

  Background:
    Given these muscles are registered:
      | muscle          | group      |
      | reto femoral    | quadriceps |
      | bíceps braquial | biceps     |
    And these exercises are registered:
      | exercise          | kind | primary         |
      | Agachamento livre | reps | reto femoral    |
      | Rosca direta      | reps | bíceps braquial |
    And no workout is recorded
    And the athlete signed in with a passkey
    And an active program with goal "strength" and the day "A":
      | exercise          | sets | target  | load  | rest |
      | Agachamento livre | 4    | 4 reps  | 60 kg | 180  |
      | Rosca direta      | 3    | 10 reps | 12 kg | 90   |

  Scenario: reduced target load back from a pause
    Given the planner sets through Claude RPE "7" and the range "75%" to "80%" on "Agachamento livre"
    And the athlete recorded these sets of "Agachamento livre" before "2026-11-21T18:30:00.000Z":
      | days before | load   | reps | rpe |
      | 20          | 105 kg | 10   | 10  |
    When the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    Then the set should show "Retomada"
    And the set should show "75–80% de 126 kg"
    And the workout screen should show "Agachamento livre" with "95 kg" and "4 rep"

  Scenario: comeback adjusted by the RPE
    Given the planner sets through Claude RPE "7" and the range "75%" to "80%" on "Agachamento livre"
    And the athlete recorded these sets of "Agachamento livre" before "2026-11-21T18:30:00.000Z":
      | days before | load   | reps | rpe |
      | 20          | 105 kg | 10   | 10  |
    And the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    When the athlete raises the RPE by 4 steps
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    And the athlete skips the rest with "Próximo" at "2026-11-21T18:31:10.000Z"
    Then the set should show "Retomada"
    And the workout screen should show "Agachamento livre" with "85 kg" and "4 rep"
    When the athlete taps "Próximo" at "2026-11-21T18:32:15.000Z"
    Then the sets of "Agachamento livre" from "2026-11-21T18:30:00.000Z" should keep the planned loads "95 kg, 85 kg"

  Scenario: exercise with no range back from a pause
    Given the athlete recorded these sets of "Rosca direta" before "2026-11-21T18:30:00.000Z":
      | days before | load  | reps | rpe |
      | 20          | 14 kg | 10   | 8   |
    When the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete picks "Rosca direta" in the sequence at "2026-11-21T18:30:10.000Z"
    Then the set should show "Retomada"
    And the workout screen should show "Rosca direta" with "12,5 kg" and "10 rep"
