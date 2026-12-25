// Keyword search over index.json. No DOM access, so it can be tested in Node.js.
const FILLER = new Set(
  `a about all am an and any are as at be been but by can could did do does for from get give had has
  have he help her how i if in into is it its like looking make me my need needs no not of on one or
  our please she should show so some something than that the their them then there these they thing
  this those to too up us use used using want was we were what when where which who will with would
  you your
  plugin plugins skill skills agent agents hook hooks mcp mcps`.split(/\s+/),
);
const WEIGHTS = { name: 8, description: 4, plugin: 2, text: 1 };

const words = (text) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const stem = (word) => {
  const match = /^(?:(.{4,}?)(?:ing|ed|es)|(.{3,})s)$/.exec(word);
  return match?.[1] ?? match?.[2] ?? word;
};
const matches = (word, term) => (term.length > 2 ? word.startsWith(term) : word === term);

export const parseQuery = (query) => [
  ...new Set(words(query).filter((word) => !FILLER.has(word)).map(stem)),
];

export const hasNonEnglishLetters = (query) => /(?![a-z])\p{L}/iu.test(query);

// Splits the index into words once, so that searching on every keystroke stays fast.
export function prepare(index) {
  const plugins = new Map(index.plugins.map((plugin) => [plugin.name, plugin]));
  return index.artifacts.map((artifact) => {
    const { name, category } = plugins.get(artifact.plugin);
    const fields = {
      name: artifact.name,
      description: artifact.description,
      plugin: `${name} ${category ?? ''}`,
      text: [artifact.text, ...artifact.references.map(({ text }) => text)].join('\n'),
    };
    return {
      artifact,
      fields: Object.entries(fields).map(([field, text]) => [field, [...new Set(words(text))]]),
    };
  });
}

// `closest` is true when nothing matches every term.
// `textTerms` are the terms found only in the text, for the excerpt.
export function search(prepared, query) {
  const terms = parseQuery(query);
  if (terms.length === 0) {
    const results = prepared.map(({ artifact }) => ({ artifact, textTerms: [] }));
    const isPlugin = ({ artifact }) => artifact.type === 'plugin';
    return {
      terms,
      closest: false,
      results: [...results.filter(isPlugin), ...results.filter((result) => !isPlugin(result))],
    };
  }

  const scored = prepared.map(({ artifact, fields }) => {
    let matched = 0;
    let score = 0;
    const textTerms = [];
    for (const term of terms) {
      const found = fields
        .filter(([, fieldWords]) => fieldWords.some((word) => matches(word, term)))
        .map(([field]) => field);
      if (found.length > 0) matched += 1;
      if (found.length === 1 && found[0] === 'text') textTerms.push(term);
      for (const field of found) score += WEIGHTS[field];
    }
    return { artifact, matched, score, textTerms };
  });

  const most = Math.max(0, ...scored.map(({ matched }) => matched));
  return {
    terms,
    closest: most > 0 && most < terms.length,
    results: scored
      .filter(({ matched }) => matched > 0 && matched === most)
      .sort((a, b) => b.score - a.score || a.artifact.name.localeCompare(b.artifact.name)),
  };
}

// Splits text into [{ text, match }] parts so that the page can mark matches without HTML.
export function highlight(text, terms) {
  if (terms.length === 0) return [{ text, match: false }];
  const pattern = terms.map((term) => (term.length > 2 ? `${term}[a-z0-9]*` : term)).join('|');
  return text
    .split(new RegExp(`(?<![a-z0-9])(${pattern})(?![a-z0-9])`, 'gi'))
    .map((part, i) => ({ text: part, match: i % 2 === 1 }))
    .filter((part) => part.text);
}

export function excerpt(artifact, terms) {
  for (const { text } of [artifact, ...artifact.references]) {
    const [before, match] = highlight(text, terms);
    const start = before?.match ? 0 : match ? before.text.length : -1;
    if (start < 0) continue;
    const from = Math.max(0, start - 60);
    const to = Math.min(text.length, start + 120);
    const part = text.slice(from, to).replace(/\s+/g, ' ').trim();
    return `${from > 0 ? '…' : ''}${part}${to < text.length ? '…' : ''}`;
  }
  return '';
}
