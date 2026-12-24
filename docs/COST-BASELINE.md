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
| `engineering-paved-path` | 0.1.0 | ~0 | none | 2.1.358 | 2026-12-24 |
| `research-tools` | 0.1.0 | ~0 | none | 2.1.358 | 2026-12-24 |
| `architecture-review` | 0.1.0 | ~0 | none | 2.1.358 | 2026-12-24 |
| `sdd-engineering` | 0.1.0 | ~0 | none | 2.1.358 | 2026-12-24 |

Update a plugin's row in the pull request that changes its components or descriptions, and explain any noticeable increase there. Set numeric budgets once the plugins have real content to measure.
