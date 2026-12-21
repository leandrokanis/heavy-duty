@issue-90
Feature: Instant navigation between the screens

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
    And these sets were recorded:
      | day | days ago | exercise    | load  | measure |
      | A   | 2        | Supino reto | 40 kg | 10 reps |

  Scenario: A screen seen before opens at once
    Given the athlete saw the body map and went back to the workout of the day
    And the server takes 10 seconds to answer
    When the athlete taps the link "Mapa"
    Then the body map should show its data at once, without loading

  Scenario: Navigation on a bad connection
    Given the athlete saw the workout of the day, the body map, the period and the history
    And the server takes 10 seconds to answer
    When the athlete goes through the screens again
    Then each screen should have shown its data at once, without loading

  Scenario: Without signal
    Given the athlete opened the app with a connection and the service worker controls it
    And the athlete saw the workout of the day, the body map, the period and the history
    And the connection drops
    When the athlete opens the app again on each screen
    Then each screen should have shown its data at once, without loading

  Scenario: First visit to a screen
    Given the athlete opened the workout of the day
    And the server takes 2 seconds to answer
    When the athlete taps the link "Histórico"
    Then the history should show the loading until the server answers
    When the athlete taps the link "Voltar ao treino do dia"
    And the athlete taps the link "Histórico"
    Then the history should show its data at once, without loading

  Scenario: Expired session
    Given the athlete saw the workout of the day, the body map, the period and the history
    And the session of the athlete expired
    When the app comes back to the foreground
    Then the app should show the sign-in screen
    And the phone should keep no copy of the screens
