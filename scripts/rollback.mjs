#!/usr/bin/env node
// Restores a plugin's content from a released version under a new, higher version.
// Usage: node scripts/rollback.mjs <plugin> <good-version>
// Edits files only: review, commit and merge the result. See docs/RELEASES.md.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const [name, goodVersion, ...rest] = process.argv.slice(2);
if (!name || !goodVersion || rest.length > 0) {
  console.error('Usage: node scripts/rollback.mjs <plugin> <good-version>');
  process.exit(2);
}

const git = (...params) => execFileSync('git', params, { encoding: 'utf8' }).trim();
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const fail = (message) => {
  console.error(`✘ ${message}`);
  process.exit(1);
};

process.chdir(git('rev-parse', '--show-toplevel'));

if (!readJson('.claude-plugin/marketplace.json').plugins.some((entry) => entry.name === name)) {
  fail(`${name} is not in marketplace.json`);
}
const dir = `plugins/${name}`;
const manifestPath = `${dir}/.claude-plugin/plugin.json`;
const tag = `${name}--v${goodVersion}`;

if (!git('tag', '--list', tag)) fail(`Tag ${tag} not found. Try: git fetch --tags`);
if (git('status', '--porcelain', '--', dir)) fail(`Commit or remove local changes in ${dir} first`);

const badVersion = readJson(manifestPath).version;
if (badVersion === goodVersion) fail(`${name} is already at ${goodVersion}`);

const [major, minor, patch] = badVersion.split('-')[0].split('.').map(Number);
const newVersion = `${major}.${minor}.${patch + 1}`;

git('restore', `--source=refs/tags/${tag}`, '--staged', '--worktree', '--', dir);
const manifest = readJson(manifestPath);
manifest.version = newVersion;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
git('add', '--', manifestPath);

console.log(`✔ ${name}: content of ${goodVersion} staged as ${newVersion} (replaces ${badVersion})`);
console.log('Next: review `git diff --cached`, open a pull request, merge, then run');
console.log('  node scripts/release.mjs --push');
