import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter, parseTools } from './frontmatter.mjs';

const script = fileURLToPath(new URL('build-index.mjs', import.meta.url));
const manifest = { name: 'demo', version: '1.0.0', description: 'Demo plugin.' };
const files = {
  '.claude-plugin/marketplace.json': JSON.stringify({
    name: 'fixture',
    plugins: [{ name: 'demo', source: './plugins/demo', category: 'test', owner: { name: 'Ada' } }],
  }),
  'plugins/demo/.claude-plugin/plugin.json': JSON.stringify(manifest),
  'plugins/demo/README.md': '# Demo',
  'plugins/demo/skills/lint/SKILL.md': '---\nname: lint\ndescription: Lints.\nallowed-tools: Read, Bash(npm run *)\n---\nBody',
  'plugins/demo/skills/lint/references/rules.md': 'Rules',
  'plugins/demo/skills/lint/evals/case.md': 'Eval',
  'plugins/demo/agents/helper.md': '---\nname: helper\ndescription: Helps.\n---\nBody',
  'plugins/demo/hooks/hooks.json': JSON.stringify({
    hooks: { PostToolUse: [{ matcher: 'Edit', hooks: [{ type: 'command', command: 'format.sh' }] }] },
  }),
  'plugins/demo/.mcp.json': JSON.stringify({
    mcpServers: {
      db: { command: 'npx', args: ['db@1.0.0'], env: { KEY: 'hidden-env' } },
      api: { type: 'http', url: 'https://example.com/mcp', headers: { Auth: 'hidden-header' } },
    },
  }),
};

function build(t, overrides = {}) {
  const root = mkdtempSync(join(tmpdir(), 'catalog-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'site'));
  for (const [path, content] of Object.entries({ ...files, ...overrides })) {
    mkdirSync(join(root, dirname(path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  const result = spawnSync(process.execPath, [script, root], { encoding: 'utf8' });
  return { ...result, readIndex: () => readFileSync(join(root, 'site/index.json'), 'utf8') };
}

test('collects every artifact type without secrets', (t) => {
  const result = build(t);
  assert.equal(result.status, 0, result.stderr);
  const json = result.readIndex();
  assert.doesNotMatch(json, /hidden-/);
  assert.equal(JSON.parse(json).plugins[0].owner, 'Ada');

  const byId = Object.fromEntries(JSON.parse(json).artifacts.map((item) => [item.id, item]));
  assert.deepEqual(Object.keys(byId), [
    'plugin:demo', 'skill:demo/lint', 'agent:demo/helper', 'hook:demo/PostToolUse', 'mcp:demo/db', 'mcp:demo/api',
  ]);
  assert.deepEqual(byId['skill:demo/lint'].access.allowedTools, ['Read', 'Bash(npm run *)']);
  assert.deepEqual(byId['skill:demo/lint'].references.map(({ text }) => text), ['Rules']);
  assert.equal(byId['agent:demo/helper'].access.tools, null);
  assert.deepEqual(byId['hook:demo/PostToolUse'].access.hooks, [{ matcher: 'Edit', run: 'format.sh' }]);
  assert.equal(byId['mcp:demo/db'].access.server, 'npx db@1.0.0');
});

const broken = {
  'missing owner': [
    '.claude-plugin/marketplace.json',
    JSON.stringify({ name: 'fixture', plugins: [{ name: 'demo', source: './plugins/demo' }] }),
    'demo: owner.name is missing',
  ],
  'missing description': ['plugins/demo/agents/helper.md', '---\nname: helper\n---\n'],
  'missing frontmatter': ['plugins/demo/agents/README.md', '# Agents'],
  'unsupported frontmatter': ['plugins/demo/agents/helper.md', '---\nname: helper\ndescription: {a: b}\n---\n'],
  'duplicate id': ['plugins/demo/agents/other.md', files['plugins/demo/agents/helper.md']],
  'commands directory': ['plugins/demo/commands/run.md', 'Run', 'plugins/demo/commands'],
  'components in plugin.json': [
    'plugins/demo/.claude-plugin/plugin.json', JSON.stringify({ ...manifest, hooks: './other.json' }),
  ],
  'hooks in a skill': [
    'plugins/demo/skills/lint/SKILL.md', '---\ndescription: Lints.\nhooks:\n  Stop:\n    - hooks: []\n---\n',
  ],
};
for (const [name, [path, content, reported = path]] of Object.entries(broken)) {
  test(`fails and names the file: ${name}`, (t) => {
    const result = build(t, { [path]: content });
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(reported), result.stderr);
  });
}

test('reads the supported frontmatter styles', () => {
  const parse = (yaml) => parseFrontmatter(`---\n${yaml}\n---\nBody`).fields;
  assert.equal(parse('description: >-\n  One\n  two\n\n  three').description, 'One two\nthree');
  assert.equal(parse('description: |\n  One\n  two').description, 'One\ntwo');
  assert.equal(parse('description: "Use: \\"this\\""').description, 'Use: "this"');
  assert.equal(parse("description: 'It''s'").description, "It's");
  assert.equal(parse('description: One\n  two').description, 'One two');
  assert.deepEqual(parse('tools:\n  - Read\n  - Grep').tools, ['Read', 'Grep']);
  assert.deepEqual(parse('tools: [Read, "Bash(a, b)"]').tools, ['Read', 'Bash(a, b)']);
  assert.equal(parse('metadata:\n  a: {b: c}\ndescription: Ok').description, 'Ok');
  assert.deepEqual(parseTools('Read Grep'), ['Read', 'Grep']);
});
