@BUG-113
Feature: Workout screens that never scroll, with the effort of each set

  Background:
    Given these muscles are registered:
      | muscle         | group      |
      | reto femoral   | quadriceps |
      | reto abdominal | abs        |
    And these exercises are registered:
      | exercise                                    | kind | primary        |
      | Agachamento búlgaro com halteres e pausa    | reps | reto femoral   |
      | Prancha                                     | time | reto abdominal |
    And no workout is recorded
    And the athlete signed in with a passkey
    And an active program with goal "strength" and the day "A":
      | exercise                                 | sets | target | load  | rest |
      | Agachamento búlgaro com halteres e pausa | 4    | 4 reps | 60 kg | 180  |
      | Prancha                                  | 2    | 30 s   | 0 kg  | 60   |

  Scenario Outline: every phase of the workout fits the screen of the <device>
    Given the screen is <width> by <height> px with safe-area insets of <top> px at the top and <bottom> px at the bottom
    And the planner sets through Claude 2 warm-up sets on "Agachamento búlgaro com halteres e pausa"
    And the planner sets through Claude RPE "7" and the range "75%" to "80%" on "Agachamento búlgaro com halteres e pausa"
    And the athlete recorded these sets of "Agachamento búlgaro com halteres e pausa" before "2026-11-21T18:30:00.000Z":
      | days before | load   | reps | rpe |
      | 20          | 105 kg | 10   | 10  |
    When the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    Then the set should show "Aquecimento 1 de 2"
    And the status bar should sit on a solid band of the page background
    And the workout screen should fit with "Próximo" at the bottom
    And the load and the reps should be in full view
    When the athlete records a warm-up set at "2026-11-21T18:31:00.000Z"
    And the athlete records a warm-up set at "2026-11-21T18:31:30.000Z"
    Then the set should show "Retomada"
    And the set should show the target RPE "7"
    And the workout screen should fit with "Próximo" at the bottom
    And the load, the reps and the RPE should be in full view
    When the athlete taps "Próximo" at "2026-11-21T18:32:00.000Z"
    Then the rest screen should be visible
    And the workout screen should fit with "Próximo" at the bottom
    When the athlete picks "Prancha" in the sequence at "2026-11-21T18:32:10.000Z"
    And the athlete skips the rest with "Próximo" at "2026-11-21T18:32:20.000Z"
    Then the workout screen should fit with "Próximo" at the bottom
    And the load, the time and the RPE should be in full view
    When the athlete taps "Próximo" on the timer at "2026-11-21T18:33:00.000Z"
    Then the count should show "3"
    And the workout screen should fit with "Próximo" at the bottom
    When the clock reaches "2026-11-21T18:33:03.000Z"
    Then the execution clock should show "0:30"
    And the workout screen should fit with "Próximo" at the bottom

    Examples:
      | device                    | width | height | top | bottom |
      | iPhone SE                 | 375   | 667    | 20  | 0      |
      | iPhone with Dynamic Island | 393   | 852    | 59  | 34     |
