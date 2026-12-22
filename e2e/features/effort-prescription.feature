@US-F21-01
Feature: Target RPE and load by the range of the one rep max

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

  Scenario: target RPE and load by the range of the one rep max
    Given the planner sets through Claude RPE "7" and the range "75%" to "80%" on "Agachamento livre"
    And the planner informs through Claude the one rep max of "Agachamento livre" as "140 kg"
    When the athlete opens the day "A"
    Then the set should show the target RPE "7"
    And the set should show "75–80% de 140 kg"
    And the workout screen should show "Agachamento livre" with "105 kg" and "4 rep"

  Scenario: exercise with no range of the one rep max
    Given the planner sets through Claude RPE "8" on "Rosca direta"
    And in the last workout the athlete did "Rosca direta" at "14 kg"
    When the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete picks "Rosca direta" in the sequence at "2026-11-21T18:30:10.000Z"
    Then the set should show the target RPE "8"
    And the workout screen should show "Rosca direta" with "14 kg" and "10 rep"

  Scenario: the planner sets the target RPE, the range and the one rep max through Claude
    When the planner sets through Claude RPE "7" and the range "75%" to "80%" on "Agachamento livre"
    And the planner informs through Claude the one rep max of "Agachamento livre" as "140 kg"
    Then get_program should show RPE "7" and the range "75%" to "80%" on "Agachamento livre"
    When the athlete opens the day "A"
    Then the workout screen should show "Agachamento livre" with "105 kg" and "4 rep"

  Scenario: target load frozen in the set
    Given the planner sets through Claude RPE "7" and the range "75%" to "80%" on "Agachamento livre"
    And the planner informs through Claude the one rep max of "Agachamento livre" as "140 kg"
    And the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    When the planner sets through Claude RPE "7" and the range "80%" to "85%" on "Agachamento livre"
    Then the set of "Agachamento livre" should keep the planned load of "105 kg" and RPE "7"
