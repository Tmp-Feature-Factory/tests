Feature: Settings desktop screen
  As a Helix user
  I want to change preferences on the Settings screen
  So that the timer matches my workflow

  Background:
    Given the Helix desktop app is running
    And I am on the "Settings" screen

  Scenario: Switch theme to Frost
    When I press "Frost"
    Then the theme should be "frost"
    And the current screen should be "Settings"

  Scenario: Increase focus length
    When I press "Increase focus"
    Then focus length should be 26 minutes

  Scenario: Open Settings from Timer navigation
    Given I am on the "Timer" screen
    When I press "Settings"
    Then the current screen should be "Settings"
    And the screen title should be "Settings"
