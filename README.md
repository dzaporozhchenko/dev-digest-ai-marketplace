# DevDigest AI Marketplace

A [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugin-marketplaces) with plugins for engineering conventions, research, architecture review and spec-driven development.

Browse and search everything in the [catalog](https://dzaporozhchenko.github.io/dev-digest-ai-marketplace/).

## Install

In a Claude Code session:

```text
/plugin marketplace add dzaporozhchenko/dev-digest-ai-marketplace
/plugin install sdd-engineering@dev-digest-ai
```

`sdd-engineering` installs the other three plugins too. Each of them also works on its own.

## Plugins

| Plugin | Contains | Depends on |
| :- | :- | :- |
| [`engineering-paved-path`](plugins/engineering-paved-path) | 12 skills with recommended practices for React, Next.js, Fastify, databases, testing, security and architecture | none |
| [`research-tools`](plugins/research-tools) | Agent `researcher`: answers questions with evidence | none |
| [`architecture-review`](plugins/architecture-review) | Agent `architecture-reviewer`: checks a change for boundary violations | `engineering-paved-path` |
| [`sdd-engineering`](plugins/sdd-engineering) | Four agents and two skills for the whole path from request to verified code | all three |

How the plugins fit together is described in [docs/PLUGINS-SPEC.md](docs/PLUGINS-SPEC.md).

## Update

Auto-update is off by default for third-party marketplaces. Turn it on in `/plugin` → **Marketplaces** → `dev-digest-ai`, or update manually:

```bash
claude plugin marketplace update dev-digest-ai
claude plugin update <plugin>@dev-digest-ai
```

Release channels and rollback are described in [docs/RELEASES.md](docs/RELEASES.md).

## Security

Plugins can run code on your machine with your permissions. Read a plugin's README, hooks and MCP configuration before installing it. To report a vulnerability, see [docs/SECURITY.md](docs/SECURITY.md).

## Documentation

- [CONTRIBUTING.md](CONTRIBUTING.md): plugin structure, manifest fields, checks and PR checklist
- [docs/PLUGINS-SPEC.md](docs/PLUGINS-SPEC.md): what each plugin contains and how they depend on each other
- [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md): how to design plugins, skills, agents and hooks
- [docs/SECURITY.md](docs/SECURITY.md): security rules and incident response
- [docs/RELEASES.md](docs/RELEASES.md): versioning, tags, channels and rollback
- [docs/COST-BASELINE.md](docs/COST-BASELINE.md): context cost of each plugin
- [docs/SITE-SPEC.md](docs/SITE-SPEC.md): the catalog site

## License

[MIT](LICENSE). Five skills in `engineering-paved-path` come from other authors and keep their own MIT license; see [its README](plugins/engineering-paved-path#third-party-skills).
