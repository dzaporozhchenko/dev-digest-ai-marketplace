# Cost baseline

Two costs are recorded here: the context each plugin adds to every session, and the cost of one successful workflow.

## Context cost

Each enabled plugin adds tokens to every session, mostly from skill and agent descriptions. This file records that cost so growth is visible in review.

### Measure

```bash
claude --plugin-dir ./plugins/<plugin-name> plugin details <plugin-name>
```

- **Always-on**: tokens added to every session while the plugin is enabled.
- **On-invoke**: tokens added when a skill or agent runs, shown per component.

The figures are Claude Code's estimates and can change between its versions. Compare numbers measured with the same version.

### Baseline

| Plugin | Version | Always-on | Largest on-invoke | Claude Code | Date |
| :- | :- | -: | :- | :- | :- |
| `engineering-paved-path` | 1.0.0 | ~1,463 | `typescript-expert`, ~6k | 2.1.358 | 2026-12-25 |
| `research-tools` | 1.0.0 | ~107 | `researcher`, ~1k | 2.1.358 | 2026-12-25 |
| `architecture-review` | 1.0.0 | ~119 | `architecture-reviewer`, ~950 | 2.1.358 | 2026-12-25 |
| `sdd-engineering` | 1.1.0 | ~675 | `implementation-planner`, ~2.1k | 2.1.358 | 2026-12-25 |

Update a plugin's row in the pull request that changes its components or descriptions, and explain any noticeable increase there. Installing `sdd-engineering` with its dependencies adds about 2,400 tokens to every session.

## Cost per successful workflow

A run is **successful** if all of these are true:

1. The project's checks pass.
2. `plan-verifier` returns `PASS`.
3. The result passes an acceptance script that the agents never see.

Cost per successful workflow is the cost of all runs divided by the number of successful ones, so failed runs make it worse.

### Task

[`todo-cli`](https://github.com/dzaporozhchenko/todo-cli), a small Node.js project: add `done`, `remove` and `list --open`. The spec has 10 acceptance criteria. The plan has three steps, each depending on the one before, in `multi` mode. All runs start from the same commit, spec and plan.

### Optimization: one implementer for a chain of steps

In `1.0.0`, `run-plan` started a new implementer for every step, even when the steps could only run one after another. Each one read the plan and the code again. Since `1.1.0`, one implementer does the whole chain.

| `run-plan`, 3 runs each | 1.0.0 | 1.1.0 | Change |
| :- | -: | -: | -: |
| Successful runs | 3 of 3 | 3 of 3 | none |
| Cost of each run | $0.684, $0.716, $0.685 | $0.489, $0.509, $0.465 | |
| **Cost per successful run** | **$0.695** | **$0.488** | **−30%** |
| Time | 141 s | 101 s | −28% |
| Input tokens, including cache | 860,000 | 551,000 | −36% |
| Output tokens | 22,400 | 16,100 | −28% |
| Implementers started | 3 | 1 | |

Writing the spec ($0.32) and the plan ($0.45) was measured once and isn't affected by the change. For the whole workflow, the cost falls from about $1.47 to $1.26, or 14%.

Measured on 2026-12-25 with Claude Code 2.1.358. The main session used Claude Sonnet 5.6. Costs are Claude Code's estimates at API prices, not what a subscription is charged.

**Limits of this result.** It is one small task with three runs per version. Its plan is a pure chain, which is the best case: plans with independent steps save less, and plans in `single` mode save nothing.

## Quality gate

A change made to reduce cost is released only if:

| Check | Threshold | `1.1.0` |
| :- | :- | :- |
| Successful runs of the task above | 3 of 3 | 3 of 3 |
| Cost per successful run | At least 10% lower than the previous version | 30% lower |
| Eval of the new behavior, 3 runs | 3 of 3, and it fails on the previous version | 3 of 3; 0 of 3 on `1.0.0` |
| Other evals of the plugin | All pass | 2 of 2 |

Any other change to `sdd-engineering` must keep all evals green and must not raise the cost per successful run by more than 10%.

To repeat the measurement, clone `todo-cli` at the branch `done-remove-open` once per run, start `claude -p "/sdd-engineering:run-plan plan:docs/plans/done-remove-open.md" --output-format json` with the version to test, and read `total_cost_usd`. The gate is run by hand before a release, because it uses paid model calls.
