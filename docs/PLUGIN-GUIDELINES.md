# Plugin guidelines

Design advice for plugins in this marketplace. Mandatory rules are in [CONTRIBUTING.md](../CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## Scope

| Plugin | Belongs here | Doesn't belong here |
| :- | :- | :- |
| `engineering-paved-path` | Recommended practices for the stack | Workflow orchestration |
| `research-tools` | Finding and summarizing information | Changing code |
| `architecture-review` | Reviewing changes and reporting findings | Fixing the findings |
| `sdd-engineering` | Specification, planning, implementation, verification | General language or framework advice |

Give a plugin one purpose a user can describe in a sentence. Create a new plugin when users would want one part without the other.

## Skills

- Write the `description` so Claude can tell when to use the skill: say what it does and when it applies. Descriptions are in context in every session, so keep them short.
- Keep `SKILL.md` focused. Move long reference material into separate files that the skill links to.
- Reference files in the skill's own directory by relative path.
- Refer to other plugin skills by their full name, such as `sdd-engineering:run-plan`.

## Agents

- Give each agent one role and only the `tools` it needs. A reviewer should not have `Edit` or `Write`.
- Plugin agents ignore `permissionMode`, `hooks`, `mcpServers` and `initialPrompt`. Put hooks and MCP servers at plugin level.

## Hooks

- Add a hook only when something must happen every time. Otherwise use a skill.
- Hooks run outside the sandbox with the user's permissions. Keep them fast, readable and free of side effects the README doesn't mention.
- Wrap paths in double quotes: `"\"${CLAUDE_PLUGIN_ROOT}/scripts/check.sh\""`.

## Paths and data

| Need | Use |
| :- | :- |
| A file shipped with the plugin | `${CLAUDE_PLUGIN_ROOT}` |
| Caches and installed dependencies | `${CLAUDE_PLUGIN_DATA}` |
| The user's project | `${CLAUDE_PROJECT_DIR}` in hooks |

`${CLAUDE_PLUGIN_ROOT}` changes on every update, so never write to it.

## Moving content from a project's `.claude/`

- Replace references to `.claude/skills/...` and `.claude/agents/...`. They don't exist in the user's project.
- Update calls to the new names: `/run-plan` becomes `/<plugin>:run-plan`.
- Remove assumptions about one repository, such as its directory names and scripts, or document them as requirements.
