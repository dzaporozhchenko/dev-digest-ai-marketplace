import assert from 'node:assert/strict';
import { test } from 'node:test';
import { excerpt, hasNonEnglishLetters, highlight, prepare, search } from '../site/search.js';

const artifact = (type, name, description, text = '', references = []) => ({
  id: type === 'plugin' ? 'plugin:demo' : `${type}:demo/${name}`,
  type, plugin: 'demo', name, description, text, references,
});
const prepared = prepare({
  plugins: [{ name: 'demo', category: 'storage' }],
  artifacts: [
    artifact('skill', 'postgres', 'Reviews database schemas.', 'Use a primary key.'),
    artifact('agent', 'reviewer', 'Checks changes.', 'Mentions postgres and validation.'),
    artifact('skill', 'zod', 'Schema checks.', 'Body', [{ path: 'x.md', text: 'About coercion.' }]),
    artifact('plugin', 'Demo', 'Everything.'),
  ],
});
const names = (query) => search(prepared, query).results.map((result) => result.artifact.name);

test('filler words do not change the results', () => {
  const expected = names('reviewing database schemas');
  assert.deepEqual(expected, ['postgres']);
  assert.deepEqual(names('I need a skill for reviewing database schemas'), expected);
});

test('a match in the name ranks above a match in the text', () => {
  assert.deepEqual(names('postgres'), ['postgres', 'reviewer']);
});

test('reference files, categories, prefixes and word endings match', () => {
  assert.deepEqual(names('coercion'), ['zod']);
  assert.equal(names('storage').length, 4);
  assert.deepEqual(names('valid'), ['reviewer']);
  assert.deepEqual(names('keys'), ['postgres']);
});

test('words of one or two characters match exactly', () => {
  assert.deepEqual(names('po'), []);
});

test('the closest results are shown when no artifact matches every word', () => {
  const { closest, results } = search(prepared, 'coercion database');
  assert.equal(closest, true);
  assert.deepEqual(results.map((result) => result.artifact.name).sort(), ['postgres', 'zod']);
  assert.deepEqual(search(prepared, 'kubernetes'), { terms: ['kubernet'], closest: false, results: [] });
});

test('an empty or filler-only query lists everything, plugins first', () => {
  assert.equal(names('')[0], 'Demo');
  assert.equal(names('I need a skill').length, 4);
});

test('non-English letters are detected', () => {
  assert.equal(hasNonEnglishLetters('\u0441\u043a\u0456\u043b'), true);
  assert.equal(hasNonEnglishLetters('Zod 4 & C++'), false);
});

test('the excerpt and the highlight show the matched word', () => {
  const [{ artifact: found, textTerms }] = search(prepared, 'coercion').results;
  assert.equal(excerpt(found, textTerms), 'About coercion.');
  assert.deepEqual(highlight('About coercion.', textTerms), [
    { text: 'About ', match: false },
    { text: 'coercion', match: true },
    { text: '.', match: false },
  ]);
});
