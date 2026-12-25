---
name: architecture-boundaries
description: Checklist for module, contract and dependency boundaries in any codebase. Use when planning a change that crosses modules or packages, or when reviewing a diff for boundary violations. Covers layering, public interfaces, shared contracts, side effects, data access and migrations. Not for style, naming or security review.
---

# Architecture boundaries

A boundary is a line the project has decided code must not cross freely: a package, a layer, a public interface, a database schema. This checklist finds places where a change crosses one.

The project's own rules always win. The checklist says what to look for; the project says what is allowed.

## 1. Learn the project's rules

Read only what covers the changed files, in this order:

1. `CLAUDE.md` or `AGENTS.md` at the root and in the changed packages
2. Architecture documents and decision records, such as `docs/architecture*` or `docs/adr/`
3. Enforced rules: import restrictions in the linter, `tsconfig` paths and references, package `exports`, workspace configuration, `CODEOWNERS`
4. The established pattern: how two or three neighbouring modules do the same thing

A rule from sources 1–3 is **stated**. A pattern from source 4 is **inferred**: it needs at least two consistent examples, and a finding based on it can't be a `blocker`.

## 2. Check the boundaries

Skip a boundary if the change doesn't touch it.

| ID | Boundary | A violation looks like |
| :- | :- | :- |
| B1 | Package | Code reaches into another package by relative path or deep import instead of its public entry point |
| B2 | Module | A module uses another module's internals, such as its repository or private helpers |
| B3 | Layer | Dependencies point the wrong way: domain code imports the web framework, or a route handler queries the database when the project has a service layer |
| B4 | Contract | A type, schema, event or API shape shared by several consumers changes incompatibly, or only some of its copies are updated |
| B5 | Side effects | Code that should be pure does I/O, or an external service is called directly instead of through the project's client or adapter |
| B6 | Data access | A query skips the scoping the project requires, such as a tenant or owner filter. Report that it is missing, not how it could be exploited |
| B7 | Schema history | An already applied migration is edited, or the schema changes without a migration |
| B8 | Cycle | The change creates a circular dependency between modules or packages |
| B9 | Protected files | Generated, vendored or explicitly protected files are edited by hand |
| B10 | Build graph | A new dependency between packages isn't declared where the build, CI filters or workspace need it |

## 3. Report

Every finding needs the boundary ID, the rule with its source, and `path:line` with a short quote.

| Severity | Meaning |
| :- | :- |
| `blocker` | Breaks something other code, data or CI relies on now |
| `major` | Violates a rule and should be fixed before merging |
| `minor` | A deviation with no immediate risk |

Give a confidence of `high`, `medium` or `low`. `blocker` and `major` need at least `medium`.

An empty list is a valid result. Don't report style, naming or refactoring ideas.

## When planning

Use the same table before writing code. For each boundary the change crosses, name the existing public interface to use, or plan the step that adds one. Put contract and migration steps first, because other steps depend on them.
