# Releases

Each plugin has its own version and is released independently.

## SemVer

`version` in `plugin.json` is the only source of the version. Claude Code compares it with the installed one, so **users don't receive changes until it is bumped**.

| Bump | When | Examples |
| :- | :- | :- |
| Major | Users must change something | Removed or renamed skill or agent, new required configuration, new permissions or network access |
| Minor | New backward-compatible behavior | New skill, agent or optional setting |
| Patch | Fix without changing the contract | Corrected instructions, script fix, documentation |

Versions below `1.0.0` are unstable: a minor bump may contain breaking changes. Release `1.0.0` when the plugin's component names and behavior are settled.

## Release a version

1. Bump `version` in the pull request that changes the plugin, and add the version to its `CHANGELOG.md`. Merging to `main` publishes it.
2. After the merge, tag the release from an up-to-date `main`:

   ```bash
   node scripts/release.mjs          # list versions that have no tag yet
   node scripts/release.mjs --push   # tag and push all of them
   ```

The script runs `claude plugin tag` for each unreleased version. It refuses to push from another branch or when local `main` differs from `origin/main`, and fails if a plugin changed after its version was tagged. CI runs it without `--push` on every pull request.

Each release gets the tag `<plugin-name>--v<version>`, which dependency version ranges resolve against. Never move or reuse a tag.

## How users update

Auto-update is off by default for third-party marketplaces, and `marketplace.json` can't turn it on. Users turn it on in `/plugin` → **Marketplaces**, or run:

```bash
claude plugin marketplace update dev-digest-ai
claude plugin update <plugin>@dev-digest-ai
```

## Release channels

| Channel | Git ref | Add command |
| :- | :- | :- |
| Latest | `main` | `/plugin marketplace add dzaporozhchenko/dev-digest-ai-marketplace` |
| Stable | `stable` | `/plugin marketplace add dzaporozhchenko/dev-digest-ai-marketplace#stable` |

`stable` stays on the last proven release. Promote a tested version with a pull request from `main` to `stable`.

To switch a project from latest to stable, for example when a new version causes problems, run:

```bash
claude plugin marketplace add dzaporozhchenko/dev-digest-ai-marketplace#stable --scope project
claude plugin update sdd-engineering@dev-digest-ai --scope project
claude plugin list --json
```

Then restart Claude Code. To switch to latest, use the same commands without `#stable`. Repeat the update for every plugin that has a different version in the other channel.

Don't run `claude plugin marketplace remove` to switch: it uninstalls the marketplace's plugins from all your projects.

Both channels use the marketplace name `dev-digest-ai`, so a user can have only one of them at a time.

## Rollback

Roll forward to a new version with the old content:

1. On a new branch, restore the last good version. If `1.3.0` is broken, this stages the `1.2.0` content as `1.3.1`:

   ```bash
   git fetch --tags
   node scripts/rollback.mjs <plugin-name> 1.2.0
   ```

2. Review the staged diff. The whole plugin directory is restored, so any later fix worth keeping must be reapplied.
3. Merge, then [release](#release-a-version) as usual.

A new version is needed because dependency ranges pick the highest matching tag, and because released versions must not change content. For a security problem, follow [Dangerous release](SECURITY.md#dangerous-release).

## Rename or remove a plugin

Changing a plugin's `name` breaks existing installs. Prefer changing `displayName`. If a rename or removal is unavoidable, record it in `marketplace.json`:

```json
"renames": {
  "old-name": "new-name",
  "removed-plugin": null
}
```

Treat `renames` as append-only: keep old entries, and add a new one for each later rename.
