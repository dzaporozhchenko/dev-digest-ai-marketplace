# Architecture Review

A read-only agent that checks a change for one thing: does it cross an architectural boundary it shouldn't?

## Install

```text
/plugin marketplace add dzaporozhchenko/dev-digest-ai-marketplace
/plugin install architecture-review@dev-digest-ai
```

This also installs `engineering-paved-path`, which contains the checklist the agent uses.

## Agent: `architecture-reviewer`

It looks for ten kinds of violations, among them:

- imports that reach into another package or module
- dependencies between layers in the wrong direction
- incompatible changes to shared contracts
- missing tenant or owner filters in queries
- edited migrations and circular dependencies

The full list is in the skill [`architecture-boundaries`](../engineering-paved-path/skills/architecture-boundaries/SKILL.md).

## How to use it

The agent can't run git, so give it the change as a file. `git add -N` makes git include new files:

```bash
git add -N .
git diff main > /tmp/review.diff
```

```text
Use the architecture-reviewer agent on /tmp/review.diff
```

With `sdd-engineering`, `/sdd-engineering:run-plan` prepares the change and starts the review for you.

## Tell it your rules

The agent takes the rules from your project: `CLAUDE.md`, `AGENTS.md`, architecture documents, decision records and import rules in the linter. A few lines are enough:

```markdown
## Architecture
- Modules use each other only through their `index.ts`.
- Only repositories access the database. Every query filters by `tenantId`.
- Never edit a migration that has been merged.
```

Without written rules, it compares the change with neighboring code. Such findings are never blockers.

## What you get

A verdict, `APPROVE` or `CHANGES_REQUESTED`, and a table of findings. Each has a severity, a confidence level, the rule and where it is written, the file and line, and a direction for the fix. No findings is a normal result.

| Severity | Meaning |
| :- | :- |
| `blocker` | Breaks something other code, data or CI relies on now |
| `major` | Violates a rule and should be fixed before merging |
| `minor` | A deviation with no immediate risk |

## Permissions and data access

- **Tools:** `Read`, `Grep`, `Glob`, `Skill`. It can't edit files, run commands or access the network.
- No hooks, scripts or MCP servers.

## Limits

It doesn't check style, security, performance or whether the plan was completed. In the report, it lists places a security reviewer should look at.

Versions are listed in [CHANGELOG.md](CHANGELOG.md).
