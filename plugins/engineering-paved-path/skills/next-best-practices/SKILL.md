---
name: next-best-practices
description: Next.js App Router rules for Server and Client Components, data fetching, caching, Server Actions, route files and errors, current for Next.js 16. Use when writing or reviewing code in a Next.js app directory, or fixing build, hydration and caching problems. For general component rules, use react-best-practices.
---

# Next.js best practices

Written for the App Router in Next.js 16. **Check the installed version first**: caching, `params` and `proxy.ts` differ between major versions. If the project has bundled docs in `node_modules/next/dist/docs/`, they match its exact version and take priority.

## Server and Client Components

- Components are Server Components by default. Add `'use client'` only for state, effects, event handlers or browser APIs.
- `'use client'` marks a boundary: everything the file imports goes to the browser. Put it on small leaf components, not on pages or layouts.
- Pass Server Components into Client Components as `children` instead of importing them there.
- Props crossing the boundary must be serializable. Plain data, `Date`, `Map`, `Set`, promises, JSX and Server Functions are allowed. Other functions and class instances are not.
- Pass only the fields the client needs. Every prop is visible in the browser.
- Add `import 'server-only'` to modules with secrets or database access.

## Request data is async

```tsx
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab = 'overview' } = await searchParams;
  // …
}
```

`cookies()`, `headers()` and `draftMode()` must be awaited too. Next.js 16 removed synchronous access.

## Fetch data

- Fetch in the Server Component that needs the data. Don't call your own route handler from the server; call the function behind it.
- Start independent requests together with `Promise.all`. Sequential `await` creates a waterfall.
- Wrap slow parts in `<Suspense>` so that the rest of the page isn't blocked.
- Use route handlers for webhooks, public APIs and clients outside the app.

## Cache on purpose

With `cacheComponents: true`, caching is opt-in through `'use cache'`:

```tsx
import { cacheLife, cacheTag } from 'next/cache';

async function getProduct(id: string) {
  'use cache';
  cacheLife('hours');
  cacheTag(`product-${id}`);
  return db.product.find(id);
}
```

- Never read cookies or headers inside a plain `'use cache'` function. Pass values as arguments; they become part of the cache key.
- Without `cacheComponents`, state the caching you want explicitly. Don't rely on defaults, which changed between versions.

After a change:

| Need | Call |
| :- | :- |
| The user must see their own change now, in a Server Action | `updateTag(tag)` |
| Refresh soon, serving old data meanwhile | `revalidateTag(tag, 'max')` |
| Refresh a path | `revalidatePath(path)` |

`revalidateTag` with one argument is deprecated.

## Server Actions

A Server Action is a public endpoint. Anyone can send it a POST request with any arguments.

```ts
'use server';

export async function renameProject(input: unknown) {
  const user = await requireUser();
  const { id, name } = renameSchema.parse(input);
  await assertCanEdit(user, id);
  await db.project.rename(id, name);
  updateTag(`project-${id}`);
}
```

Every action authenticates, validates its input and checks permission for that specific record. A check in the page or in `proxy.ts` isn't enough. Put these checks in one data access layer.

## Route files

| File | Rule |
| :- | :- |
| `error.tsx` | Must be a Client Component |
| `loading.tsx` | Suspense fallback for the segment |
| `not-found.tsx` | Shown after `notFound()` |
| `proxy.ts` | Replaces `middleware.ts`. Runs on Node.js. Use it for redirects and rewrites, not as the only access check |

- `redirect()` and `notFound()` work by throwing. Call them outside `try`, or they are caught as errors.
- A Client Component with `useSearchParams` in a static route needs a `<Suspense>` boundary. The production build fails without it; development doesn't.

## Hydration errors

The server and the first browser render must match. Usual causes: the current date or random values, `window` or `localStorage` during render, locale formatting, and invalid HTML nesting. Read browser-only values in an effect.

## Assets, metadata and checks

- Use `next/image` with correct dimensions and `sizes`, `next/font` for fonts, and `next/link` for internal links.
- Export `metadata` or `generateMetadata` from pages and layouts, not from Client Components.
- Only `NEXT_PUBLIC_` variables reach the browser. Never give a secret that prefix.
- Next.js 16 removed `next lint`, and `next build` doesn't lint. Run the linter separately.
- Run a production build before finishing. It catches errors that development hides.

Sources: [Next.js documentation](https://nextjs.org/docs/app), [version 16 upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16)
