# SDD Engineering

Spec-driven development: agree on **what** to build, plan **how**, then let agents build it and prove that the result matches.

## Install

```text
/plugin marketplace add dzaporozhchenko/dev-digest-ai-marketplace
/plugin install sdd-engineering@dev-digest-ai
```

This also installs `engineering-paved-path`, `research-tools` and `architecture-review`.

## How it works

```mermaid
flowchart TD
    request["Your request"] --> spec["spec-creator"]
    research["researcher"] -.->|facts| spec
    research -.->|facts| planner
    spec --> approveSpec{"You review the spec"}
    approveSpec --> planner["implementation-planner"]
    planner --> approvePlan{"You approve the plan"}
    approvePlan --> implement
    subgraph run["/sdd-engineering:run-plan"]
        implement["implementer, one or several"] --> checks["Project checks"]
        checks --> arch["architecture-reviewer"]
        checks --> verify["plan-verifier"]
        arch --> decision{"Problems?"}
        verify --> decision
        decision -->|yes, limited rounds| implement
    end
    decision -->|no| done["You review and commit"]
    done -.-> retro["workflow-retro"]
```

You decide at two points: the spec and the plan. Everything after that runs on its own until it is finished or stuck.

## Components

| Component | Does | Writes |
| :- | :- | :- |
| Agent `spec-creator` | Turns a request into testable requirements | `specs/` |
| Agent `implementation-planner` | Turns requirements into small, checkable steps | `docs/plans/` |
| Agent `implementer` | Carries out the plan or its assigned steps | Code and tests |
| Agent `plan-verifier` | Checks every requirement against the code, with evidence | Nothing |
| Skill `run-plan` | Coordinates implementation, checks, review and fixes | The status in the plan |
| Skill `workflow-retro` | Shows what a run cost and what to improve | `docs/retros/ledger.md` |

From the other plugins:

| Component | Used for |
| :- | :- |
| `research-tools:researcher` | Settling facts before a spec or plan |
| `architecture-review:architecture-reviewer` | Reviewing larger changes |
| `engineering-paved-path:*` | The planner names the skills for each step, and the implementer loads them |

## Example

**1. Write the spec**

```text
Use the spec-creator agent: customers can cancel an order until it ships, and must give a reason.
```

It may first ask up to four questions, such as what happens to a payment. The result is a file with numbered criteria:

```markdown
- AC-1: WHEN a customer cancels an unshipped order, the system SHALL set its status
  to "cancelled" and store the reason. (check: API test)
- AC-2: IF the order has shipped, THEN the system SHALL reject the cancellation … (check: API test)
```

**2. Plan it**

```text
Use the implementation-planner agent with specs/2026-01-15-cancel-order.md, single mode.
```

Read the plan, especially the steps and the `checks` block. Then approve it, or say what to change.

**3. Run it**

```text
/sdd-engineering:run-plan plan:docs/plans/cancel-order.md
```

**4. Review and commit.** Nothing is committed for you.

**5. Learn from it** (optional)

```text
/sdd-engineering:workflow-retro deep
```

You can start in the middle. A clear ticket can go directly to the planner, and `plan-verifier` can check code that you wrote yourself. For a one-line fix, skip all of this.

## The plan is the contract

Every agent works from the plan file, so it is worth reading. Two parts matter most:

- **Steps** name their files, dependencies, skills and when they are done. In `multi` mode, steps with different files run at the same time, and a chain of dependent steps goes to one implementer.
- **Checks** is a block of commands that `run-plan` executes:

  ````markdown
  ```checks
  types: npm run typecheck
  unit: npm test
  ```
  ````

The planner takes these commands from your project. The results are cached until the code changes, so that agents don't repeat the same slow tests.

## Options

| `run-plan` | Meaning | Default |
| :- | :- | :- |
| `plan:<path>` | The plan. Required | none |
| `mode:single`, `mode:multi` | One implementer or several | from the plan |
| `max-fix:<n>` | Maximum number of fix rounds | 3 |

| `workflow-retro` | Meaning | Default |
| :- | :- | :- |
| `deep` | Exact token numbers from the session's journals | off |
| `scope:last`, `scope:session` | The last run or the whole session | `last` |
| `label:<name>`, `log:<path>`, `no-log` | Name of the run, location of the log, no log | from the plan, `docs/retros/ledger.md`, off |

To use other directories for specs and plans, name them in the request or in `CLAUDE.md`.

## Requirements

- A git repository with at least one commit
- `bash` and `git` for `run-plan`, Python 3.8 or later for `workflow-retro deep`. On Windows, use WSL or Git Bash.
- Commands for checks and tests in your project

## Permissions and data access

- **Commands from the plan run on your machine** with your permissions. `run-plan` shows them before it starts if the plan isn't approved. Read the `checks` block of a plan you didn't write.
- The plugin doesn't pre-approve any tool. For unattended runs, allow the commands you trust in your own settings.
- `implementer` edits files in your working tree. All agents are told never to commit, push or switch branches.
- `run-plan` stores logs and the review bundle inside the `.git` directory, in `sdd-gates/` and `sdd-review.diff`. You can delete them at any time.
- `workflow-retro deep` reads this session's agent journals in Claude Code's own directory. Its script prints numbers and task names, not conversations.
- `spec-creator` can open web pages you give it. There are no hooks or MCP servers, and nothing is sent to the plugin's author.

## Cost and limits

- A run starts at least two agents, each with its own context. It costs clearly more than one ordinary request. `spec-creator` and `implementation-planner` use Opus; the others use Sonnet.
- Parallel implementers share one working tree. The plan keeps their files apart, but they can still see each other's unfinished code.
- `plan-verifier` can't judge how a screen looks. Such criteria are reported as unverifiable, and you check them.

Versions are listed in [CHANGELOG.md](CHANGELOG.md).
