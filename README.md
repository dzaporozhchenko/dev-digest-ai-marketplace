# DevDigest AI Marketplace

A [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugin-marketplaces) with plugins for engineering conventions, research, architecture review and spec-driven development.

> **Status:** scaffold. The plugins are listed and installable, but have no components yet.

## Install

In a Claude Code session:

```text
/plugin marketplace add dzaporozhchenko/dev-digest-ai-marketplace
/plugin install <plugin>@dev-digest-ai
```

## Plugins

| Plugin | Purpose |
| :- | :- |
| [`engineering-paved-path`](plugins/engineering-paved-path) | Recommended engineering conventions and practices, packaged as skills |
| [`research-tools`](plugins/research-tools) | Researching codebases, documentation and technical questions |
| [`architecture-review`](plugins/architecture-review) | Reviewing changes against architectural boundaries and conventions |
| [`sdd-engineering`](plugins/sdd-engineering) | Spec-driven development: specification, planning, implementation, verification |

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
- [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md): how to design plugins, skills, agents and hooks
- [docs/SECURITY.md](docs/SECURITY.md): security rules and incident response
- [docs/RELEASES.md](docs/RELEASES.md): versioning, tags, channels and rollback
- [docs/COST-BASELINE.md](docs/COST-BASELINE.md): context cost of each plugin
- [docs/SITE-SPEC.md](docs/SITE-SPEC.md): the catalog site
