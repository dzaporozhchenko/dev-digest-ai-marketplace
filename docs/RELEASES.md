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

1. Bump `version` in the pull request that changes the plugin. Merging to `main` publishes it.
2. After the merge, tag the release from an up-to-date `main`:

   ```bash
   claude plugin tag plugins/<plugin-name> --dry-run
   claude plugin tag plugins/<plugin-name> --push
   ```

This creates the tag `<plugin-name>--v<version>`, which dependency version ranges resolve against. Never move or reuse a tag.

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

The `stable` branch doesn't exist yet. Create it from `main` when the first plugin reaches `1.0.0`, and promote tested versions with a pull request from `main` to `stable`.

Both channels use the marketplace name `dev-digest-ai`, so a user can have only one of them at a time.

## Rollback

Roll forward to a new version with the old content:

1. Revert the bad change.
2. Set `version` **higher** than the bad release. If `1.3.0` is broken, release the `1.2.0` content as `1.3.1`.
3. Merge, then tag as usual.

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
