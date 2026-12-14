Feature: About screen and desktop navigation
  As a Helix user
  I want to move between desktop screens and see app identity
  So that the window feels like a complete desktop product

  Background:
    Given the Helix desktop app is running

  Scenario Outline: Navigate across desktop screens
    When I open the "<screen>" screen
    Then the current screen should be "<screen>"
    And the screen title should be "<title>"

    Examples:
      | screen   | title            |
      | Timer    | Focus Timer      |
      | Sessions | Session History  |
      | Settings | Settings         |
      | About    | About Helix      |

  Scenario: About shows semantic version
    When I open the "About" screen
    Then the app version should match "^\d+\.\d+\.\d+$"
