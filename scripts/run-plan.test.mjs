// Tests the scripts that ship with the sdd-engineering plugin.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const skills = fileURLToPath(new URL('../plugins/sdd-engineering/skills/', import.meta.url));
const gates = join(skills, 'run-plan/scripts/gates.sh');
const reviewDiff = join(skills, 'run-plan/scripts/review-diff.sh');
const analyzer = join(skills, 'workflow-retro/scripts/analyze_journals.py');

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'run plan-')); // The space is deliberate.
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function createRepo(t, checks) {
  const cwd = tempDir(t);
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const write = (path, content) => writeFileSync(join(cwd, path), content);
  const run = (command, ...args) => spawnSync(command, args, { cwd, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  for (const [key, value] of [['user.name', 'Test'], ['user.email', 't@example.com'], ['commit.gpgsign', 'false']]) {
    git('config', key, value);
  }
  write('app.txt', 'one\n');
  write('plan.md', `# Plan\nStatus: draft\n\n\`\`\`checks\n${checks}\n\`\`\`\n`);
  git('add', '-A');
  git('commit', '-qm', 'start');
  return { cwd, git, write, run };
}

test('gates runs every check and caches until the code changes', (t) => {
  const repo = createRepo(t, 'first: cat && echo x >> "$(git rev-parse --git-dir)/runs"\nsecond: grep -q one app.txt');
  const runs = () => readFileSync(join(repo.cwd, '.git/runs'), 'utf8').length / 2;

  const first = repo.run(gates, 'plan.md');
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /PASS first[^]*PASS second/);

  repo.write('plan.md', readFileSync(join(repo.cwd, 'plan.md'), 'utf8').replace('draft', 'approved'));
  assert.match(repo.run(gates, '--check', 'plan.md').stdout, /cached[^]*PASS first/);
  assert.equal(runs(), 1);

  repo.write('new file.txt', 'new\n');
  assert.doesNotMatch(repo.run(gates, '--check', 'plan.md').stdout, /cached/);
  assert.equal(runs(), 2);
  assert.equal(repo.git('diff', '--cached', '--name-only'), '');
});

test('gates reports failures and skips, also from the cache', (t) => {
  const repo = createRepo(t, 'bad: echo broken; exit 3\nslow: exit 1');
  const failed = repo.run(gates, '--skip', 'slow', 'plan.md');
  assert.equal(failed.status, 1);
  assert.match(failed.stdout, /FAIL bad[^]*broken[^]*SKIP slow/);
  const cached = repo.run(gates, '--check', '--skip', 'slow', 'plan.md');
  assert.equal(cached.status, 1);
  assert.match(cached.stdout, /cached/);

  assert.equal(createRepo(t, 'slow: exit 1').run(gates, '--skip', 'slow', 'plan.md').status, 2);
});

test('gates refuses a plan without valid checks', (t) => {
  const repo = createRepo(t, 'npm test');
  assert.equal(repo.run(gates, 'plan.md').status, 64);
  repo.write('plan.md', '# Plan');
  assert.equal(repo.run(gates, 'plan.md').status, 64);
  assert.equal(repo.run(gates, 'missing.md').status, 64);
});

test('the review bundle has committed, uncommitted and new files', (t) => {
  const repo = createRepo(t, 'ok: true');
  const base = repo.git('rev-parse', 'HEAD');
  repo.write('committed.txt', 'committed\n');
  repo.git('add', 'committed.txt');
  repo.git('commit', '-qm', 'more');
  repo.write('app.txt', 'two\n');
  repo.write('new file.txt', 'brand new\n');
  repo.write('package-lock.json', 'generated content\n');

  const result = repo.run(reviewDiff, base);
  assert.equal(result.status, 0, result.stderr);
  const bundle = readFileSync(result.stdout.split('\n')[0], 'utf8');
  for (const text of ['+committed', '-one', '+two', '+brand new', 'package-lock.json']) assert.ok(bundle.includes(text), text);
  assert.ok(!bundle.includes('generated content'));
  assert.equal(repo.git('diff', '--cached', '--name-only'), '');

  // The index points at the right line.
  const [, offset] = /- \+(\d+) {2}.*new file\.txt/.exec(bundle);
  const lines = bundle.split('\n');
  assert.match(lines[lines.indexOf('## Diff') + Number(offset)], /^diff --git .*new file\.txt/);
});

test('the review bundle fails when nothing changed', (t) => {
  const repo = createRepo(t, 'ok: true');
  const result = repo.run(reviewDiff, 'HEAD');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no changes/);
});

test('the journal analysis counts repeated usage once and includes nested agents', (t) => {
  const dir = tempDir(t);
  const line = (id, minute, tool) => JSON.stringify({
    type: 'assistant',
    timestamp: `2026-01-01T10:0${minute}:00Z`,
    message: {
      id,
      model: 'm',
      usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 90 },
      content: tool ? [{ type: 'tool_use', id: tool }] : [{ type: 'text', text: 'private' }],
    },
  });
  mkdirSync(join(dir, 'subagents'));
  const save = (name, depth, lines) => {
    writeFileSync(join(dir, `subagents/agent-${name}.jsonl`), `${lines.join('\n')}\n{"cut`);
    writeFileSync(join(dir, `subagents/agent-${name}.meta.json`), JSON.stringify({ agentType: name, spawnDepth: depth }));
  };
  save('a', 1, [line('1', 0), line('1', 0, 't1'), line('2', 2, 't2')]);
  save('b', 2, [line('3', 0), line('3', 2)]);

  const result = spawnSync('python3', [analyzer, join(dir, 'subagents'), '--json'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /private/);
  const { total } = JSON.parse(result.stdout);
  assert.deepEqual(
    [total.input, total.output, total.cache_read, total.tool_calls, total.agents, total.nested_agents, total.parallelism],
    [30, 15, 270, 2, 2, 1, 2],
  );
  assert.equal(total.cache_share, 0.9);
});
