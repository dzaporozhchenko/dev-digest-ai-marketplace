# Contributing

Design advice is in [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md). This file covers the rules a pull request must meet.

## Plugin structure

```text
plugins/<plugin-name>/
├── .claude-plugin/
│   └── plugin.json          # required; nothing else goes in this directory
├── README.md                # required
├── CHANGELOG.md             # required; one entry per version
├── skills/<skill>/SKILL.md
├── agents/<agent>.md
├── hooks/hooks.json
├── scripts/                 # files called by hooks, skills or MCP servers
├── evals/<case>/            # test cases for `claude plugin eval`
└── .mcp.json
```

Create only the directories the plugin uses. Claude Code finds components in these default locations, so don't list them in `plugin.json`.

- Every `.md` file in `agents/` is loaded as an agent. Keep READMEs out of it.
- A `CLAUDE.md` in the plugin root is not loaded. Put instructions in a skill.
- Use `scripts/`, not a top-level `bin/`: claude.ai and Cowork don't install plugins that have one.
- Don't use `commands/` or declare components in `plugin.json`: the [catalog site](docs/SITE-SPEC.md#build-rules) can't show them, so the build fails.
- Write everything in English. CI rejects Cyrillic text.
- Don't use Git LFS. Users would receive pointer files.

## Manifest fields

`plugins/<plugin-name>/.claude-plugin/plugin.json`:

| Field | Required here | Rule |
| :- | :- | :- |
| `name` | yes | Kebab-case, same as the directory and the marketplace entry. Permanent after release |
| `version` | yes | SemVer. Set it only here, never in `marketplace.json` |
| `description` | yes | One sentence saying what the plugin does |
| `author` | yes | Object with `name` |
| `homepage`, `repository` | yes | Full URLs |
| `displayName` | no | Label shown in the UI. Change this instead of `name` |
| `dependencies` | no | See [Dependency rules](#dependency-rules) |

Names must not start with `claude-`, `anthropic-`, `anthropics-` or `cc-plugin-`.

Each plugin also needs an entry in `.claude-plugin/marketplace.json`:

```json
{
  "name": "my-plugin",
  "source": "./plugins/my-plugin",
  "category": "engineering",
  "owner": { "name": "Ada Lovelace", "url": "https://github.com/ada" }
}
```

`owner` is the person responsible for the plugin: they review its changes and answer its issues. `owner.name` is required here and appears on the catalog site. Claude Code doesn't know this field in a plugin entry and ignores it, so its strict validation runs on a copy without it.

`source` is relative to the repository root. To rename or remove a released plugin, add its old name to the `renames` map; see [docs/RELEASES.md](docs/RELEASES.md#rename-or-remove-a-plugin).

## Dependency rules

- Declare a dependency when the plugin calls another plugin's skill, agent or MCP tool. Don't rely on users having it installed.
- Use a version range:

  ```json
  "dependencies": [{ "name": "research-tools", "version": "^1.2.0" }]
  ```

- Ranges resolve against `<plugin>--v<version>` git tags, so release and tag the dependency first.
- No circular dependencies.
- Dependencies on other marketplaces need a security review and an entry in `allowCrossMarketplaceDependenciesOn`.
- Plugins can't read each other's files by path. To share files, use a dependency or a symlink within this repository.
- Before copying third-party content, check that its license allows it, and record the source and license in the plugin README.

## Checks

Requires Node.js, Python 3, `jq` and Claude Code. Run from the repository root:

```bash
node scripts/build-index.mjs
node scripts/release.mjs
node --test scripts/*.test.mjs
scripts/validate.sh
```

Then try the plugin in a session, and run `/reload-plugins` after each edit:

```bash
claude --plugin-dir ./plugins/<plugin-name>
```

If the plugin has dependencies, add a `--plugin-dir` for each of them. Otherwise Claude Code disables the plugin.

CI runs the same checks on every pull request, installs every plugin, and scans for secrets, absolute user paths and references to one project in skills, agents and evals.

To check behavior, run a plugin's evals. They call a model, so they cost money or quota and don't run in CI:

```bash
scripts/eval.sh <plugin-name> --case <case> --runs 1
```

## Pull request checklist

- [ ] The change covers one plugin, or the reason for touching several is explained
- [ ] `version` is bumped according to [docs/RELEASES.md](docs/RELEASES.md#semver), and `CHANGELOG.md` describes it
- [ ] `name` matches in the directory, `plugin.json` and `marketplace.json`
- [ ] The plugin README lists its components, permissions and data access
- [ ] No secrets, personal data or absolute paths
- [ ] New or changed hooks, scripts, MCP servers and skills are described in the PR for security review
- [ ] Dependencies are declared with version ranges
- [ ] Third-party content has its source and license recorded
- [ ] All checks pass, and the plugin was tried in a real session
- [ ] [docs/COST-BASELINE.md](docs/COST-BASELINE.md) is updated if components or descriptions changed
