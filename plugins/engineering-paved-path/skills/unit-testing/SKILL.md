---
name: unit-testing
description: Rules for fast, deterministic unit tests in TypeScript and JavaScript, with Vitest examples. Use when writing, fixing or reviewing unit tests, when a test is flaky, or when deciding what to mock, including code that calls an LLM. For component tests, use react-testing-library. Not for integration or end-to-end tests.
---

# Unit testing

A unit test runs without network, a database or the real clock, and gives the same result every time, alone or in any order.

Follow the project's test framework, file names and helpers. The examples use Vitest.

## What to test

- Test behavior through the public function, not its private steps.
- Start with the cases that would hurt: boundaries, empty input, errors, then the normal path.
- Name the test after the rule it protects: `keeps an unexpired session`.
- If you can't say which rule a test protects, don't write it. Never copy the current output into an expectation just to get a passing test.
- For a bug fix, first write the test that fails because of the bug.

## Control time and randomness

```ts
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { isExpired } from './session';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

it('expires a session exactly 30 minutes after the last activity', () => {
  expect(isExpired({ lastSeen: new Date('2026-01-01T11:30:00Z') })).toBe(true);
  expect(isExpired({ lastSeen: new Date('2026-01-01T11:30:01Z') })).toBe(false);
});
```

- Don't call `Date.now()`, `new Date()` without arguments or `Math.random()` in a test.
- Use fixed ids such as `'user-1'`. If the code generates an id, check its format, not its value.
- Set the time zone explicitly when the result depends on it.

## Mock only the edges

Mock what leaves the process: network, database, file system, clock. Use the real thing for everything else.

- Never mock the unit under test or its pure helpers.
- Prefer a small fake passed as an argument to mocking a module.
- Give fakes the real type, so that they stop compiling when the interface changes.
- Check calls to a mock only when the call itself is the behavior, such as "sends one email".

## Clean up

Undo everything a test changes, in `afterEach`:

| Changed | Undo |
| :- | :- |
| Fake timers | `vi.useRealTimers()` |
| Spies | `vi.restoreAllMocks()` |
| Globals | `vi.unstubAllGlobals()` |
| Environment variables | `vi.unstubAllEnvs()` |
| Temporary files, servers | Remove or close them |

What `restoreAllMocks` does to `vi.fn()` depends on the Vitest version. Create such mocks inside each test.

## Code that calls an LLM

- Pass a fake client that returns a fixed response.
- Check the parsed structure and how your code reacts, never the wording.
- Cover the bad answers: invalid JSON, a missing field, a refusal, a timeout.
- Measure the quality of prompts with evals, not unit tests.

## Assertions

- Prefer specific matchers: `toEqual` and `toMatchObject` explain a failure better than `toBe(true)`.
- Don't snapshot output with dates, ids or generated text.
- For errors, check the type or message: `await expect(load()).rejects.toThrow(/not found/)`.
- Always `await` asynchronous expectations.

## Review checklist

- [ ] Passes alone, in any order and offline
- [ ] Fails when the behavior is broken: try it
- [ ] No real clock, randomness, network or fixed delays
- [ ] Only the edges are mocked
- [ ] Every changed global state is restored
