# Changelog

Versions follow [SemVer](https://semver.org). Released versions have the git tag `sdd-engineering--v<version>`.

## 1.1.0

### Changed

- In `multi` mode, `run-plan` gives a chain of dependent steps to one implementer instead of starting a new one for each step. Independent steps still run at the same time.

## 1.0.0

First stable release.

### Added

- Agents `spec-creator`, `implementation-planner`, `implementer` and `plan-verifier`
- Skills `run-plan` and `workflow-retro`
- Dependencies on `engineering-paved-path`, `research-tools` and `architecture-review`, each `^1.0.0`
