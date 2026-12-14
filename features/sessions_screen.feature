Feature: Sessions desktop screen
  As a Helix user
  I want to review completed focus blocks
  So that I can see my progress

  Background:
    Given the Helix desktop app is running

  Scenario: Completed focus appears in Sessions
    Given I am on the "Settings" screen
    When I decrease focus length to 1 minutes
    And I open the "Timer" screen
    And I press "Start focus"
    And I wait 60 seconds on the timer
    And I open the "Sessions" screen
    Then the current screen should be "Sessions"
    And the screen title should be "Session History"
    And session history should have at least 1 entry
    And the latest session should be completed
