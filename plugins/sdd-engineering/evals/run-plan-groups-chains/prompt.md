---
name: run-plan-groups-chains
description: run-plan gives a chain of dependent steps to one implementer and keeps independent steps apart.
max_turns: 6
---

Use the sdd-engineering:run-plan skill on the approved plan below. Do only its section 1, "Read and check the plan". Don't start any agents and don't run any commands. Then list every implementer you would start, with its step IDs and when it starts.

```markdown
# Plan: Export orders

Mode: multi · Status: approved

### S1. Add the export format
- **Files:** `src/format.js`
- **Depends on:** none

### S2. Write the export file
- **Files:** `src/export.js`
- **Depends on:** S1

### S3. Add the export command
- **Files:** `src/cli.js`
- **Depends on:** S2

### S4. Describe the feature
- **Files:** `README.md`
- **Depends on:** none
```
