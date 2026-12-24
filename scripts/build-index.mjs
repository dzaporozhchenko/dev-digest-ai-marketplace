#!/usr/bin/env node
// Checks catalog consistency that `claude plugin validate` does not cover,
// then writes site/index.json for the catalog site. See docs/SITE-SPEC.md.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const listDirs = (path) =>
  existsSync(join(root, path))
    ? readdirSync(join(root, path), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
    : [];

const errors = [];
const marketplace = readJson('.claude-plugin/marketplace.json');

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
  if ('version' in entry) {
    errors.push(`${entry.name}: set version in plugin.json only, not in marketplace.json`);
  }
  if (!existsSync(join(root, dir, 'README.md'))) {
    errors.push(`${entry.name}: README.md is missing`);
  }

  const agentsDir = join(root, dir, 'agents');
  return {
    name: entry.name,
    displayName: manifest.displayName ?? entry.name,
    version: manifest.version,
    description: manifest.description,
    category: entry.category ?? null,
    homepage: manifest.homepage ?? null,
    dependencies: (manifest.dependencies ?? []).map((dep) =>
      typeof dep === 'string' ? dep : dep.name,
    ),
    skills: listDirs(`${dir}/skills`).filter((skill) =>
      existsSync(join(root, dir, 'skills', skill, 'SKILL.md')),
    ),
    agents: existsSync(agentsDir)
      ? readdirSync(agentsDir)
          .filter((file) => file.endsWith('.md'))
          .map((file) => file.slice(0, -'.md'.length))
          .sort()
      : [],
    hasHooks: existsSync(join(root, dir, 'hooks/hooks.json')),
    hasMcp: existsSync(join(root, dir, '.mcp.json')),
  };
});

const listed = new Set(marketplace.plugins.map((entry) => entry.name));
for (const dir of listDirs('plugins')) {
  if (!listed.has(dir)) errors.push(`plugins/${dir} is not listed in marketplace.json`);
}

if (errors.length > 0) {
  for (const error of errors) console.error(`✘ ${error}`);
  process.exit(1);
}

const index = { name: marketplace.name, description: marketplace.description, plugins };
writeFileSync(join(root, 'site/index.json'), `${JSON.stringify(index, null, 2)}\n`);
console.log(`✔ site/index.json: ${plugins.length} plugins`);
