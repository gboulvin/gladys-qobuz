# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-03

### Added

- First version of the Qobuz integration, created from the Gladys JavaScript template.
- The Qobuz account as a Gladys device (cloud): subscription status, number of favorite tracks, albums and artists, number of playlists.
- Scene triggers `favorite_added` and `subscription_changed`, scene action `refresh_account`, dashboard widget `qobuz_status`.
- "Test the connection" action and connection status in the Configuration screen.
- Manifest texts, messages, widget and documentation in English, French, German and Spanish; new cover image.

### Changed

- `@gladysassistant/integration-sdk` checked: `0.16.1` is already the latest release.

### Fixed

- Manifest: the `app_id` and `username` fields use the `string` type (the store rejected `text`).

### Removed

- The template demo devices, the Open-Meteo example driver and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-qobuz/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-qobuz/releases/tag/v1.1.0
