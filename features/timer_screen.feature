Feature: Timer desktop screen
  As a Helix user
  I want to run focus sessions from the Timer screen
  So that I can do deep work on my desktop

  Background:
    Given the Helix desktop app is running
    And I am on the "Timer" screen

  Scenario: Start a focus session
    When I press "Start focus"
    Then the timer phase should be "focus"
    And the timer should be running

  Scenario: Pause and resume a focus session
    When I press "Start focus"
    And I press "Pause"
    Then the timer phase should be "paused"
    And the timer should not be running
    When I press "Resume"
    Then the timer phase should be "focus"
    And the timer should be running

  Scenario: Reset returns to idle
    When I press "Start focus"
    And I press "Reset"
    Then the timer phase should be "idle"
    And the timer should not be running
