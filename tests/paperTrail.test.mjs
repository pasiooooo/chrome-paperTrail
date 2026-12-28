import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Script } from 'node:vm';

// Run the real detector and persistence code without starting the UI or timers.
const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const entry = 'init().catch(() => {});';
assert.ok(source.includes(entry), 'Update the userscript test entry point');
const script = new Script(source.replace(entry, `
  widget = { refreshIfOpen() {}, showToast() {} };
  globalThis.track = trackCurrentPage;
`));
const article = {
  citation_doi: '10.5555/PAPERTRAIL.DEMO',
  citation_title: 'A synthetic paper',
  citation_author: ['Example Lab', 'Test Group'],
  citation_publication_date: '2025/05/06',
};

function open(store, { url = 'https://journal.example/paper', type = 'navigate', tab = {},
  date = new Date(2025, 4, 6, 23, 59), discarded = false } = {}) {
  const page = { title: 'Demo', metadata: { ...article }, body: { innerText: '' }, wasDiscarded: discarded,
    querySelector(selector) {
      if (selector === '#author-group') return page.byline;
      return null;
    },
    querySelectorAll(selector) {
      if (selector !== 'meta') return [];
      return Object.entries(page.metadata).flatMap(([name, values]) =>
        [values].flat().map(content => ({ getAttribute: key => ({ name, content })[key] })));
    },
  };
  const sandbox = {
    document: page, location: new URL(url), URL,
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [date.getTime()])); } },
    performance: { getEntriesByType: () => [{ type }] },
    GM_getTab: callback => callback(structuredClone(tab)),
    GM_saveTab: value => Object.assign(tab, structuredClone(value)),
    GM_getValue: (_, fallback) => structuredClone(store.rows ?? fallback),
    GM_setValue: (_, rows) => { store.rows = structuredClone(rows); },
  };
  script.runInNewContext(sandbox);
  return { page, track: sandbox.track, tab };
}

test('social profiles do not become papers', async () => {
  const store = {};
  await open(store, { url: 'https://x.com/example' }).track();
  assert.equal(store.rows, undefined);
});

test('verification at a DOI URL does not consume the visit', async () => {
  const store = {};
  const { page, track, tab } = open(store, { url: 'https://journal.example/doi/10.5555/papertrail.demo' });
  page.title = 'Just a moment...';
  await track();
  assert.equal(store.rows, undefined);
  assert.deepEqual(tab, {});
  page.title = article.citation_title;
  page.metadata.citation_author = article.citation_author.slice(0, 1);
  await track();
  page.metadata = { ...article, citation_received: '11 March 2025', citation_accepted: '2025-04-30' };
  await track();
  assert.equal(store.rows.length, 1);
  const [row] = store.rows;
  assert.equal(row.title, article.citation_title);
  assert.deepEqual(row.authors, article.citation_author);
  assert.deepEqual([row.receivedDate, row.acceptedDate, row.publishedDate], ['2025-03-11', '2025-04-30', '2025-05-06']);
  assert.equal(row.visitCount, 1);
});

test('a same-day reload repairs a stored hostname without recounting', async () => {
  const store = {};
  const first = open(store);
  await first.track();
  store.rows[0].title = 'journal.example';
  await open(store, { type: 'reload', tab: first.tab }).track();
  assert.equal(store.rows[0].title, article.citation_title);
  assert.equal(store.rows[0].visitCount, 1);
});

test('same DOI, different site or tab: one paper, two opens', async () => {
  const store = {};
  await open(store).track();
  const next = open(store, { url: 'https://archive.example/other' });
  next.page.metadata.citation_doi = 'https://doi.org/10.5555/papertrail.demo';
  await next.track();
  assert.equal(store.rows.length, 1);
  assert.equal(store.rows[0].visitCount, 2);
});

test('same tab: refresh and discard do not count, first reload past midnight does', async () => {
  const store = {}, tab = {};
  await open(store, { tab, type: 'reload' }).track();
  for (const extra of [{ type: 'reload' }, { discarded: true }]) {
    await open(store, { tab, ...extra }).track();
    assert.equal(store.rows[0].visitCount, 1);
  }
  const tomorrow = { tab, type: 'reload', date: new Date(2025, 4, 7, 0, 1) };
  await open(store, tomorrow).track();
  await open(store, tomorrow).track();
  assert.equal(store.rows[0].visitCount, 2);
});

test('ScienceDirect byline arrives after detection; ignore icon-only controls', async () => {
  const store = {};
  const { page, track } = open(store, { url: 'https://www.sciencedirect.com/science/article/pii/EXAMPLE' });
  delete page.metadata.citation_author;
  await track();
  const person = (given, surname) => ({ querySelector: key => ({ textContent: key === '.given-name' ? given : surname }) });
  page.byline = { querySelectorAll: () => [person('Alex', 'Example'), { querySelector: () => null }, person('Sam', 'Sample')] };
  await track();
  assert.deepEqual(store.rows[0].authors, ['Alex Example', 'Sam Sample']);
  assert.equal(store.rows[0].visitCount, 1);
});
