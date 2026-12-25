@US-F12-02
Feature: Workout of the day in cards

  Background:
    Given these muscles are registered:
      | muscle            | group      |
      | grande dorsal     | back       |
      | bíceps braquial   | biceps     |
      | eretor da espinha | lower-back |
      | reto femoral      | quadriceps |
      | peitoral maior    | chest      |
    And these exercises are registered:
      | exercise          | kind | primary           |
      | Remada baixa      | reps | grande dorsal     |
      | Rosca direta      | reps | bíceps braquial   |
      | Extensão lombar   | reps | eretor da espinha |
      | Agachamento livre | reps | reto femoral      |
      | Supino declinado  | reps | peitoral maior    |
    And no workout is recorded
    And the athlete signed in with a passkey

  Scenario: a card for each workout
    Given an active program with goal "hypertrophy" and these days:
      | day | exercise          | sets | target  | load  | rest |
      | A   | Supino declinado  | 3    | 10 reps | 40 kg | 90   |
      | B   | Remada baixa      | 3    | 10 reps | 40 kg | 90   |
      | C   | Agachamento livre | 3    | 10 reps | 60 kg | 120  |
    When the athlete opens the app
    Then the cards should show the days "A, B, C" in this order
    And each card should show its level and no muscle group

  Scenario: workout in its window by most of its groups
    Given an active program with goal "hypertrophy" and the day "B":
      | exercise          | sets | target  | load  | rest |
      | Remada baixa      | 3    | 10 reps | 40 kg | 90   |
      | Rosca direta      | 3    | 10 reps | 20 kg | 90   |
      | Agachamento livre | 3    | 10 reps | 60 kg | 120  |
    And 1 sets of "Remada baixa" of 10 reps with "10 kg" are recorded 50 hours ago
    And 1 sets of "Rosca direta" of 10 reps with "10 kg" are recorded 50 hours ago
    And 1 sets of "Agachamento livre" of 10 reps with "10 kg" are recorded 1 hour ago
    When the athlete opens the app
    Then the card "B" should show the window "em janela" with "Fecha em 2 dias"
    And the card "B" should show the bar "Tempo restante da janela"

  Scenario: workout resting
    Given an active program with goal "hypertrophy" and the day "A":
      | exercise         | sets | target  | load  | rest |
      | Supino declinado | 3    | 10 reps | 40 kg | 90   |
    And 1 sets of "Supino declinado" of 10 reps with "10 kg" are recorded 1 hour ago
    When the athlete opens the app
    Then the card "A" should show the window "descansando" with "Abre em 24 h"
    And the card "A" should show the bar "Tempo até abrir"

  Scenario: workout cooling
    Given an active program with goal "hypertrophy" and the day "A":
      | exercise          | sets | target  | load  | rest |
      | Agachamento livre | 3    | 10 reps | 60 kg | 120  |
    And 1 sets of "Agachamento livre" of 10 reps with "10 kg" are recorded 170 hours ago
    When the athlete opens the app
    Then the card "A" should show the window "esfriando" with "Janela fechou há 2 dias"
    And the card "A" should show no bar

  Scenario: workout without history
    Given an active program with goal "hypertrophy" and the day "A":
      | exercise         | sets | target  | load  | rest |
      | Supino declinado | 3    | 10 reps | 40 kg | 90   |
    When the athlete opens the app
    Then the card "A" should show "Sem janela ainda"
    And the card "A" should show no bar

  Scenario: without a connection
    Given an active program with goal "hypertrophy" and the day "A":
      | exercise     | sets | target  | load  | rest |
      | Remada baixa | 3    | 10 reps | 40 kg | 90   |
    And 1 sets of "Remada baixa" of 10 reps with "10 kg" are recorded 50 hours ago
    And the athlete opened the app with a connection and the service worker controls it
    And the card "A" should show the window "em janela" with "Fecha em 2 dias"
    And the connection drops
    When the page is reloaded
    Then the card "A" should show the window "em janela" with "Fecha em 2 dias"

  Scenario: cards keep usable on a narrow screen
    Given an active program with goal "hypertrophy" and the day "B":
      | exercise          | sets | target  | load  | rest |
      | Remada baixa      | 3    | 10 reps | 40 kg | 90   |
      | Rosca direta      | 3    | 10 reps | 20 kg | 90   |
      | Agachamento livre | 3    | 10 reps | 60 kg | 120  |
    And 1 sets of "Remada baixa" of 10 reps with "10 kg" are recorded 50 hours ago
    And 1 sets of "Rosca direta" of 10 reps with "10 kg" are recorded 50 hours ago
    When the athlete opens the app on a 320 px wide screen
    Then the day "B" should have a touch area of at least 44 px and no horizontal overflow

  Scenario: many workouts open on the suggested card
    Given an active program with goal "hypertrophy" and these days:
      | day | exercise          | sets | target  | load  | rest |
      | A   | Remada baixa      | 3    | 10 reps | 40 kg | 90   |
      | B   | Rosca direta      | 3    | 10 reps | 20 kg | 90   |
      | C   | Extensão lombar   | 3    | 12 reps | 10 kg | 60   |
      | D   | Supino declinado  | 3    | 10 reps | 40 kg | 90   |
      | E   | Agachamento livre | 3    | 10 reps | 60 kg | 120  |
      | F   | Remada baixa      | 3    | 10 reps | 40 kg | 90   |
    And 1 sets of "Supino declinado" of 10 reps with "40 kg" are recorded 1 hour ago on the day "D"
    When the athlete opens the app on a 390 x 640 screen
    Then the day "E" should appear as the suggested day
    And the page should have scrolled to show the card "E" whole above the tab bar

  Scenario: the suggested card stays whole when the game arrives after the workout of the day
    Given an active program with goal "hypertrophy" and these days:
      | day | exercise          | sets | target  | load  | rest |
      | A   | Remada baixa      | 3    | 10 reps | 40 kg | 90   |
      | B   | Rosca direta      | 3    | 10 reps | 20 kg | 90   |
      | C   | Extensão lombar   | 3    | 12 reps | 10 kg | 60   |
      | D   | Supino declinado  | 3    | 10 reps | 40 kg | 90   |
      | E   | Agachamento livre | 3    | 10 reps | 60 kg | 120  |
      | F   | Remada baixa      | 3    | 10 reps | 40 kg | 90   |
    And 1 sets of "Supino declinado" of 10 reps with "40 kg" are recorded 1 hour ago on the day "D"
    And the windows, the levels and the period answer 1 second after the workout of the day
    When the athlete opens the app on a 390 x 640 screen
    Then the day "E" should appear as the suggested day
    And the page should have scrolled to show the card "E" whole above the tab bar
