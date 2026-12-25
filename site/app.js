import { excerpt, hasNonEnglishLetters, highlight, prepare, search } from './search.js';

const REPO = 'https://github.com/dzaporozhchenko/dev-digest-ai-marketplace';
const TITLE = document.title;
const TYPES = {
  plugin: ['Plugin', 'Plugins'],
  skill: ['Skill', 'Skills'],
  agent: ['Agent', 'Agents'],
  hook: ['Hook', 'Hooks'],
  mcp: ['MCP server', 'MCP servers'],
};

const byId = (id) => document.getElementById(id);
const main = byId('main');
const inputs = [byId('header-query'), byId('hero-query')];

// Creates an element. Strings become text nodes, never HTML.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value !== null && value !== undefined) node.setAttribute(name, value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return node;
}

let catalog;
let prepared;
let pluginsByName;

// ---- URL state ----

const readState = () => Object.fromEntries(new URLSearchParams(location.search));

function urlFor(state) {
  const params = new URLSearchParams(
    ['q', 'type', 'category', 'artifact'].filter((key) => state[key]).map((key) => [key, state[key]]),
  );
  return params.size > 0 ? `?${params}` : './';
}

const link = (state, props, ...children) => el('a', { href: urlFor(state), 'data-nav': '', ...props }, ...children);

function navigate(url) {
  history.pushState(null, '', url);
  render();
  const target = location.hash && byId(location.hash.slice(1));
  if (target) {
    target.scrollIntoView();
    return;
  }
  scrollTo(0, 0);
  main.querySelector('h1')?.focus();
}

// ---- Shared pieces ----

const installCommand = (plugin) => `/plugin install ${plugin}@${catalog.name}`;
const sourceUrl = (path) => `${REPO}/blob/main/${path.split('/').map(encodeURIComponent).join('/')}`;
const badge = (type) => el('span', { class: `badge kind-${type}` }, TYPES[type][0]);
const marked = (text, terms) =>
  highlight(text, terms).map((part) => (part.match ? el('mark', {}, part.text) : part.text));
const command = (text) =>
  el('div', { class: 'command' }, el('code', {}, text), el('button', { type: 'button', 'data-copy': '' }, 'Copy'));

function card({ artifact, textTerms }, terms) {
  const plugin = pluginsByName.get(artifact.plugin);
  const isPlugin = artifact.type === 'plugin';
  return el('li', { class: 'card' },
    el('div', { class: 'card-top' }, badge(artifact.type), el('span', { class: 'mono faint' }, `v${plugin.version}`)),
    el('h3', {}, link({ artifact: artifact.id }, {}, marked(artifact.name, terms))),
    el('p', { class: 'mono faint' }, isPlugin ? plugin.category : `in ${plugin.displayName}`),
    el('p', { class: 'card-description' }, marked(artifact.description, terms)),
    textTerms.length > 0
      ? el('p', { class: 'excerpt' }, marked(excerpt(artifact, textTerms), textTerms))
      : null,
    command(installCommand(artifact.plugin)),
  );
}

const cards = (results, terms) => el('ul', { class: 'cards' }, results.map((result) => card(result, terms)));

// ---- Trust panel ----

function accessRows({ type, access }) {
  const row = (label, items, note) => ({ label, items, note });
  if (type === 'hook') {
    return access.hooks.map(({ matcher, run }) =>
      row(matcher ? `Matches ${matcher}` : 'Every time', [run], 'Runs automatically with your permissions'));
  }
  if (type === 'mcp') return [row('Connects to or runs', [access.server])];
  if (type === 'agent') {
    return [
      row('Tools', access.tools ?? ['Inherits all tools']),
      ...(access.disallowedTools ? [row('Not allowed', access.disallowedTools)] : []),
    ];
  }
  if (type === 'skill' && access.allowedTools) return [row('Runs without asking', access.allowedTools)];
  return [];
}

function trustPanel(artifact) {
  const parts = artifact.type === 'plugin'
    ? catalog.artifacts.filter(({ plugin, type }) => plugin === artifact.plugin && type !== 'plugin')
    : [artifact];
  const hasAutomation = parts.some(({ type }) => type === 'hook' || type === 'mcp');
  const rows = parts.flatMap((part) => accessRows(part).map((row) => ({ part, ...row })));
  if (artifact.type !== 'plugin' && rows.length === 0) return null;

  return el('section', { class: 'panel' },
    el('h2', {}, 'What it can do'),
    artifact.type === 'plugin' && !hasAutomation ? el('p', { class: 'dim' }, 'No hooks or MCP servers.') : null,
    rows.map(({ part, label, items, note }) =>
      el('div', { class: 'access' },
        artifact.type === 'plugin' ? el('p', {}, badge(part.type), ' ', el('strong', {}, part.name)) : null,
        el('p', { class: 'dim' }, label),
        el('ul', { class: 'chips' }, items.map((item) => el('li', {}, el('code', {}, item)))),
        note ? el('p', { class: 'warning' }, note) : null,
      )),
    el('p', { class: 'faint' }, 'Taken from the plugin files. Read them before installing.'),
  );
}

// ---- Views ----

function renderArtifact(id) {
  const artifact = catalog.artifacts.find((item) => item.id === id);
  if (!artifact) {
    document.title = `Not found · ${TITLE}`;
    main.replaceChildren(el('div', { class: 'page empty' },
      el('h1', { tabindex: '-1' }, 'Not found'),
      el('p', {}, 'This artifact is not in the catalog. It may have been renamed or removed.'),
      link({}, { class: 'button' }, 'Browse the catalog'),
    ));
    return;
  }

  const plugin = pluginsByName.get(artifact.plugin);
  const isPlugin = artifact.type === 'plugin';
  const parts = isPlugin
    ? catalog.artifacts.filter((item) => item.plugin === plugin.name && item.type !== 'plugin')
    : [];
  document.title = `${artifact.name} · ${TITLE}`;

  main.replaceChildren(el('article', { class: 'page detail' },
    el('nav', { class: 'breadcrumbs', 'aria-label': 'Breadcrumbs' },
      link({}, {}, 'Catalog'), ' / ',
      isPlugin ? null : [link({ artifact: `plugin:${plugin.name}` }, {}, plugin.displayName), ' / '],
      el('span', { 'aria-current': 'page' }, artifact.name),
    ),
    el('div', { class: 'detail-title' }, badge(artifact.type), el('h1', { tabindex: '-1' }, artifact.name)),
    el('p', { class: 'lead' }, artifact.description),
    el('p', { class: 'mono faint' },
      [plugin.name, `v${plugin.version}`, plugin.category, `owner: ${plugin.owner}`].filter(Boolean).join(' · ')),
    command(installCommand(plugin.name)),
    trustPanel(artifact),
    plugin.dependencies.length > 0
      ? el('section', {},
          el('h2', {}, 'Dependencies'),
          el('ul', { class: 'chips' }, plugin.dependencies.map((name) => el('li', {},
            pluginsByName.has(name) ? link({ artifact: `plugin:${name}` }, {}, name) : name))))
      : null,
    isPlugin
      ? el('section', {},
          el('h2', {}, 'Contents'),
          parts.length > 0
            ? el('ul', { class: 'contents' }, parts.map((part) => el('li', {},
                badge(part.type),
                link({ artifact: part.id }, {}, part.name),
                el('span', { class: 'dim' }, part.description))))
            : el('p', { class: 'dim' }, 'No components yet.'))
      : null,
    el('section', {},
      el('div', { class: 'section-title' },
        el('h2', {}, artifact.path.split('/').at(-1)),
        el('a', { href: sourceUrl(artifact.path) }, 'View on GitHub ↗')),
      el('pre', { class: 'source', tabindex: '0', 'aria-label': 'Source text' }, artifact.text)),
    artifact.references.length > 0
      ? el('section', {},
          el('h2', {}, 'Reference files'),
          el('ul', { class: 'references' }, artifact.references.map(({ path }) => el('li', {},
            el('a', { href: sourceUrl(path) }, path.split('/').slice(4).join('/'))))))
      : null,
  ));
}

function filterGroup(title, key, options, state) {
  return el('nav', { class: 'filters', 'aria-label': `Filter by ${key}` },
    el('h2', {}, title),
    el('ul', {}, options.map(({ value, label, count }) => el('li', {},
      link({ ...state, [key]: value }, {
        class: value && key === 'type' ? `kind-${value}` : null,
        'aria-current': (state[key] ?? '') === value ? 'true' : null,
      }, el('span', {}, label), el('span', { class: 'mono faint' }, String(count)))))));
}

function renderEmpty(state, foundWithoutFilters) {
  if (foundWithoutFilters) {
    return el('div', { class: 'empty' },
      el('h2', {}, 'Nothing matches these filters'),
      link({ q: state.q }, { class: 'button' }, 'Clear filters'));
  }
  const issue = new URLSearchParams({
    title: `Request: ${state.q}`,
    body: `I searched the catalog for "${state.q}" and found nothing.\n\nWhat I need it for:\n`,
  });
  return el('div', { class: 'empty' },
    el('h2', {}, 'Nothing found'),
    el('p', {}, 'Try other words, or tell us what is missing.'),
    el('a', { class: 'button', href: `${REPO}/issues/new?${issue}` }, 'Request it on GitHub ↗'),
    el('p', { class: 'faint' }, 'GitHub issues are public. Nothing is sent until you submit the issue.'));
}

function renderList(state) {
  const { terms, closest, results } = search(prepared, state.q ?? '');
  const category = ({ artifact }) => pluginsByName.get(artifact.plugin).category;
  const inType = (result) => !state.type || result.artifact.type === state.type;
  const inCategory = (result) => !state.category || category(result) === state.category;
  const shown = results.filter((result) => inType(result) && inCategory(result));

  const typeOptions = (types, list) => types.map((type) => ({
    value: type, label: TYPES[type][1], count: list.filter(({ artifact }) => artifact.type === type).length,
  }));

  if (!state.q && !state.type && !state.category) {
    document.title = TITLE;
    main.replaceChildren(el('div', { class: 'page' },
      el('h2', { class: 'visually-hidden' }, 'Browse by type'),
      el('ul', { class: 'tiles' }, typeOptions(Object.keys(TYPES), results).map(({ value, label, count }) =>
        el('li', {}, link({ type: value }, { class: `kind-${value}` },
          el('span', { class: 'tile-count' }, String(count)), ' ', el('span', {}, label))))),
      el('h2', {}, 'Everything in the catalog'),
      cards(shown, terms)));
    return;
  }

  const forTypes = results.filter(inCategory);
  const forCategories = results.filter(inType);
  const categories = [...new Set(catalog.plugins.map((plugin) => plugin.category).filter(Boolean))].sort();
  const heading = terms.length > 0 ? `Results for “${state.q.trim()}”` : 'Browse the catalog';
  document.title = `${heading} · ${TITLE}`;

  main.replaceChildren(el('div', { class: 'page results' },
    el('aside', { 'aria-label': 'Filters' },
      filterGroup('Type', 'type',
        [{ value: '', label: 'All types', count: forTypes.length }, ...typeOptions(Object.keys(TYPES), forTypes)], state),
      filterGroup('Category', 'category', [
        { value: '', label: 'All categories', count: forCategories.length },
        ...categories.map((value) => ({
          value, label: value, count: forCategories.filter((result) => category(result) === value).length,
        })),
      ], state)),
    el('div', {},
      el('h1', { tabindex: '-1' }, heading),
      el('p', { class: 'dim', id: 'result-count' }, `${shown.length} ${shown.length === 1 ? 'result' : 'results'}`),
      closest ? el('p', { class: 'closest' }, 'Nothing matches every word. Closest results:') : null,
      shown.length > 0 ? cards(shown, terms) : renderEmpty(state, results.length > 0))));
}

let announceTimer;
function render() {
  const state = readState();
  if (!Object.hasOwn(TYPES, state.type ?? '')) delete state.type;
  if (!catalog.plugins.some((plugin) => plugin.category === state.category)) delete state.category;
  const isHome = !state.artifact && !state.q && !state.type && !state.category;

  byId('hero').hidden = !isHome;
  byId('get-started').hidden = !isHome;
  byId('header-search').hidden = isHome;
  for (const input of inputs) {
    if (input.value !== (state.q ?? '')) input.value = state.q ?? '';
  }
  byId('language-hint').textContent =
    !state.artifact && hasNonEnglishLetters(state.q ?? '') ? 'Search works in English only.' : '';

  if (state.artifact) renderArtifact(state.artifact);
  else renderList(state);

  // Wait until typing stops, so that a screen reader doesn't read every keystroke.
  clearTimeout(announceTimer);
  const count = byId('result-count')?.textContent;
  if (count) announceTimer = setTimeout(() => { byId('toast').textContent = count; }, 700);
}

// ---- Events ----

function onSearchInput(event) {
  const { value } = event.target;
  const { artifact, ...state } = readState();
  const url = urlFor({ ...state, q: value });
  if (artifact) history.pushState(null, '', url);
  else history.replaceState(null, '', url);
  render();
  // The hero and header show one field at a time: keep the cursor in the visible one.
  const visible = inputs.find((input) => input.offsetParent);
  if (visible !== event.target) {
    visible.focus();
    visible.setSelectionRange(value.length, value.length);
    scrollTo(0, 0);
  }
}

let toastTimer;
function showToast(text) {
  const toast = byId('toast');
  clearTimeout(announceTimer);
  clearTimeout(toastTimer);
  toast.textContent = text;
  toast.classList.add('visible');
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2500);
}

async function copy(button) {
  const code = button.parentElement.querySelector('code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    showToast('Copied. Paste it in Claude Code.');
  } catch {
    getSelection().selectAllChildren(code);
    showToast('Copying is blocked. The command is selected: copy it from the keyboard.');
  }
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-copy]');
  if (button) copy(button);

  const anchor = event.target.closest('a[data-nav]');
  const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (anchor && catalog && !opensElsewhere) {
    event.preventDefault();
    navigate(anchor.href);
  }
});

document.addEventListener('keydown', (event) => {
  const isShortcut = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey;
  if (!isShortcut || event.target.closest('input, textarea, select')) return;
  event.preventDefault();
  inputs.find((input) => input.offsetParent)?.focus();
});

byId('theme').addEventListener('click', () => {
  const root = document.documentElement;
  const current = root.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.dataset.theme = current === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('theme', root.dataset.theme);
  } catch {
    // Storage is blocked: the choice lasts until the page is closed.
  }
});

for (const id of ['header-search', 'hero-search']) {
  byId(id).addEventListener('submit', (event) => event.preventDefault());
}

try {
  // GitHub Pages lets browsers reuse files for 10 minutes. Always ask whether the index changed.
  const response = await fetch('index.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  catalog = await response.json();
  prepared = prepare(catalog);
  pluginsByName = new Map(catalog.plugins.map((plugin) => [plugin.name, plugin]));
  byId('description').textContent = catalog.description;
  for (const input of inputs) input.addEventListener('input', onSearchInput);
  addEventListener('popstate', render);
  render();
  if (location.hash) byId(location.hash.slice(1))?.scrollIntoView();
} catch (error) {
  main.replaceChildren(el('div', { class: 'page empty' },
    el('h1', {}, 'Could not load the catalog'),
    el('p', {}, `Reload the page to try again (${error.message}).`)));
}
