# Site specification

A static catalog of the marketplace's plugins, published to GitHub Pages.

## Goal

Let a visitor see which plugins exist, what each contains, and how to install it, without reading the repository.

## Data

`scripts/build-index.mjs` reads `marketplace.json` and each `plugin.json`, and writes `site/index.json`. The file is generated and not committed. The script fails if the catalog and the plugin directories disagree, so it is also a CI check.

```json
{
  "name": "dev-digest-ai",
  "description": "…",
  "plugins": [
    {
      "name": "research-tools",
      "displayName": "Research Tools",
      "version": "0.1.0",
      "description": "…",
      "category": "research",
      "homepage": "https://…",
      "dependencies": [],
      "skills": [],
      "agents": [],
      "hasHooks": false,
      "hasMcp": false
    }
  ]
}
```

## Page

One page, `site/index.html`:

- The marketplace description and the command that adds it
- For each plugin: name, version, category, description, components, dependencies and install command

## Requirements

- No build step, framework, third-party script or tracking
- Catalog values are inserted as text, never as HTML
- Works on mobile, with a keyboard, and in light and dark themes
- Shows a message when the catalog can't be loaded

## Deployment

`.github/workflows/pages.yml` builds and deploys on pushes to `main` that change the catalog, plugins or site. In the repository settings, set **Pages → Source** to **GitHub Actions** once.

## Run locally

```bash
node scripts/build-index.mjs
python3 -m http.server --directory site 8000
```

## Not in scope yet

Search, per-plugin pages and rendered READMEs. Add them when the catalog is large enough to need them.
