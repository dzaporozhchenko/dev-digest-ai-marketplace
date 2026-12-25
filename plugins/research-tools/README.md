# Research Tools

A read-only agent that answers one specific question about your code, or about a library or specification, and shows its evidence.

## Install

```text
/plugin marketplace add dzaporozhchenko/dev-digest-ai-marketplace
/plugin install research-tools@dev-digest-ai
```

## Agent: `researcher`

| Ask it | It looks in |
| :- | :- |
| Where and how something is implemented | Files and git history of the current project |
| Why it was done that way | Commits, decision records, comments |
| What a library, API or standard says | Official documentation, source code, changelogs |
| Whether you use a library correctly | Both, starting with the version you have installed |

```text
Use the researcher agent: where is session expiry checked, and is it checked for API tokens too?
```

```text
Ask research-tools:researcher in brief mode: does Fastify validate response bodies by default?
```

## What you get

- A short answer with a confidence level
- Findings, each linked to a file and line, or to a page and its version
- Guesses marked as **Inference** or **Assumption**
- **Not found**: what it looked for without success, so that silence isn't mistaken for "doesn't exist"

If the question is too vague, it returns up to three questions instead of guessing. In **brief mode**, the answer has at most 300 words. This suits input for a spec or a plan.

## Works well with

`sdd-engineering` uses it to settle facts before a spec or plan is written.

## Permissions and data access

- **Tools:** `Read`, `Grep`, `Glob`, `Bash`, `WebSearch`, `WebFetch`. It has no tools for editing files.
- **Bash** is needed for git history. The agent is told to run only commands that change nothing. This is an instruction, not a technical barrier, so your permission settings still matter.
- **Network:** search queries and page addresses leave your machine. The agent is told not to include source code or private names.
- No hooks, scripts or MCP servers.

## Limits

- It answers questions; it doesn't recommend or implement changes unless you ask.
- It can't open pages that need a login.

Versions are listed in [CHANGELOG.md](CHANGELOG.md).
