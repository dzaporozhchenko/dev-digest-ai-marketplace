---
name: react-best-practices
description: React component, state, effect and performance rules for React 19. Use when writing, refactoring or reviewing React components and hooks, or when debugging extra renders, stale state or effect loops. For framework features such as routing and Server Components in Next.js, use next-best-practices.
---

# React best practices

Check the React version in `package.json` first. Rules marked **19** need React 19 or later.

## State

- Store the minimum. If a value can be computed from props or other state, compute it during render.
- Keep state in the closest component that needs it. Move it up only when a sibling needs it too.
- Use one state value for things that change together, and a status union instead of several booleans: `'idle' | 'loading' | 'error' | 'done'`.
- Never mutate state. Create new objects and arrays.
- When the next value depends on the previous one, pass a function: `setCount((n) => n + 1)`.
- Use a reducer when many events update the same state.
- Keep server data in the project's data library, not copied into `useState`.

```tsx
// Wrong: a second source of truth that can go stale
const [fullName, setFullName] = useState('');
useEffect(() => setFullName(`${first} ${last}`), [first, last]);

// Right
const fullName = `${first} ${last}`;
```

## Effects

An effect synchronizes a component with something outside React: a subscription, a timer, a non-React widget. If nothing external is involved, you probably don't need one.

| You want to | Do this instead of an effect |
| :- | :- |
| Transform data for rendering | Compute it during render |
| React to a user action | Put the code in the event handler |
| Reset state when a prop changes | Give the component a `key` |
| Tell the parent about a change | Call the callback in the same event handler |
| Load data | Use the framework or data library |

When you do need one:

- Return a cleanup function for everything the effect starts.
- List every reactive value it reads. Don't silence the linter; change the code so that the dependency isn't needed.
- Ignore or abort outdated async results, otherwise a slow first response overwrites a fast second one.
- `useEffectEvent` (React 19.2) reads the latest value without re-running the effect. Don't use it to hide a real dependency.

```tsx
useEffect(() => {
  const controller = new AbortController();
  loadUser(id, controller.signal).then(setUser, (error) => {
    if (error.name !== 'AbortError') setError(error);
  });
  return () => controller.abort();
}, [id]);
```

## Components

- Call hooks at the top level only, never in conditions, loops or after an early return.
- Never define a component inside another component: it is a new type on every render, so its state is lost.
- Use stable ids as list keys. An array index breaks state when items are inserted, removed or reordered.
- Prefer `children` and composition to a growing list of boolean props.
- Rendering must be pure: no mutations, no subscriptions, no `Date.now()` or `Math.random()` in the output.
- `{count && <List />}` renders `0`. Write `{count > 0 && <List />}`.
- **19:** pass `ref` as a normal prop. `forwardRef` still works but isn't needed.

## Forms and async actions

- **19:** `useActionState` holds the result and pending state of a form action.
- **19:** `useOptimistic` shows the expected result while an action runs.
- `useTransition` keeps the interface responsive during a non-urgent update.
- Disable submission while pending, and show errors next to the field they belong to.

## Performance

1. Measure with the React Profiler before changing anything.
2. Fix the structure first: move state down, or pass the slow part as `children`.
3. If the project uses React Compiler, don't add `useMemo`, `useCallback` or `memo` by hand. Without it, use them for measured slow calculations and for props of memoized children.
4. Virtualize long lists, and load heavy components with `lazy`.

## Accessibility

- Use the native element: `button` for actions, `a` for navigation. A clickable `div` has no keyboard support.
- Every input has a label. Every icon-only button has an accessible name.
- Move focus into a dialog when it opens, and back when it closes.

## Review checklist

- [ ] No state that could be computed
- [ ] Every effect synchronizes with something external and cleans up after itself
- [ ] No race between async results
- [ ] Stable keys, no nested component definitions
- [ ] Loading, empty and error states exist
- [ ] Works with a keyboard

Sources: [react.dev/learn](https://react.dev/learn), [react.dev/reference](https://react.dev/reference/react)
