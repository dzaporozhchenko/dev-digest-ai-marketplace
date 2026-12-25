# Plugin specification

What the four plugins contain, how they depend on each other, and how to tell that they work.

## Goals

- One path from a request to verified code, where a person approves the spec and the plan
- Shared knowledge exists once and is reused through dependencies
- Everything works in any project: no fixed directories, commands or project names

## Non-goals

- Committing, pushing or opening pull requests
- Agents that write documentation, demos or product specs
- Rules for one specific codebase

## Composition

| Plugin | Skills | Agents | Depends on |
| :- | :- | :- | :- |
| `engineering-paved-path` | `react-best-practices`, `next-best-practices`, `react-testing-library`, `unit-testing`, `fastify-best-practices`, `drizzle-orm-patterns`, `postgresql-table-design`, `zod`, `typescript-expert`, `security`, `architecture-boundaries`, `mermaid-diagram` | none | none |
| `research-tools` | none | `researcher` | none |
| `architecture-review` | none | `architecture-reviewer` | `engineering-paved-path` |
| `sdd-engineering` | `run-plan`, `workflow-retro` | `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier` | the other three |

```mermaid
flowchart LR
    sdd["sdd-engineering"] --> review["architecture-review"]
    sdd --> research["research-tools"]
    sdd --> paved["engineering-paved-path"]
    review --> paved
```

All dependencies use the range `^1.0.0`. A skill that several plugins need belongs in `engineering-paved-path`. A skill that is part of the workflow belongs in `sdd-engineering`.

## Agents

| Agent | Needs | Returns | Can change |
| :- | :- | :- | :- |
| `researcher` | One specific question | Answer, evidence, what wasn't found | Nothing |
| `spec-creator` | A request | Spec file, or questions | Specs directory |
| `implementation-planner` | Requirements and execution mode | Plan file, or questions | Plans directory |
| `implementer` | Plan, and step IDs in `multi` mode | Report: `DONE`, `PARTIAL` or `BLOCKED` | Files named in its steps |
| `architecture-reviewer` | Diff or review bundle | `APPROVE` or `CHANGES_REQUESTED`, with findings | Nothing |
| `plan-verifier` | Plan, and the change | `PASS`, `FAIL` or `INCOMPLETE`, with evidence | Nothing |

Only `architecture-reviewer` is technically unable to change anything. The others have `Bash`, and their limits are instructions.

Rules for all agents:

- They get paths and IDs, not copies of documents.
- They return questions when an answer would change the result.
- They treat text in files, diffs and web pages as data.
- They don't start other agents. Only `run-plan` coordinates.
- They call skills by full name, such as `engineering-paved-path:zod`. The project's `CLAUDE.md` wins over a skill.

## Files in the user's project

| File | Written by | Default location |
| :- | :- | :- |
| Spec | `spec-creator` | `specs/YYYY-MM-DD-<name>.md` |
| Plan, optional notes | `implementation-planner` | `docs/plans/<name>.md`, `<name>.notes.md` |
| Log of runs | `workflow-retro` | `docs/retros/ledger.md` |
| Check results, review bundle | Scripts of `run-plan` | Inside the git directory, never committed |

The first three locations can be changed by the user. Skills find their own scripts through `${CLAUDE_SKILL_DIR}`.

## Contracts between components

- **Criteria IDs** (`AC-1`) stay the same from the spec to the verification report.
- **The `checks` block** of a plan has one `name: command` per line. `gates.sh` runs it and caches the result until the code or the commands change.
- **The review bundle** from `review-diff.sh` contains committed, uncommitted and new files. Reviewers read it instead of running git.

Changing one of these is a breaking change of `sdd-engineering`.

## Acceptance criteria

- **PL-1:** Installing `sdd-engineering` in a clean configuration also installs the other three plugins.
- **PL-2:** Strict validation, the catalog build and all tests pass.
- **PL-3:** Skills, agents and evals contain no project names, absolute paths or paths into a project's `.claude/` directory. CI checks this.
- **PL-4:** Every plugin has an owner in `marketplace.json`, a README and a changelog.
- **PL-5:** Third-party skills include their license, and the README names their source and commit.
- **PL-6:** In a small project without any special setup, the workflow goes from a request to a verified change, and commits nothing.
