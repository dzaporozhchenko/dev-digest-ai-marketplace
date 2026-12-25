# Site specification

A static, searchable catalog of everything in the marketplace, published to GitHub Pages.

> **Status:** v1 implemented.

## Goal

A visitor types what they need, such as "I need a skill for reviewing database schemas", and gets matching plugins, skills, agents, hooks and MCP servers as cards. From a card they can read the full content, see what it can do on their machine, and copy the install command.

GitHub Pages serves static files only. There is no backend, so all searching happens in the browser over a file built at deploy time.

## Scope of v1

- Keyword search with ranked result cards
- Filters by artifact type and category
- Shareable URLs for searches and artifacts
- A detail view with the full text of an artifact
- A trust panel: hooks, MCP servers and tools
- Copy buttons for install commands
- A prefilled GitHub issue when nothing is found

The interface, the content and the search are in English only. Search covers plugin artifacts, not the repository's `docs/`, which are for plugin authors.

## Artifacts

| Type | Source | Name | Searchable text |
| :- | :- | :- | :- |
| `plugin` | `plugin.json`, `README.md` | `displayName`, or `name` | README |
| `skill` | `skills/<skill>/SKILL.md` | Directory name | `SKILL.md` body and other `.md` files in the skill directory, except `evals/` |
| `agent` | `agents/<agent>.md` | Frontmatter `name` | Body |
| `hook` | `hooks/hooks.json` | Event name, one artifact per event | Matchers and commands |
| `mcp` | `.mcp.json` | Server name | Command or URL |

Hooks and MCP servers have no description of their own, so their cards say which plugin they belong to and what they run.

## Index

`scripts/build-index.mjs` checks the catalog, collects the artifacts and writes `site/index.json`. The file is generated and not committed.

```json
{
  "name": "dev-digest-ai",
  "description": "…",
  "plugins": [
    {
      "name": "research-tools",
      "displayName": "Research Tools",
      "version": "0.1.0",
      "category": "research",
      "owner": "Ada Lovelace",
      "dependencies": []
    }
  ],
  "artifacts": [
    {
      "id": "agent:research-tools/researcher",
      "type": "agent",
      "plugin": "research-tools",
      "name": "researcher",
      "description": "…",
      "path": "plugins/research-tools/agents/researcher.md",
      "text": "…",
      "references": [],
      "access": { "tools": ["Read", "Grep", "Glob"] }
    }
  ]
}
```

- `id` is `plugin:<plugin>` for plugins and `<type>:<plugin>/<name>` for everything else. It is used in URLs.
- `references` holds the `path` and `text` of a skill's other `.md` files.
- `access` holds the [trust panel](#trust-panel) data.

### Build rules

The build fails, and so does CI, when:

- an existing catalog check fails
- a skill or agent has no `description`
- frontmatter uses syntax the parser doesn't support
- two artifacts have the same `id`
- a plugin has components the index doesn't cover: a `commands/` directory, components declared in `plugin.json` or `marketplace.json`, or `hooks` in skill frontmatter. Otherwise the trust panel would be silently incomplete.

**Frontmatter.** Node.js has no YAML parser. `scripts/frontmatter.mjs` reads only top-level keys, with plain or quoted strings, `>` and `|` blocks, and lists. It ignores the contents of unknown keys. This avoids adding a dependency to the script that publishes the site.

**MCP secrets.** Index only an MCP server's name, command, arguments and URL. Never copy `env` or `headers`.

**English check.** `validate.yml` fails when any tracked text file contains Cyrillic characters.

## Search

`site/search.js` splits the index into words once, then ranks artifacts for each query. It doesn't use the DOM, so it can be tested without a browser.

### Query

1. Convert to lowercase and split into words on anything other than `a-z` and `0-9`.
2. Drop filler words: common English words (`i`, `need`, `a`, `for`, `to`, `that`, …) and the type words `plugin`, `skill`, `agent`, `hook`, `mcp` and their plurals.
3. If no words remain, show the default list.

### Matching

- A query word matches any word that starts with it: `valid` finds `validation`.
- Before matching, remove a final `ing`, `ed` or `es` if at least four letters remain, or a final `s` if at least three remain: `testing` finds `tests`, and `keys` finds `key`.
- Words of one or two characters must match exactly.

### Ranking

Each query word counts once per field:

| Field | Weight |
| :- | -: |
| Name | 8 |
| Description | 4 |
| Plugin name and category | 2 |
| Text and references | 1 |

Show artifacts that match every query word, ordered by score and then by name. If there are none, show those matching the most words under the message "Nothing matches every word. Closest results:".

Known limit: this matches words, not meaning. `db` doesn't find `database`. Authors should put the words users search for in the description.

### Non-English queries

If the query contains letters outside `a-z`, show "Search works in English only" next to the field.

## Interface

### List

- The home page has a large search field, the number of artifacts of each type, all cards and the installation steps. Typing switches to the results, with the field in the page header.
- `/` focuses the search field. Results update while typing.
- Type and category filters, combined with the query. Show the number of results.
- With no query, list all artifacts, plugins first.

Each card shows the type, name, plugin, description, a text excerpt around the first match with the matched words highlighted, and the install command with a copy button. The excerpt appears only when the match is in the text.

Skills, agents, hooks and MCP servers are installed with their plugin, so their cards show the plugin's command:

```text
/plugin install <plugin>@dev-digest-ai
```

The command that adds the marketplace is shown once, under **Get started** on the home page, with its own copy button.

### Detail view

- Name, type, description, plugin, version, category, owner and dependencies
- The trust panel
- The full text, shown as unrendered Markdown, with a link to the rendered file on GitHub
- For a plugin: links to its other artifacts
- For a skill: links to its reference files on GitHub

### Trust panel

| Artifact | Shows |
| :- | :- |
| `plugin` | Everything below for all its artifacts, or "No hooks or MCP servers" |
| `hook` | Event, matcher and command, with the note "Runs automatically with your permissions" |
| `mcp` | Command and arguments, or URL |
| `agent` | `tools` and `disallowedTools`. Without `tools`: "Inherits all tools" |
| `skill` | `allowed-tools`, labelled "Runs without asking". Omitted when not set |

The panel reports what the files declare. It must not call a plugin "safe" or "verified".

### Nothing found

When no artifact matches any query word, offer a link that opens a new GitHub issue with the query in the title. Nothing is sent until the user submits the issue on GitHub. Next to the link, say that issues are public.

### URLs

State is kept in the query string, because GitHub Pages returns 404 for unknown paths:

| Parameter | Example |
| :- | :- |
| `q` | `?q=database+schema` |
| `type`, `category` | `?q=review&type=agent` |
| `artifact` | `?artifact=skill:research-tools/web-research` |

Typing replaces the current history entry. Opening an artifact adds one, so Back returns to the results. Ignore unknown filter values; for an unknown `artifact`, show "Not found" with a link to the list.

## Requirements

- **Simplicity:** no framework, bundler, runtime dependency or third-party script.
- **Privacy:** no tracking. Queries never leave the browser unless the user opens the issue link.
- **Safety:** insert catalog values and URL parameters as text, never as HTML. Set a Content Security Policy that allows only the site's own files.
- **Accessibility:** everything works with a keyboard, the number of results is announced to screen readers, and opening an artifact moves focus to its heading.
- **Display:** works at 320 px width and in light and dark themes. Follows the system theme until the visitor picks one.
- **Errors:** show a message when the index can't be loaded. If copying fails, select the command so that the user can copy it.
- **Size:** the build prints the gzipped index size. Move `text` to separate files if it exceeds 1 MB.

## Files

| File | Purpose |
| :- | :- |
| `scripts/build-index.mjs` | Collects artifacts, applies the build rules |
| `scripts/frontmatter.mjs` | Reads skill and agent frontmatter |
| `scripts/build-index.test.mjs` | Build tests with a temporary fixture marketplace |
| `scripts/search.test.mjs` | Search tests |
| `site/index.html`, `site/style.css` | Page shell, Content Security Policy, styles |
| `site/app.js` | URL state and views |
| `site/search.js` | Search, ranking and excerpts |
| `site/theme.js` | Applies the saved theme before the page is drawn |
| `.github/workflows/validate.yml` | English check, tests |

## Acceptance criteria

Checked against a fixture marketplace, because the real plugins have no components yet:

1. "I need a skill for reviewing database schemas" returns the same results as "reviewing database schemas".
2. An artifact with the query word in its name ranks above one with it only in the text.
3. A word that occurs only in a skill's reference file finds that skill.
4. A query whose words never occur together shows the closest results with the message.
5. A query with no matches shows the issue link with the query in it.
6. A Cyrillic query shows the English-only message.
7. Reloading a URL with `q`, `type` and `artifact` restores the same view, and Back returns to the results.
8. A plugin with a hook and an MCP server shows both in the trust panel, and `env` values are absent from `index.json`.
9. An agent without `tools` shows "Inherits all tools".
10. `<img src=x onerror=alert(1)>` in a description or in `q` appears as text.
11. Each build rule fails the build with a message naming the file.
12. Search, filters, cards, detail view and copy buttons can be used with only a keyboard.

## Deployment and rollback

`.github/workflows/pages.yml` builds and deploys on pushes to `main` that change the catalog, plugins or site. It can also be started by hand from the Actions tab.

To roll the site back, revert the bad commit on `main`; the site deploys again. No script is needed. Plugin rollback is separate: see [RELEASES.md](RELEASES.md#rollback).

## Run locally

```bash
node scripts/build-index.mjs
python3 -m http.server --directory site 8000
```

## Later

- **v2:** token cost per plugin, version history from release tags, one command for a chosen set of plugins.
- **Not planned:** ratings, install counts and AI search. They need a backend or an API key, which a static site would expose.
