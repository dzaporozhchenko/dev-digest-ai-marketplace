---
name: run-plan
description: Carries out an approved implementation plan from start to finish. Dispatches implementer agents, runs the plan's checks, has the result reviewed by architecture-reviewer and plan-verifier, and fixes their findings in a limited number of rounds. Use when the user asks to run, execute or implement an existing plan file. Doesn't write specs or plans, and never commits.
argument-hint: "plan:<path> [mode:single|multi] [max-fix:<n>] [notes]"
---

# Run a plan

You coordinate. Agents write and review the code; you start them, pass results on and decide what happens next. Don't implement or review anything yourself.

## Input

| Argument | Meaning | Default |
| :- | :- | :- |
| `plan:<path>` | The plan to carry out. Required | none |
| `mode:single` or `mode:multi` | One implementer, or several at the same time | the plan's mode |
| `max-fix:<n>` | Maximum number of fix rounds | 3 |
| Other text | Notes for this run | none |

Arguments given: $ARGUMENTS

If there is no plan path, ask for it. Don't guess.

## Rules

- **Never** commit, push, stash, reset, switch branches or open a pull request. The run ends with changes in the working tree.
- Pass **paths and IDs** to agents, not copies of the plan or the diff.
- Two agents may work at the same time only if their files don't overlap. Check this yourself, whatever the plan says.
- Don't hide a problem to finish the run. "Stopped at S3 because …" is a valid result.

## 1. Read and check the plan

1. Read the plan. You need the mode, the steps with **Files** and **Depends on**, and the `checks` block.
2. If its status isn't approved and the user hasn't approved it in this conversation, ask. Show the commands from the `checks` block, because they will run on the user's machine. After approval, set `Status: approved <date>` in the plan, so that the agents don't question it.
3. Look at `git status`. If there are unrelated uncommitted changes, tell the user that they will be part of the review, and ask whether to continue.
4. Note the current commit (`git rev-parse HEAD`). It is the **base** for the review.
5. Group the steps into packages. If S2 depends only on S1, and nothing else depends on S1, they belong to one package, and so on along the chain. Separate agents would only read the same code again.
6. Order the packages into phases: a package belongs to the first phase after everything it depends on. In one phase, packages that share a file run one after another.
7. Tell the user the order in one line, with packages in brackets, for example `[S1] → ([S2, S3], [S4]) → [S5], up to 3 fix rounds`.

## 2. Implement

**Single:** start one `sdd-engineering:implementer` with the plan path and mode `single`.

**Multi:** for each phase, start one `sdd-engineering:implementer` per package, all in one message. Give each the plan path, mode `multi`, its step IDs, and the files the others are changing. Wait for the whole phase before the next one.

If an agent reports `BLOCKED`, or a failed step that others depend on, don't continue past it. Answer from the plan if you can, otherwise ask the user.

Then run the checks once:

```bash
"${CLAUDE_SKILL_DIR}/scripts/gates.sh" <plan>
```

If a check can't run here, for example because it needs Docker, use `--skip <name>` and mention it in the report. If a check fails, give the log path to the implementer that owns the code. This counts as a fix round.

## 3. Review

Create the review bundle and note the path it prints:

```bash
"${CLAUDE_SKILL_DIR}/scripts/review-diff.sh" <base>
```

**Small change:** at most 15 files, and no new module, shared contract, migration or dependency between packages. Start `sdd-engineering:plan-verifier` in `combined` mode.

**Otherwise,** start both in one message:

- `architecture-review:architecture-reviewer` with the bundle and the plan
- `sdd-engineering:plan-verifier` in `standard` mode

Give the verifier the plan, the bundle, the original request if you have it, and this command for the check results, with the real path and the same `--skip` options:

```bash
"${CLAUDE_SKILL_DIR}/scripts/gates.sh" --check <plan>
```

## 4. Fix

Fix these:

- architecture findings with severity `blocker` or `major`
- items that are `Not met` or `Partly met`, including tests the plan requires
- failed checks

Only report `minor` findings and `Unverifiable` items.

Repeat until nothing is left or `max-fix` is reached:

1. Send each finding to the implementer that wrote the code. Continue that agent with SendMessage if possible; otherwise start a new one with the plan path. Include the finding's ID, text and location. Don't let two agents edit the same file at the same time.
2. Run the checks again.
3. Create a new bundle. Ask the reviewers to check the earlier findings and what changed since.
4. If the same findings remain, stop. Another round won't help.

If an implementer shows with evidence that a finding is wrong, don't force the change. Report the disagreement to the user.

## 5. Report

```markdown
## Plan finished: <task> | Plan stopped: <task>

- **Plan:** `<path>` · mode <mode> · steps done <n of m>
- **Checks:** <name: passed, failed or skipped>
- **Architecture:** <verdict, or checked in combined mode>
- **Plan verification:** <verdict>, <met n of m>
- **Fix rounds:** <n of max>

### Needs your attention
- <remaining findings, unverifiable items, skipped checks, differences from the plan; or none>

### Next
Nothing is committed. Review the changes with `git diff`. To see what this run cost, use `/sdd-engineering:workflow-retro`.
```
