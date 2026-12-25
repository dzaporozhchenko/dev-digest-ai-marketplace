// Reads the frontmatter fields the catalog needs from a skill or agent.
// shortcut: supports only the YAML the site spec lists; use a YAML library if authors need more.
const WANTED = new Set(['name', 'description', 'tools', 'disallowedTools', 'allowed-tools']);

function parseScalar(text) {
  if (text.startsWith('"')) return JSON.parse(text);
  if (text.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(text)) throw new Error(`invalid quoted value: ${text}`);
    return text.slice(1, -1).replaceAll("''", "'");
  }
  const plain = text.replace(/\s+#.*$/, '');
  if (/^[[\]{}&*!|>%@`]/.test(plain) || /:(\s|$)/.test(plain)) {
    throw new Error(`quote this value: ${text}`);
  }
  return plain;
}

function parseBlock(style, lines) {
  const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.search(/\S/)));
  const text = lines.map((line) => line.slice(indent)).join('\n').trim();
  return style === '|' ? text : text.replace(/\n+/g, (breaks) => breaks.slice(1) || ' ');
}

function parseValue(inline, lines) {
  const block = /^([|>])[+-]?$/.exec(inline);
  if (block) return parseBlock(block[1], lines);

  const content = lines.map((line) => line.trim()).filter((line) => line && !line.startsWith('#'));
  if (inline === '' && content.length > 0 && content.every((line) => line.startsWith('- '))) {
    return content.map((line) => parseScalar(line.slice(2).trim()));
  }
  const text = [inline, ...content].filter(Boolean).join(' ');
  if (text.startsWith('[') && text.endsWith(']')) {
    return text.slice(1, -1).split(/,(?![^(]*\))/).map((item) => item.trim()).filter(Boolean).map(parseScalar);
  }
  return parseScalar(text);
}

export function parseFrontmatter(source) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(source);
  if (!match) throw new Error('frontmatter is missing');

  const entries = [];
  for (const line of match[1].split(/\r?\n/)) {
    const key = /^([A-Za-z][\w-]*):(?:\s+(.*))?$/.exec(line);
    if (key) entries.push({ key: key[1], inline: (key[2] ?? '').trim(), lines: [] });
    else if (/^(\s|- |$)/.test(line) && entries.length > 0) entries.at(-1).lines.push(line);
    else if (!/^\s*(#|$)/.test(line)) throw new Error(`unsupported frontmatter: ${line}`);
  }

  const fields = { hasHooks: entries.some(({ key }) => key === 'hooks') };
  for (const { key, inline, lines } of entries) {
    if (!WANTED.has(key)) continue;
    try {
      fields[key] = parseValue(inline, lines);
    } catch (error) {
      throw new Error(`unsupported frontmatter in "${key}": ${error.message}`);
    }
  }
  return { fields, body: source.slice(match[0].length).trim() };
}

// "Read, Bash(git add *)" → ["Read", "Bash(git add *)"]; null when the field is not set.
export function parseTools(value) {
  if (value === undefined) return null;
  return Array.isArray(value) ? value : (value.match(/[^\s,(]+(?:\([^)]*\))?/g) ?? []);
}
