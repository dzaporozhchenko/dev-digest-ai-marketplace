import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = (name) => fileURLToPath(new URL(name, import.meta.url));

function createRepo(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'marketplace-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const write = (path, content) => writeFileSync(join(cwd, path), content);
  const setVersion = (version) =>
    write('plugins/demo/.claude-plugin/plugin.json', JSON.stringify({ name: 'demo', version }));
  const commit = () => {
    git('add', '-A');
    git('commit', '-qm', 'change');
  };
  const run = (name, ...args) =>
    spawnSync(process.execPath, [script(name), ...args], { cwd, encoding: 'utf8' });

  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  git('config', 'commit.gpgsign', 'false');
  mkdirSync(join(cwd, '.claude-plugin'));
  mkdirSync(join(cwd, 'plugins/demo/.claude-plugin'), { recursive: true });
  write('.claude-plugin/marketplace.json', JSON.stringify({ plugins: [{ name: 'demo' }] }));
  write('plugins/demo/README.md', 'good\n');
  setVersion('1.2.0');
  commit();
  git('tag', 'demo--v1.2.0');
  return { cwd, git, write, setVersion, commit, run };
}

test('release reports unreleased versions and rejects changes without a bump', (t) => {
  const repo = createRepo(t);
  assert.match(repo.run('release.mjs').stdout, /Every plugin version is released/);

  repo.write('plugins/demo/README.md', 'changed\n');
  repo.commit();
  const unbumped = repo.run('release.mjs');
  assert.equal(unbumped.status, 1);
  assert.match(unbumped.stderr, /bump version/);

  repo.setVersion('1.3.0');
  repo.commit();
  const bumped = repo.run('release.mjs');
  assert.equal(bumped.status, 0);
  assert.match(bumped.stdout, /demo--v1\.3\.0 is not released yet/);
});

test('release --push refuses a branch other than main and an unpushed main', (t) => {
  const repo = createRepo(t);
  const origin = mkdtempSync(join(tmpdir(), 'origin-'));
  t.after(() => rmSync(origin, { recursive: true, force: true }));
  repo.git('init', '-q', '--bare', origin);
  repo.git('remote', 'add', 'origin', origin);
  repo.git('push', '-q', 'origin', 'main');

  repo.git('switch', '-qc', 'feature');
  assert.match(repo.run('release.mjs', '--push').stderr, /Switch to main/);

  repo.git('switch', '-q', 'main');
  repo.setVersion('1.3.0');
  repo.commit();
  assert.match(repo.run('release.mjs', '--push').stderr, /differs from origin\/main/);
});

test('rollback restores old content under a higher version', (t) => {
  const repo = createRepo(t);
  repo.write('plugins/demo/README.md', 'bad\n');
  repo.write('plugins/demo/added.md', 'bad\n');
  repo.setVersion('1.3.0');
  repo.commit();

  assert.equal(repo.run('rollback.mjs', 'demo', '1.2.0').status, 0);
  const read = (path) => readFileSync(join(repo.cwd, 'plugins/demo', path), 'utf8');
  assert.equal(read('README.md'), 'good\n');
  assert.equal(existsSync(join(repo.cwd, 'plugins/demo/added.md')), false);
  assert.equal(JSON.parse(read('.claude-plugin/plugin.json')).version, '1.3.1');
});

test('rollback refuses an unknown version and uncommitted changes', (t) => {
  const repo = createRepo(t);
  assert.match(repo.run('rollback.mjs', 'demo', '9.9.9').stderr, /not found/);

  repo.setVersion('1.3.0');
  assert.match(repo.run('rollback.mjs', 'demo', '1.2.0').stderr, /local changes/);
});
