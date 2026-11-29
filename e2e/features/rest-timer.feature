@US-F05-01
Feature: Rest that counts down on its own and a "Próximo" that skips it

  Background:
    Given these muscles are registered:
      | muscle           | group   |
      | peitoral maior   | chest   |
      | tríceps braquial | triceps |
    And these exercises are registered:
      | exercise         | kind | primary          |
      | Supino reto      | reps | peitoral maior   |
      | Tríceps na polia | reps | tríceps braquial |
    And no workout is recorded
    And the athlete signed in with a passkey
    And an active program with goal "hypertrophy" and the day "A":
      | exercise         | sets | target  | load  | rest |
      | Supino reto      | 3    | 10 reps | 40 kg | 90   |
      | Tríceps na polia | 3    | 12 reps | 20 kg | 60   |

  Scenario: rest ends
    Given the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    When the clock reaches "2026-11-21T18:32:35.000Z"
    Then the screen should show "Supino reto" with "40" kg, "10" rep and set "2 de 3"
    When the athlete taps "Próximo" at "2026-11-21T18:32:36.000Z"
    Then the workout should hold the set numbers "1, 2"

  Scenario: athlete skips the rest
    Given the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    When the athlete skips the rest with "Próximo" at "2026-11-21T18:31:06.000Z"
    Then the screen should show "Supino reto" with "40" kg, "10" rep and set "2 de 3"
    And only one set should be recorded in the workout

  Scenario: end of the exercise
    Given the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    And the athlete skips the rest with "Próximo" at "2026-11-21T18:31:06.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:31:07.000Z"
    And the athlete skips the rest with "Próximo" at "2026-11-21T18:31:08.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:31:09.000Z"
    When the clock reaches "2026-11-21T18:32:39.000Z"
    Then the screen should show "Tríceps na polia" with "20" kg, "12" rep and set "1 de 3"
    And the exercises should show "2 de 2"

  Scenario: last set of the day ends the workout
    Given an active program with goal "hypertrophy" and the day "A":
      | exercise         | sets | target  | load  | rest |
      | Tríceps na polia | 1    | 12 reps | 20 kg | 60   |
    And the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    When the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    Then the set of "Tríceps na polia" should be recorded with load 20000 g, 12 reps and set number 1 in the workout of the day "A"
    And the screen should show the heading "Treino concluído" with no rest and no dialog

  @US-F05-02
  Scenario: rest ring in the warning tone on the last 3 seconds
    Given the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    Then the rest should offer the switch "Som" pressed
    When the clock reaches "2026-11-21T18:32:31.000Z"
    Then the rest should show "0:04"
    And the ring of the rest should be in the default tone
    When the clock reaches "2026-11-21T18:32:32.000Z"
    Then the rest should show "0:03"
    And the ring of the rest should be in the warning tone

  @D111
  Scenario: one sound switch at the top left, on a narrow screen
    Given the athlete uses a 320 px wide screen
    And the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    Then the switch "Som" should be pressed at the top left of the screen
    When the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    Then the rest should show "1:30"
    And the switch "Som" should be pressed at the top left of the screen

  @US-F05-03
  Scenario: rest sped up
    Given the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    And the clock reaches "2026-11-21T18:31:15.000Z"
    And the rest should show "1:20"
    When the athlete presses and holds the timer of the rest
    And the clock reaches "2026-11-21T18:31:25.000Z"
    Then the rest should show "0:50"

  @US-F05-03
  Scenario: rest back to the normal pace
    Given the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    And the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    And the clock reaches "2026-11-21T18:31:15.000Z"
    And the athlete presses and holds the timer of the rest
    And the clock reaches "2026-11-21T18:31:25.000Z"
    And the rest should show "0:50"
    When the athlete releases the timer of the rest
    And the clock reaches "2026-11-21T18:31:35.000Z"
    Then the rest should show "0:40"

  @BUG-44
  Scenario: workout screens fit the visible area under the safe-area insets
    Given the device has safe-area insets of 47 px at the top and 34 px at the bottom
    And the athlete started the day "A" at "2026-11-21T18:30:00.000Z"
    Then the page should not scroll
    When the athlete taps "Próximo" at "2026-11-21T18:31:05.000Z"
    Then the rest screen should be visible
    And the page should not scroll

  @BUG-44
  Scenario: the workout of the day fits the visible area under the safe-area insets
    Given the device has safe-area insets of 47 px at the top and 34 px at the bottom
    When the athlete opens the app
    Then the page should not scroll
