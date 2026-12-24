# Security

Plugins run on users' machines with their permissions. Hooks and MCP servers run outside the Claude Code sandbox, and skills and agents are instructions Claude follows. Review all of them as executable code.

## Reporting a vulnerability

Use **Security → Report a vulnerability** in this repository. Don't open a public issue. Include the plugin, its version and steps to reproduce.

## Rules

**No secrets.** Never commit tokens, keys, passwords, `.env` files, personal data or internal URLs. If a plugin needs a credential, declare it in `userConfig` with `"sensitive": true`.

**No absolute paths.** Don't use paths such as `/Users/<name>` or `/home/<name>`. They break on other machines and expose user names. Use `${CLAUDE_PLUGIN_ROOT}` and `${CLAUDE_PLUGIN_DATA}`.

**No hidden behavior.**

- The plugin README states what is read, written, executed and sent over the network.
- Don't download and run code at runtime, obfuscate scripts, or collect telemetry.
- Skills and agents must not ask Claude to bypass permissions, hide actions from the user or ignore their instructions.

**Pin what comes from outside.** Pin GitHub Actions and external plugin sources to a full commit SHA, and MCP server packages to an exact version.

CI scans for secrets and absolute user paths. It can't judge intent, so hooks, scripts, MCP configuration, `SKILL.md` and agent files always need human review.

## Repository settings

These are configured in GitHub, not in files:

- A ruleset on `main`: require a pull request, review from Code Owners, the `plugins` and `security` checks, and an up-to-date branch. Block force pushes and deletion.
- If the `stable` channel is used, the same ruleset on `stable`.
- A tag ruleset for `*--v*`: block updates and deletion.
- Private vulnerability reporting, secret scanning and push protection turned on.

Code Owner review needs a second maintainer, because authors can't approve their own pull requests.

## Dangerous release

A release is dangerous if it leaks a secret, runs unintended code, destroys data or contains a malicious change.

1. **Contain.** Merge a fix with a **higher** version; reverting without a version bump doesn't reach users. If there is no safe version, remove the plugin from `plugins`, map its name to `null` in `renames`, and set `"forceRemoveDeletedPlugins": true` so that it is uninstalled when users' copies of the marketplace update. Apply the same change to `stable`.
2. **Revoke.** If a secret leaked, revoke it immediately. Deleting it from git history is not enough.
3. **Block the version.** Have an admin delete the bad `<plugin>--v<version>` tag so dependency ranges can't resolve to it.
4. **Notify.** Publish a GitHub Security Advisory with the affected versions, the impact and what users must do. Auto-update is off by default, so tell users to run:

   ```bash
   claude plugin marketplace update dev-digest-ai
   claude plugin update <plugin>@dev-digest-ai
   ```

   If the plugin was removed, tell them to run `claude plugin uninstall <plugin>@dev-digest-ai`.
5. **Investigate.** Find out how the change got through review, check other plugins for the same problem, and add a check or rule that would have caught it.
