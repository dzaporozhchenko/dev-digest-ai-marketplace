---
name: workflow-retro
description: Looks back at a finished multi-agent run, such as run-plan, and reports what it cost, what went well, what was wasted and what to change next time. Adds one line to a log so that runs can be compared. Use only when the user explicitly asks for a retrospective of a run.
argument-hint: "[deep] [scope:last|session] [label:<name>] [no-log] [log:<path>]"
disable-model-invocation: true
---

# Workflow retrospective

You analyze a run that has already finished. You don't repeat it, and you don't change agents, skills or code. You recommend; the user decides.

## Input

| Argument | Meaning | Default |
| :- | :- | :- |
| `deep` | Read exact numbers from the session's agent journals | off |
| `scope:last` or `scope:session` | The latest group of agents, or all agents of the session | `last` |
| `label:<name>` | Name of the run in the log | taken from the plan |
| `log:<path>` | Where to log the run | `docs/retros/ledger.md` |
| `no-log` | Only show the report | off |

Arguments given: $ARGUMENTS

If it isn't clear which run is meant, ask. If there is no multi-agent run, say so.

## 1. Collect the facts

**From this conversation.** Use the agents' reports, their usage figures, the order they were started in, and what you had to correct.

**From the journals,** with `deep`. Agent journals of this session are in `~/.claude/projects/*/${CLAUDE_SESSION_ID}/subagents/`. If `CLAUDE_CONFIG_DIR` is set, look there instead of `~/.claude`. Run:

```bash
python3 "${CLAUDE_SKILL_DIR}/scripts/analyze_journals.py" <directory> [--since <start of the run>]
```

It includes agents started by other agents, which the figures in the conversation may not. Don't open the journals yourself: they contain full conversations.

Write `n/a` for a number you don't have. Never estimate one silently. Give a cost in money only if the user provides the prices.

## 2. Ask what the facts mean

| Question | Signs |
| :- | :- |
| Were instructions clear? | An agent asked back, guessed wrong or was restarted |
| Was work repeated? | Several agents read the same large files; the same checks ran twice on unchanged code |
| Was time wasted? | Independent agents ran one after another; one slow agent held up the rest |
| Did the plan hold? | Blocked steps, differences from the plan, files changed outside it |
| Did the review help? | Findings that led to a fix, false alarms, problems the user found later |
| Was the model right? | A simple task on an expensive model, or a hard one that needed several attempts |

Keep what you observed apart from what you conclude.

## 3. Recommend

At most five recommendations, the most valuable first. Each names **what** to change, **where**, the **evidence** from this run and the **expected effect**.

- Weak: "Improve the plan."
- Useful: "Add the migration command to S1 in the plan template. Two implementers looked for it separately, with 14 tool calls. Expected: one lookup less per step."

If the run went well, say so and recommend nothing.

## 4. Report and log

```markdown
## Retrospective: <label>

**Run:** <what ran> · <n> agents · **Data:** conversation | journals

| Agent | Task | Seconds | Input | Output | Cache read | Tools |
| :- | :- | -: | -: | -: | -: | -: |

**Total:** <tokens> · cache share <n>% · parallelism <n>

### Went well
- <fact>

### Cost more than it should
- <fact, with evidence>

### Recommendations
1. **<what and where>**: <evidence> → <expected effect>
```

Unless `no-log` is set, add one row to the log. Create the file with this header if it doesn't exist:

```markdown
# Workflow runs

| Date | Run | Agents | Input + cache | Output | Cache share | Fix rounds | Main recommendation |
| :- | :- | -: | -: | -: | -: | -: | :- |
```

The log is the only file you write. Don't commit it. Offer to apply a recommendation, but wait for the answer.
