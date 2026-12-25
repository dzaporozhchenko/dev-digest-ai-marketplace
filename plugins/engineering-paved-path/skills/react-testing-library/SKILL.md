---
name: react-testing-library
description: How to test React components through what the user sees, with React Testing Library and Vitest or Jest. Use when writing, fixing or reviewing component tests, choosing queries, or debugging act warnings and flaky async tests. For non-UI tests, use unit-testing.
---

# React Testing Library

Test what a user can see and do. A test that breaks when you rename a state variable but not when the button stops working is testing the wrong thing.

## Choose a query

Use the first one that fits:

1. `getByRole('button', { name: /save/i })`: almost everything
2. `getByLabelText`: form fields
3. `getByPlaceholderText`, `getByText`, `getByDisplayValue`: when there is no role or label
4. `getByAltText`, `getByTitle`
5. `getByTestId`: last resort, for elements a user can't identify

If `getByRole` can't find an element, the component may have an accessibility problem. Fix the component before reaching for a test id.

| Variant | Use it for |
| :- | :- |
| `getBy` | The element is there now |
| `queryBy` | Asserting that it is **not** there |
| `findBy` | The element appears later |

Query through `screen`. Use `within(element)` to narrow the search to a row or dialog.

## Simulate the user

Use `user-event`, not `fireEvent`. It produces the whole sequence of events a browser would.

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

it('submits the entered email', async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  render(<SignupForm onSubmit={onSubmit} />);

  await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
  await user.click(screen.getByRole('button', { name: /sign up/i }));

  expect(onSubmit).toHaveBeenCalledWith({ email: 'ada@example.com' });
});
```

Create `user` before `render`, and `await` every call.

## Wait for changes

- Something will appear: `await screen.findByText('Saved')`
- Something will disappear: `await waitForElementToBeRemoved(() => screen.queryByRole('progressbar'))`
- Any other condition: `await waitFor(() => expect(onSave).toHaveBeenCalled())`

Put one assertion in `waitFor`, and never an action: the callback can run many times. Don't use fixed delays.

An `act` warning usually means that the component updated after the test finished. Wait for the final state instead of wrapping code in `act`.

## Set up the environment

- Wrap providers once, in a project `renderWithProviders` helper. Reuse it if it exists.
- Mock the network, not your own hooks or child components.
- Create a new query or store client for each test, so that no cache is shared.
- Test a hook through a component. Use `renderHook` for hooks shared as a library.
- With fake timers, use `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })`, otherwise the test hangs.

## What to test

- What appears for each state: loading, empty, error, data
- What happens after each user action
- Conditions that hide or disable something

Don't test CSS classes, internal state, call order of internal functions or the behavior of a library. Avoid large snapshots: nobody reviews them.

## Review checklist

- [ ] Queries use roles and labels
- [ ] Every `user` call and `findBy` is awaited
- [ ] `queryBy` is used only for absence
- [ ] The test fails when the behavior breaks
- [ ] No fixed delays or manual `act`

Documentation: [testing-library.com](https://testing-library.com/docs/)
