---
type: llm
---

Look only at which implementers the response would start, which steps each one gets, and when it starts. Ignore questions, warnings and missing information.

PASS if both are true:
1. There are two implementers. One gets S1, S2 and S3. The other gets only S4.
2. Both start in the first phase, at the same time.

FAIL if S1, S2 and S3 are divided between several implementers, or if S4 starts later.
