#!/usr/bin/env node
// Tags every plugin whose current version has no release tag yet.
// Usage: node scripts/release.mjs [--push]   (without --push: report only)
// Fails if a plugin changed after its version was tagged. See docs/RELEASES.md.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--push')) {
  console.error('Usage: node scripts/release.mjs [--push]');
  process.exit(2);
}
const push = args.includes('--push');

const git = (...params) => execFileSync('git', params, { encoding: 'utf8' }).trim();
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const fail = (message) => {
  console.error(`✘ ${message}`);
  process.exit(1);
};

process.chdir(git('rev-parse', '--show-toplevel'));

if (push) {
  // `claude plugin tag` does not check the branch or whether HEAD is pushed.
  git('fetch', '--quiet', '--tags', 'origin', 'main');
  if (git('branch', '--show-current') !== 'main') fail('Switch to main before releasing');
  if (git('status', '--porcelain')) fail('Commit or remove local changes before releasing');
  if (git('rev-parse', 'HEAD') !== git('rev-parse', 'FETCH_HEAD')) {
    fail('Local main differs from origin/main');
  }
}

const pending = [];
const stale = [];
for (const { name } of readJson('.claude-plugin/marketplace.json').plugins) {
  const dir = `plugins/${name}`;
  const { version } = readJson(`${dir}/.claude-plugin/plugin.json`);
  const tag = `${name}--v${version}`;
  if (!git('tag', '--list', tag)) {
    pending.push({ dir, tag });
  } else if (git('diff', '--name-only', `refs/tags/${tag}`, '--', dir)) {
    stale.push(`${name} changed after ${tag} was released: bump version in plugin.json`);
  }
}

if (stale.length > 0) fail(stale.join('\n✘ '));
if (pending.length === 0) console.log('✔ Every plugin version is released');

for (const { dir, tag } of pending) {
  if (!push) {
    console.log(`• ${tag} is not released yet`);
    continue;
  }
  const { status, error } = spawnSync('claude', ['plugin', 'tag', dir, '--push'], {
    stdio: 'inherit',
  });
  if (status !== 0) fail(`Could not release ${tag}${error ? `: ${error.message}` : ''}`);
}
