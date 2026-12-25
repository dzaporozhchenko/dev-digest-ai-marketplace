# Cost baseline

Each enabled plugin adds tokens to every session, mostly from skill and agent descriptions. This file records that cost so growth is visible in review.

## Measure

```bash
claude --plugin-dir ./plugins/<plugin-name> plugin details <plugin-name>
```

- **Always-on**: tokens added to every session while the plugin is enabled.
- **On-invoke**: tokens added when a skill or agent runs, shown per component.

The figures are Claude Code's estimates and can change between its versions. Compare numbers measured with the same version.

## Baseline

| Plugin | Version | Always-on | Largest on-invoke | Claude Code | Date |
| :- | :- | -: | :- | :- | :- |
| `engineering-paved-path` | 1.0.0 | ~1,463 | `typescript-expert`, ~6k | 2.1.358 | 2026-12-25 |
| `research-tools` | 1.0.0 | ~107 | `researcher`, ~1k | 2.1.358 | 2026-12-25 |
| `architecture-review` | 1.0.0 | ~119 | `architecture-reviewer`, ~950 | 2.1.358 | 2026-12-25 |
| `sdd-engineering` | 1.0.0 | ~675 | `implementation-planner`, ~2.1k | 2.1.358 | 2026-12-25 |

Update a plugin's row in the pull request that changes its components or descriptions, and explain any noticeable increase there. Installing `sdd-engineering` with its dependencies adds about 2,400 tokens to every session.
