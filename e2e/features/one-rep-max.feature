@US-F21-03
Feature: Estimated one rep max by the recent sets

  Background:
    Given these muscles are registered:
      | muscle         | group      |
      | reto femoral   | quadriceps |
      | peitoral maior | chest      |
    And these exercises are registered:
      | exercise          | kind | primary        |
      | Agachamento livre | reps | reto femoral   |
      | Supino reto       | reps | peitoral maior |
    And no workout is recorded
    And the athlete signed in with a passkey
    And an active program with goal "strength" and the day "A":
      | exercise          | sets | target | load  | rest |
      | Agachamento livre | 4    | 4 reps | 60 kg | 180  |
      | Supino reto       | 3    | 5 reps | 80 kg | 120  |

  Scenario: estimated one rep max by the recent sets
    Given the athlete recorded these sets of "Supino reto" before "2026-11-21T18:30:00.000Z":
      | days before | load   | reps | rpe |
      | 29          | 200 kg | 1    | 10  |
      | 15          | 100 kg | 8    | 9   |
      | 2           | 120 kg | 3    | 9   |
    When the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete picks "Supino reto" in the sequence at "2026-11-21T18:30:10.000Z"
    Then the set should show "1RM estimado 134 kg"

  Scenario: target load by the estimate
    Given the planner sets through Claude RPE "7" and the range "75%" to "80%" on "Agachamento livre"
    And the athlete recorded these sets of "Agachamento livre" before "2026-11-21T18:30:00.000Z":
      | days before | load   | reps | rpe |
      | 2           | 105 kg | 10   | 10  |
    When the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    Then the set should show "75–80% de 140 kg"
    And the set should show "1RM estimado 140 kg"
    And the workout screen should show "Agachamento livre" with "105 kg" and "4 rep"

  Scenario: the estimate wins over the informed one rep max
    Given the planner informs through Claude the one rep max of "Supino reto" as "120 kg"
    And the athlete recorded these sets of "Supino reto" in the last days:
      | days before | load   | reps | rpe |
      | 1           | 120 kg | 3    | 9   |
    When the planner lists the one rep maxes of "Supino reto" through Claude
    Then the one rep max of "Supino reto" should be "136 kg" from "sets" with 1 set
