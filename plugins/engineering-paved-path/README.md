# Engineering Paved Path

Recommended engineering practices, packaged as skills. Claude loads a skill when it matches the task, so you don't have to paste your conventions into every prompt.

## Install

```text
/plugin marketplace add dzaporozhchenko/dev-digest-ai-marketplace
/plugin install engineering-paved-path@dev-digest-ai
```

## Skills

| Skill | Use it for |
| :- | :- |
| `react-best-practices` | Components, state, effects and performance in React 19 |
| `next-best-practices` | App Router, caching, Server Actions and route files in Next.js 16 |
| `react-testing-library` | Component tests from the user's point of view |
| `unit-testing` | Fast, deterministic unit tests, including code that calls an LLM |
| `fastify-best-practices` | Routes, plugins, validation, authentication and deployment with Fastify |
| `drizzle-orm-patterns` | Schemas, relations, queries, transactions and migrations with Drizzle ORM |
| `postgresql-table-design` | Data types, constraints, indexes and partitioning in PostgreSQL |
| `zod` | Schema design, parsing, errors and composition with Zod |
| `typescript-expert` | Compiler errors, strictness, slow type checks and monorepos |
| `security` | Access control, injection, secrets, uploads, outbound requests and LLM features |
| `architecture-boundaries` | Package, module, layer, contract and migration boundaries |
| `mermaid-diagram` | Diagrams that are readable and render on GitHub |

## How to use it

Describe the task as usual:

```text
Review src/components/Cart.tsx. Why does it render twice?
```

Or call a skill by its full name:

```text
/engineering-paved-path:postgresql-table-design Design tables for orders and refunds
```

**Your project's rules win.** When `CLAUDE.md` says something else, Claude should follow `CLAUDE.md`. If you see a skill override it, write the project rule down explicitly.

`architecture-boundaries` contains no rules of its own about your folders. It reads them from your `CLAUDE.md`, architecture documents and linter configuration. The better those are, the better its results.

## Use from other plugins

`architecture-review` and `sdd-engineering` depend on this plugin and refer to its skills by full name, such as `engineering-paved-path:zod`. Renaming or removing a skill is therefore a breaking change.

## Permissions and data access

This plugin contains only instructions. It has no hooks, scripts, agents or MCP servers, grants no tool permissions and sends nothing anywhere. Some skills suggest commands, such as `tsc --noEmit`; Claude asks for permission as usual.

## Limits

- Skills describe recent versions: React 19 and Next.js 16. For older projects, tell Claude your version.
- `security` helps to find common mistakes. It doesn't replace a security audit.

## Third-party skills

These skills come from other authors under the MIT license. Each directory includes the original license. The copies are pinned to a commit and don't update by themselves.

| Skill | Source | Changes |
| :- | :- | :- |
| `zod` | [pproenca/dot-skills](https://github.com/pproenca/dot-skills/tree/cf93c57cac89d6fc3e4194686000411567f5caf3/skills/.curated/zod) | Left out the duplicate compiled guide and the authoring template |
| `fastify-best-practices` | [mcollina/skills](https://github.com/mcollina/skills/tree/80b0da77af6efaed18e8741d9905cac5b95ead08/skills/fastify) | Left out the registry manifest |
| `drizzle-orm-patterns` | [giuseppe-trisciuoglio/developer-kit](https://github.com/giuseppe-trisciuoglio/developer-kit/tree/fe73fb33a09ee6562eeec7415a3f9a3bcf795177/plugins/developer-kit-typescript/skills/drizzle-orm-patterns) | Removed automatic permission for tools |
| `postgresql-table-design` | [wshobson/agents](https://github.com/wshobson/agents/tree/a9ef5575c0232ded3cc5fcdce09bc4cef249d1b5/plugins/database-design/skills/postgresql-table-design) | None |
| `typescript-expert` | [sickn33/antigravity-awesome-skills](https://github.com/sickn33/antigravity-awesome-skills/tree/45678770bf069ea32d8d3bbed34496e2ce6f1c74/skills/typescript-expert) | Removed the diagnostic script and references to agents that aren't included. Originally by [vudovn](https://github.com/vudovn/ag-kit) |

Versions are listed in [CHANGELOG.md](CHANGELOG.md).
