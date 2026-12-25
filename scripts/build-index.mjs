#!/usr/bin/env node
// Checks catalog consistency that `claude plugin validate` does not cover,
// then writes site/index.json for the catalog site. See docs/SITE-SPEC.md.
// Usage: node scripts/build-index.mjs [marketplace-root]
import { existsSync, globSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { parseFrontmatter, parseTools } from './frontmatter.mjs';

const root = resolve(process.argv[2] ?? fileURLToPath(new URL('..', import.meta.url)));
const read = (path) => readFileSync(join(root, path), 'utf8');
const readJson = (path) => JSON.parse(read(path));
const listDirs = (path) =>
  existsSync(join(root, path))
    ? readdirSync(join(root, path), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
    : [];

// Components the site can't show. Allowing them would leave the trust panel incomplete.
const UNSUPPORTED_FILES = [
  'bin', 'commands', 'monitors', 'output-styles', 'themes', '.lsp.json', 'settings.json', 'SKILL.md',
];
const UNSUPPORTED_FIELDS = [
  'agents', 'commands', 'experimental', 'hooks', 'lspServers', 'mcpServers', 'monitors',
  'outputStyles', 'settings', 'skills', 'themes',
];

const errors = [];
const artifacts = [];
const marketplace = readJson('.claude-plugin/marketplace.json');

// Reports a problem with one file and lets the rest of the build continue.
function attempt(path, action) {
  try {
    action();
  } catch (error) {
    errors.push(`${path}: ${error.message}`);
  }
}

function readComponent(path) {
  const { fields, body } = parseFrontmatter(read(path));
  if (!fields.description) throw new Error('description is missing');
  return { fields, body };
}

function collectSkill(plugin, dir, skill) {
  const skillDir = `${dir}/skills/${skill}`;
  const path = `${skillDir}/SKILL.md`;
  attempt(path, () => {
    const { fields, body } = readComponent(path);
    if (fields.hasHooks) throw new Error('hooks in skill frontmatter are not supported');
    const references = globSync('**/*.md', { cwd: join(root, skillDir) })
      .filter((file) => file !== 'SKILL.md' && !file.split('/').includes('evals'))
      .sort()
      .map((file) => ({ path: `${skillDir}/${file}`, text: read(`${skillDir}/${file}`) }));
    artifacts.push({
      id: `skill:${plugin}/${skill}`,
      type: 'skill',
      plugin,
      name: skill,
      description: fields.description,
      path,
      text: body,
      references,
      access: { allowedTools: parseTools(fields['allowed-tools']) },
    });
  });
}

function collectAgent(plugin, path) {
  attempt(path, () => {
    const { fields, body } = readComponent(path);
    if (!fields.name) throw new Error('name is missing');
    artifacts.push({
      id: `agent:${plugin}/${fields.name}`,
      type: 'agent',
      plugin,
      name: fields.name,
      description: fields.description,
      path,
      text: body,
      references: [],
      access: {
        tools: parseTools(fields.tools),
        disallowedTools: parseTools(fields.disallowedTools),
      },
    });
  });
}

function collectHooks(plugin, displayName, path) {
  attempt(path, () => {
    for (const [event, groups] of Object.entries(readJson(path).hooks)) {
      const hooks = groups.flatMap((group) =>
        group.hooks.map((hook) => ({
          matcher: group.matcher ?? null,
          run:
            [hook.command, ...(hook.args ?? [])].filter(Boolean).join(' ') ||
            hook.url || hook.prompt || hook.type,
        })),
      );
      artifacts.push({
        id: `hook:${plugin}/${event}`,
        type: 'hook',
        plugin,
        name: event,
        description: `Runs automatically on ${event}. Part of ${displayName}.`,
        path,
        text: hooks.map(({ matcher, run }) => [matcher, run].filter(Boolean).join(': ')).join('\n'),
        references: [],
        access: { hooks },
      });
    }
  });
}

function collectMcp(plugin, displayName, path) {
  attempt(path, () => {
    const config = readJson(path);
    for (const [name, server] of Object.entries(config.mcpServers ?? config)) {
      // Never copy env or headers: they can hold credentials.
      const run = server.url ?? [server.command, ...(server.args ?? [])].join(' ');
      artifacts.push({
        id: `mcp:${plugin}/${name}`,
        type: 'mcp',
        plugin,
        name,
        description: `MCP server. Part of ${displayName}.`,
        path,
        text: run,
        references: [],
        access: { server: run },
      });
    }
  });
}

const plugins = marketplace.plugins.flatMap((entry) => {
  const expectedSource = `./plugins/${entry.name}`;
  if (entry.source !== expectedSource) {
    errors.push(`${entry.name}: source must be "${expectedSource}"`);
    return [];
  }

  const dir = `plugins/${entry.name}`;
  const manifestPath = `${dir}/.claude-plugin/plugin.json`;
  if (!existsSync(join(root, manifestPath))) {
    errors.push(`${entry.name}: ${manifestPath} is missing`);
    return [];
  }

  const manifest = readJson(manifestPath);
  if (manifest.name !== entry.name) {
    errors.push(`${entry.name}: plugin.json name is "${manifest.name}"`);
  }
  if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(manifest.version ?? '')) {
    errors.push(`${entry.name}: plugin.json version must be SemVer`);
  }
  if (!manifest.description) {
    errors.push(`${entry.name}: plugin.json description is missing`);
  }
  if (!entry.owner?.name) {
    errors.push(`${entry.name}: owner.name is missing in marketplace.json`);
  }
  if ('version' in entry) {
    errors.push(`${entry.name}: set version in plugin.json only, not in marketplace.json`);
  }
  for (const file of UNSUPPORTED_FILES) {
    if (existsSync(join(root, dir, file))) errors.push(`${dir}/${file} is not supported by the catalog`);
  }
  for (const field of UNSUPPORTED_FIELDS) {
    if (field in manifest) errors.push(`${manifestPath}: "${field}" is not supported by the catalog`);
    if (field in entry) {
      errors.push(`.claude-plugin/marketplace.json: "${field}" in ${entry.name} is not supported by the catalog`);
    }
  }

  const displayName = manifest.displayName ?? entry.name;
  const readmePath = `${dir}/README.md`;
  if (!existsSync(join(root, readmePath))) {
    errors.push(`${entry.name}: README.md is missing`);
    return [];
  }
  artifacts.push({
    id: `plugin:${entry.name}`,
    type: 'plugin',
    plugin: entry.name,
    name: displayName,
    description: manifest.description,
    path: readmePath,
    text: read(readmePath),
    references: [],
    access: {},
  });

  for (const skill of listDirs(`${dir}/skills`)) {
    if (existsSync(join(root, dir, 'skills', skill, 'SKILL.md'))) collectSkill(entry.name, dir, skill);
  }
  for (const file of globSync('**/*.md', { cwd: join(root, dir, 'agents') }).sort()) {
    collectAgent(entry.name, `${dir}/agents/${file}`);
  }
  const hooksPath = `${dir}/hooks/hooks.json`;
  if (existsSync(join(root, hooksPath))) collectHooks(entry.name, displayName, hooksPath);
  const mcpPath = `${dir}/.mcp.json`;
  if (existsSync(join(root, mcpPath))) collectMcp(entry.name, displayName, mcpPath);

  return {
    name: entry.name,
    displayName,
    version: manifest.version,
    category: entry.category ?? null,
    owner: entry.owner?.name ?? null,
    dependencies: (manifest.dependencies ?? []).map((dep) =>
      typeof dep === 'string' ? dep : dep.name,
    ),
  };
});

const listed = new Set(marketplace.plugins.map((entry) => entry.name));
for (const dir of listDirs('plugins')) {
  if (!listed.has(dir)) errors.push(`plugins/${dir} is not listed in marketplace.json`);
}

const pathsById = new Map();
for (const { id, path } of artifacts) {
  if (pathsById.has(id)) errors.push(`${path}: "${id}" is already defined in ${pathsById.get(id)}`);
  pathsById.set(id, path);
}

if (errors.length > 0) {
  for (const error of errors) console.error(`✘ ${error}`);
  process.exit(1);
}

const index = { name: marketplace.name, description: marketplace.description, plugins, artifacts };
const json = `${JSON.stringify(index, null, 2)}\n`;
writeFileSync(join(root, 'site/index.json'), json);
const size = (gzipSync(json).length / 1024).toFixed(1);
console.log(`✔ site/index.json: ${plugins.length} plugins, ${artifacts.length} artifacts, ${size} KB gzipped`);
