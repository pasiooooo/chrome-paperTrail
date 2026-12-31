import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Script } from 'node:vm';

// Exhaust the small domains below, not random samples. Only replace startup;
// the document, GM store, tab marker and local clock are all synthetic.
const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const script = new Script(source.replace('init().catch(() => {});', `
  widget = { refreshIfOpen() {}, showToast() {} };
  return { STORAGE_KEY, REVISION_KEY, LANGUAGE_KEY, THEME_KEY, AUTO_OPEN_KEY, LIBRARY_URL, DAV_SETUP_URL,
    init, academicPage, libraryMode, extractPaper, trackCurrentPage, loadRecords, saveRecords, removePapers,
    listenForHistory, catchUp, get rows() { return records; }, get pin() { return trackedRecord?.key; },
    historyDates, dateUpdates, processingDays, timelineEntries, visitTimeline, historySections,
    venueUpdates, venuePapers, venueLink, paperHref, revealMetadata, launcherPosition, panelFrame, onPanelDrag,
    readLanguage, resolveLanguage, readTheme, resolveTheme, readAutoOpen, zoteroTarget, zoteroMatch,
    mergeDav, parseDavDocument, davSnapshot,
    csv(rows, lang) {
      records = rows; text = messages[lang]; let csv;
      downloadFile = (_, data) => { csv = data; }; exportCsv(); return csv;
    }
  };
`));
const grid = (...domains) => domains.reduce((rows, xs) => rows.flatMap(row => xs.map(x => [...row, x])), [[]]);
const bits = [false, true];
const ids = rows => Array.from(rows, row => row.key);
const link = 'https://journal.example/article/1';
const doi = '10.5555/demo';
const key = `doi:${doi}`;
const article = { citation_title: 'Example study', citation_doi: doi };
const midnight = new Date(2024, 2, 1).getTime(); // local, deliberately not UTC
const iso = ms => new Date(ms).toISOString();

function open({ url = link, meta = {}, store = new Map(), tab = {}, type = 'navigate', now = midnight } = {}) {
  const events = new Map(), reads = [], writes = [], location = new URL(url);
  const listen = (name, fn) => events.set(name, fn);
  const tags = () => Object.entries(meta).map(([name, content]) => ({ localName: 'meta', name, content,
    getAttribute: k => ({ name, content })[k] }));
  const document = { title: 'Page', body: { innerText: '' }, head: { get children() { return tags(); } },
    wasDiscarded: type === 'discard', addEventListener: listen,
    querySelector: () => null, querySelectorAll: s => s === 'meta' ? tags() : [] };
  const api = script.runInNewContext({ URL, document, location, window: { addEventListener: listen },
    performance: { getEntriesByType: () => [{ type: document.wasDiscarded ? 'navigate' : type }] },
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    },
    setTimeout(fn, ms) { listen(ms, fn); return ms; }, clearTimeout: ms => events.delete(ms),
    GM_addValueChangeListener: listen, GM_getTab: cb => cb(structuredClone(tab)),
    GM_saveTab: value => Object.assign(tab, structuredClone(value)),
    GM_getValue(k, fallback) { reads.push(k); return structuredClone(store.get(k) ?? fallback); },
    GM_setValue(k, v) { writes.push(k); store.set(k, structuredClone(v)); },
  });
  return { api, events, document, location, store, tab, reads, writes, tick: ms => { now += ms; } };
}
const { api } = open();
const { STORAGE_KEY, REVISION_KEY, LANGUAGE_KEY, THEME_KEY, AUTO_OPEN_KEY } = api;

test('route gate: exclusions beat citations; unrelated and library pages consume no visits', async () => {
  const meta = {}, page = open({ meta });
  for (const [host, path, cited] of grid(['news.example', 'x.com', 'm.facebook.com', 'bsky.app'],
    ['/story', `/doi/${doi}`, '/search', '/article/1.pdf'], bits)) {
    page.location.href = `https://${host}${path}`;
    meta.citation_title = cited ? article.citation_title : '';
    const allowed = host === 'news.example' && (path.includes(doi) || (path === '/story' && cited));
    assert.equal(page.api.academicPage(), allowed, page.location.href);
    if (!allowed) await page.api.init();
    if (host !== 'news.example') assert.equal(page.api.extractPaper(), null);
  }
  assert.deepEqual(page.reads, []);
  assert.deepEqual(page.writes, []);
  page.location.href = 'https://news.example/story';
  meta.citation_title = article.citation_title;
  page.document.body.innerText = `See https://doi.org/${doi}`;
  assert.equal(page.api.extractPaper().doi, '');
  for (const url of [api.LIBRARY_URL, api.DAV_SETUP_URL]) {
    const p = open({ url, meta: article });
    assert.ok(p.api.libraryMode);
    await p.api.trackCurrentPage();
    assert.deepEqual([p.tab, p.reads, p.writes], [{}, [], []]);
  }
});

test('visit ledger: verification, activation across midnight, reload, discard, back and new tab', async () => {
  for (const [type, tomorrow, mirror] of grid(['navigate', 'reload', 'discard', 'back_forward'], bits, bits)) {
    const start = midnight - 60000, next = midnight + (tomorrow ? 30000 : -30000);
    const meta = { ...article }, p = open({ url: `https://journal.example/doi/${doi}`, meta, now: start });
    p.api.listenForHistory();
    p.document.title = 'Just a moment...';
    await p.api.trackCurrentPage();
    assert.deepEqual([p.tab, p.writes], [{}, []]);
    p.document.title = article.citation_title;
    await p.api.trackCurrentPage();
    p.tick(next - start);
    meta.citation_accepted = '2024-02-29';
    p.events.get(mirror ? 'pageshow' : 'focus')();
    p.events.get(0)();
    await new Promise(resolve => setImmediate(resolve));
    const [first] = p.store.get(STORAGE_KEY);
    assert.deepEqual([first.acceptedDate, first.visitCount, first.lastSeenAt], ['2024-02-29', 1, iso(start)]);
    first.title = 'journal.example'; // pre-verification legacy row
    const url = mirror ? 'https://archive.example/other' : p.location.href;
    const q = open({ url, type, now: next, store: p.store, tab: type === 'navigate' ? {} : p.tab,
      meta: { ...meta, citation_doi: `https://doi.org/${doi.toUpperCase()}` } });
    await q.api.trackCurrentPage();
    const writes = q.writes.length;
    await q.api.trackCurrentPage();
    const times = tomorrow || type === 'navigate' ? [iso(start), iso(next)] : [iso(start)];
    const rows = q.store.get(STORAGE_KEY), [row] = rows;
    assert.deepEqual([ids(rows), q.api.pin, row.title, row.firstSeenAt, row.lastSeenAt, row.visitCount, row.openTimes, q.writes.length],
      [[key], key, article.citation_title, times[0], times.at(-1), times.length, times, writes], `${type} ${tomorrow} ${mirror}`);
  }
});

test('delayed DOI is equivalent to immediate DOI, even when another site already saved it', async () => {
  for (const [existing, delayed] of grid(bits, bits)) {
    const store = new Map(), meta = { citation_title: article.citation_title };
    if (existing) await open({ store, url: 'https://archive.example/other', meta: article, now: midnight - 1 }).api.trackCurrentPage();
    const p = open({ store, meta });
    if (delayed) await p.api.trackCurrentPage();
    meta.citation_doi = doi;
    await p.api.trackCurrentPage();
    const times = existing ? [iso(midnight - 1), iso(midnight)] : [iso(midnight)];
    const rows = store.get(STORAGE_KEY);
    assert.deepEqual([ids(rows), p.api.pin, rows[0].openTimes, rows[0].visitCount], [[key], key, times, times.length],
      `existing=${existing} delayed=${delayed}`);
  }
});

test('the actual tracker preserves plus signs and balanced parentheses, even on a shared landing page', async () => {
  const store = new Map();
  for (const suffix of ['a+1', 'a+2', 'book(1)']) {
    const meta = { ...article, citation_doi: `https://doi.org/10.5555/${encodeURIComponent(suffix.toUpperCase())}` };
    const p = open({ meta, store });
    assert.equal(p.api.extractPaper().lookupDoi, `10.5555/${suffix}`);
    await p.api.trackCurrentPage();
    assert.equal(p.api.pin, `doi:10.5555/${suffix}`);
  }
  await open({ store, meta: { citation_title: 'Unknown paper' } }).api.trackCurrentPage();
  const rows = store.get(STORAGE_KEY);
  assert.deepEqual(ids(rows), ['doi:10.5555/a+1','doi:10.5555/a+2','doi:10.5555/book(1)',`url:${link}`]);
  assert.ok(rows.every(row => row.visitCount === 1));
  for (const value of ['10.5555/a@2', '10.5555/a/10.5555/b']) {
    assert.equal(open({ meta: { ...article, citation_doi: value } }).api.extractPaper().doi, '');
  }
  assert.equal(open({ meta: { ...article, citation_doi: 'See 10.5555/a+1.' } }).api.extractPaper().lookupDoi, '');
});

test('an unsuccessful first write leaves neither a provisional row nor a claimed visit', async () => {
  const store = new Map(), p = open({ meta: article, store });
  let fail = true;
  store.set = function(k,v) {
    if (fail && k === STORAGE_KEY) { fail = false; throw new Error('quota'); }
    return Map.prototype.set.call(this,k,v);
  };
  await p.api.trackCurrentPage();
  assert.deepEqual([p.api.pin, p.api.rows.length, p.tab, store.has(STORAGE_KEY)], [undefined,0,{},false]);
  await Promise.all([p.api.trackCurrentPage(),p.api.trackCurrentPage()]);
  assert.equal(p.api.pin, key);
  assert.deepEqual(store.get(STORAGE_KEY)[0].openTimes, [iso(midnight)]);
});

test('writers rebase without a revision notification and clear refuses a changed confirmation set', async () => {
  const store = new Map([[REVISION_KEY,'same']]);
  const left = open({store,meta:article}), right = open({store,meta:{...article,citation_doi:'10.5555/b'}});
  left.api.loadRecords(); right.api.loadRecords();
  await Promise.all([left.api.trackCurrentPage(),right.api.trackCurrentPage()]);
  assert.equal(store.get(STORAGE_KEY).length,2);
  const expected = new Set(ids(store.get(STORAGE_KEY)));
  const latest = {key:'third',lastSeenAt:iso(midnight+2)};
  store.get(STORAGE_KEY).push(latest);
  await assert.rejects(right.api.removePapers(null,expected),/changed/);
  await Promise.all([left.api.removePapers(key),right.api.removePapers('doi:10.5555/b')]);
  assert.deepEqual(store.get(STORAGE_KEY),[latest]);
});

test('shared snapshots: live, missed and legacy updates converge without echoes or resurrection', async () => {
  for (const signal of ['live', 'missed', 'legacy']) {
    const p = open({ meta: article });
    p.api.listenForHistory();
    await p.api.trackCurrentPage();
    const [row] = p.store.get(STORAGE_KEY), other = { key: 'other' };
    const listener = p.events.get(STORAGE_KEY);
    listener(STORAGE_KEY, null, [], false);
    assert.equal(p.api.pin, key);
    const updates = [[row, other], [{ ...row, journal: 'Corrected' }, other], [other], [], [row]];
    p.writes.length = 0;
    for (const [i, rows] of updates.entries()) {
      p.store.set(STORAGE_KEY, rows);
      if (signal === 'legacy') p.store.delete(REVISION_KEY);
      else p.store.set(REVISION_KEY, `revision-${i}`);
      if (signal === 'live') listener(STORAGE_KEY, null, structuredClone(rows), true);
      else p.api.catchUp();
      assert.deepEqual(structuredClone(p.api.rows), rows);
      assert.equal(p.api.pin, ids(rows).includes(key) ? key : undefined);
      p.api.catchUp();
      p.reads.length = 0;
      p.api.catchUp();
      assert.equal(p.reads.includes(STORAGE_KEY), signal === 'legacy');
      if (!p.api.pin) await p.api.trackCurrentPage();
      assert.deepEqual(p.writes, []);
    }
    // An unrelated write missed by the listener must survive a single-paper deletion.
    p.store.set(STORAGE_KEY, [row, other]);
    p.store.set(REVISION_KEY, 'last');
    await p.api.removePapers(key);
    await p.api.trackCurrentPage();
    assert.deepEqual(p.store.get(STORAGE_KEY), [other]);
    await p.api.removePapers();
    assert.deepEqual(p.store.get(STORAGE_KEY), []);
  }
});

const stages = [
  ['receivedDate', 'Received', '收稿日期'], ['revisedDate', 'Received in revised form', '修回日期'],
  ['acceptedDate', 'Accepted', '接受日期'], ['availableOnlineDate', 'First published online', '在线发表'],
  ['versionOfRecordDate', 'Version of Record', '正式版本'], ['publishedDate', 'Published', '出版日期'],
];
const day = n => iso(Date.UTC(2024, 1, 28 + n)).slice(0, 10);

test('each label owns its adjacent date; gaps use consecutive visible milestones, not the issue date', () => {
  for (const [mask, lang, reverse] of grid(Array.from({ length: 64 }, (_, i) => i), [1, 2], bits)) {
    const indexes = stages.map((_, i) => i).filter(i => mask & (1 << i));
    const row = Object.fromEntries(indexes.map(i => [stages[i][0], day(i)]));
    const parts = indexes.map(i => `${stages[i][lang]}: ${lang === 1 ? day(i) : day(i).replace('-', '年').replace('-', '月') + '日'}`);
    if (row.revisedDate) parts.push('Revision received 28 Feb. 2024');
    const line = (reverse ? parts.reverse() : parts).join('; ');
    assert.deepEqual({ ...api.historyDates(line) }, row, line);
    const visible = indexes.filter(i => i !== 5 || !(row.availableOnlineDate || row.versionOfRecordDate));
    assert.deepEqual(Array.from(api.timelineEntries(row), e => [e.field, e.date, e.gap]),
      visible.map((i, j) => [stages[i][0], day(i), j ? i - visible[j - 1] : null]), line);
  }
});

test('collapsed dates: accept matching article or chapter only; never import reference dates', () => {
  for (const [kind, sameDoi, samePii] of grid(['article', 'chapter'], bits, bits)) {
    const p = open({ url: `https://www.sciencedirect.com/science/${kind}/pii/DEMO`, meta: article });
    const data = { [kind]: { doi: sameDoi ? doi : doi + '-2', pii: samePii ? 'DEMO' : 'OTHER',
      articleHistory: `Accepted ${day(2)}`, references: [{ history: `Received ${day(0)}` }] } };
    const query = p.document.querySelectorAll;
    p.document.querySelectorAll = s => s.includes('application/json') ? [{ textContent: JSON.stringify(data) }] : query(s);
    const row = p.api.extractPaper();
    assert.deepEqual([row.receivedDate, row.acceptedDate], ['', sameDoi && samePii ? day(2) : '']);
  }
});

test('date corrections never lose full precision or roll back a lone revision', () => {
  for (const [[field], before, after] of grid(stages, ['', '2023', day(1)], ['', '2024', '2024-02-31', day(0), day(2)])) {
    const row = { [field]: before }, update = { [field]: after };
    const full = after === day(0) || after === day(2);
    const rollback = field === 'revisedDate' && before === day(1) && after === day(0);
    const expected = (full && !rollback) || (after === '2024' && before !== day(1)) ? after : before;
    const corrected = { ...row, ...api.dateUpdates(row, update) };
    assert.deepEqual(corrected, { [field]: expected });
    assert.deepEqual({ ...api.dateUpdates(corrected, update) }, {});
  }
});

test('receipt-to-acceptance and both CSV locales agree with calendar indexes, including zero and unknown', () => {
  const known = [0, 1, 2, 10, 11, 12, 248, 249, 250];
  const domain = [...known, null, '2024', '2024-02', '2023-02-29', '2024-02-31'];
  const date = x => known.includes(x) ? day(x) : x;
  const rows = [], cells = [];
  for (const [a, b] of grid(domain, domain)) {
    const row = { receivedDate: date(a), acceptedDate: date(b), revisedDate: day(7), publishedDate: day(99) };
    const days = known.includes(a) && known.includes(b) && a <= b ? b - a : null;
    assert.equal(api.processingDays(row), days, `${a} to ${b}`);
    rows.push(row); cells.push(`"${days ?? ''}"`);
  }
  const csv = open().api.csv;
  for (const lang of ['en', 'zh']) assert.deepEqual(csv(rows, lang).split('\r\n').slice(1).map(r => r.split(',')[17]), cells);
});

test('sort then group is a stable partition of unpinned papers, independent of storage order', () => {
  const rows = [0, 1, 2, 3, 4].map(i => Object.freeze({ key: String(i), lastSeenAt: day(i), visitCount: [3, 1, 2, 2, 1][i],
    journal: ['J10', 'J2', '', 'J2', ''][i], publisher: ['A', 'B', 'A', '', 'B'][i],
    publishedDate: ['2020', '2021-09', '', '2020', ''][i], receivedDate: day(0), acceptedDate: [day(2), day(0), '', day(2), '2023'][i] }));
  // Equal-rank buckets in ascending order. Ties always use recency; blanks always go last.
  const orders = { recent: ['0', '1', '2', '3', '4'], count: ['41', '32', '0'], journal: ['31', '0'], processing: ['1', '30'] };
  const groups = { none: ['01234'], year: ['1', '03', '24'], journal: ['13', '0', '24'], publisher: ['02', '14', '3'] };
  for (const [sort, desc, group, pin, input] of grid(Object.keys(orders), [0, 1], Object.keys(groups),
    [undefined, ...ids(rows)], [rows, [...rows].reverse()])) {
    const sections = api.historySections(Object.freeze(input), pin, sort, desc ? 'desc' : 'asc', group);
    const buckets = desc ? [...orders[sort]].reverse() : orders[sort];
    const missing = sort === 'journal' || sort === 'processing' ? '42' : '';
    const order = (buckets.join('') + missing).split('').filter(i => i !== pin);
    const expected = groups[group].map(g => order.filter(i => g.includes(i))).filter(g => g.length);
    if (pin != null) expected.unshift([pin]);
    assert.deepEqual(Array.from(sections, s => ids(s.rows)), expected, `${sort} ${desc} ${group} ${pin}`);
    assert.deepEqual(Array.from(sections, s => !!s.pinned), expected.map((_, i) => !i && pin != null));
  }
});

test('venue identity is field-specific; renames clear stale sites and links require explicit web evidence', () => {
  for (const [field, label, url] of grid(['journal', 'publisher'], ['', 'old   venue', 'New venue'], ['', 'https://new.example/'])) {
    const prop = field + 'Url', old = { [field]: 'Old Venue', [prop]: 'https://old.example/' };
    const next = { ...old, ...api.venueUpdates(old, { [field]: label, [prop]: url }) };
    assert.equal(next[prop], label && url || (label === 'New venue' ? '' : old[prop]));
    const others = [{ journal: 'OLD VENUE' }, { publisher: 'Old Venue' }, { [field]: 'Old Venue 2' }];
    assert.deepEqual(api.venuePapers(others, field, ' old  venue '), [others[field === 'journal' ? 0 : 1]]);
  }
  for (const bad of ['javascript:void(0)', 'data:,demo', '#here', 'Venue']) {
    assert.equal(api.venueLink(bad), '');
    assert.equal(api.paperHref({ link: bad }), '');
    assert.equal(api.paperHref({ doi, link: bad }), `https://doi.org/${doi}`);
  }
});

test('metadata disclosure is scoped, visible, non-form and at most once per visit', () => {
  for (const [hidden, form, scoped, complete] of grid(bits, bits, bits, bits)) {
    const p = open(); let clicks = 0;
    p.document.hidden = hidden;
    p.document.querySelectorAll = () => [{ textContent: 'Show more', form, querySelector: () => null,
      getAttribute: () => null, matches: () => false, closest: s => scoped && s.includes('.article-history'), click() { clicks++; } }];
    const row = complete ? Object.fromEntries(stages.map(([field]) => [field, day(0)])) : {};
    p.api.revealMetadata(row, 0); p.api.revealMetadata(row, 0);
    assert.equal(clicks, Number(!hidden && !form && scoped && !complete));
  }
});

test('panel and single compact launcher clamp idempotently within the available viewport', () => {
  for (const [w, h, x, y] of grid([280, 355, 356, 390, 695, 696, 1440], [300, 431, 432, 800],
    [-1, 8, 51, 52, 319, 320, 455, 3000], [-1, 8, 340, 3000])) {
    const size = Object.freeze({ width: x, height: y }), f = api.panelFrame(w, h, size);
    assert.ok(f.width >= Math.min(320, w - 36) && f.width <= w - 36);
    assert.ok(f.height >= Math.min(340, h - 92) && f.height <= h - 92);
    if (x >= 320 && x <= w - 36) assert.equal(f.width, x);
    if (y >= 340 && y <= h - 92) assert.equal(f.height, y);
    assert.deepEqual(api.panelFrame(w, h, f), f);
    const pos = api.launcherPosition(w, h, { x, y });
    assert.ok(pos.x >= 6 && pos.x + 32 <= w - 6 && pos.y >= 6 && pos.y + 32 <= h - 6);
    if (x >= 6 && x <= w - 38) assert.equal(pos.x, x);
    if (y >= 6 && y <= h - 38) assert.equal(pos.y, y);
    assert.deepEqual(api.launcherPosition(w, h, pos), pos);
  }
});

test('only primary drags beyond tap slop move; cancel restores and keyboard clicks survive', () => {
  for (const [dx, dy, end] of grid([-5, -3, 0, 4], [0, 2, 3], ['pointerup', 'pointercancel', 'lostpointercapture'])) {
    const events = {}; let offset = null, suppressed = 0;
    api.onPanelDrag({ addEventListener: (k, fn) => { events[k] = fn; }, setPointerCapture() {} },
      () => ({ update: (x, y) => { offset = [x, y]; }, cancel: () => { offset = null; } }));
    const send = (type, clientX, clientY, pointerId = 1) => events[type]({ type, clientX, clientY, pointerId, button: 0, isPrimary: true });
    send('pointerdown', 0, 0); send('pointermove', 30, 0, 2); send('pointermove', dx, dy); send(end, dx, dy);
    const moved = dx * dx + dy * dy >= 16;
    assert.deepEqual(offset, moved && end === 'pointerup' ? [dx, dy] : null);
    for (const detail of [0, 1]) {
      events.click({ detail, preventDefault() { suppressed++; }, stopImmediatePropagation() {} });
      assert.equal(suppressed, moved ? detail : 0);
    }
  }
});

test('preference overrides are independent; WebDAV shares only three settings and resolves each clock separately', () => {
  const { api, store } = open();
  store.set('paperTrail.panelMode', 'sidebar'); store.set('paperTrail.zoteroScope', 'groups');
  const settings = [LANGUAGE_KEY, THEME_KEY, AUTO_OPEN_KEY];
  const config = (values, times) => Object.fromEntries(settings.map((k, i) => [k, { value: values[i], at: times[i] }]));
  for (const [lang, theme, auto, zh, dark] of grid(['auto', 'en', 'zh'], ['auto', 'light', 'dark'], bits, bits, bits)) {
    const values = [lang, theme, auto];
    settings.forEach((k, i) => store.set(k, values[i]));
    assert.equal(api.resolveLanguage(api.readLanguage(), zh ? 'zh-Hant' : 'en-GB'), lang === 'auto' ? (zh ? 'zh' : 'en') : lang);
    assert.equal(api.resolveTheme(api.readTheme(), dark), theme === 'auto' ? (dark ? 'dark' : 'light') : theme);
    assert.equal(api.readAutoOpen(), auto);
    const local = api.davSnapshot({ clocks: { [THEME_KEY]: 2 }, deleted: {}, edits: {}, cleared: 0 });
    assert.deepEqual(structuredClone(local.preferences), config(values, [0, 2, 0]));
    const remote = config(['zh', 'auto', !auto], [0, 1, 1]);
    const merged = api.mergeDav(local, { ...local, preferences: remote });
    assert.deepEqual(structuredClone(merged.preferences), config(['zh', theme, !auto], [0, 2, 1]));
  }
});

test('Zotero: exact DOI outranks URL, conflicts veto it, queries omit URL parameters', () => {
  const url = `${link}?id=7&via=test&utm_source=demo#part`;
  const target = api.zoteroTarget({ doi, link: url });
  assert.deepEqual([...target.queries], [doi, 'journal.example/article/1']);
  const item = (key, data) => ({ key, data: { itemType: 'journalArticle', ...data } });
  const same = 'http://journal.example/article/1/?source=ref&id=7';
  const candidates = [{ url: `${link}?id=8` }, { url: same }, { extra: `DOI: ${doi}` },
    { DOI: `https://doi.org/${doi.toUpperCase()}`, url: same }];
  for (const [a, b] of grid([0, 1, 2, 3], [0, 1, 2, 3])) {
    const result = api.zoteroMatch([item('DEMO2345', candidates[a]), item('DEMO6789', candidates[b])], target);
    const winner = b > a ? 'DEMO6789' : 'DEMO2345';
    assert.equal(result.href, a || b ? `zotero://select/library/items/${winner}` : '');
  }
  for (const [DOI, props] of grid([doi, doi + '-2', doi + ')', `See ${doi}`], [{}, { deleted: true },
    { itemType: 'note' }, { itemType: 'attachment' }, { itemType: 'annotation' }, { parentItem: 'DEMO6789' }])) {
    const result = api.zoteroMatch([item('DEMO2345', { DOI, url: same, ...props })], target);
    assert.equal(!!result.href, DOI === doi && !Object.keys(props).length);
  }
  for (const [group, id] of grid(['', '7', '8', '7/8'], ['DEMO2345', '../other', 'BAD KEY!'])) {
    const candidate = { ...item(id, { DOI: doi }), library: { type: 'group', id: 7 } };
    const expected = group === '7' && id === 'DEMO2345' ? `zotero://select/groups/7/items/${id}` : '';
    assert.equal(api.zoteroMatch([candidate], target, group).href, expected);
  }
});

const stamps = [0, 1, 2].map(i => `${day(i)}T12:00:00.000Z`);
function paper(openTimes, unknown = 0, id = doi) {
  return { key: id ? `doi:${id}` : `url:${link}`, doi: id, link: id || link, sourceUrls: [link], title: 'Study',
    openTimes, visitCount: openTimes.length + unknown, firstSeenAt: openTimes[0], lastSeenAt: openTimes.at(-1) };
}
const doc = (papers, extra = {}) => ({ format: 'paper-trail/1', papers, edits: {}, preferences: {}, cleared: 0, deleted: {}, ...extra });
const ledger = row => [row.key, row.firstSeenAt, row.lastSeenAt, [...row.openTimes], row.visitCount];

test('known visit timeline preserves multiplicity and precision without inventing legacy times', () => {
  for (const [a, b, c] of grid([0, 1, 2], [0, 1, 2], [0, 1, 2])) {
    const first = day(0), last = stamps[2];
    const row = { firstSeenAt: first, lastSeenAt: last, visitCount: 10, openTimes: [null, true, '2024-02-30', '2024',
      ...Array(b).fill(`${day(1)}T17:30:00+05:30`), ...Array(c).fill(last), ...Array(a).fill(first)] };
    const before = structuredClone(row);
    assert.deepEqual([...api.visitTimeline(row)], [...Array(c || 1).fill(last), ...Array(b).fill(stamps[1]), ...Array(a || 1).fill(first)]);
    assert.deepEqual(row, before);
  }
});

test('WebDAV visit union is pointwise maximum, including legacy remainder, in either order and on replay', () => {
  const counts = grid([0, 1, 2], [0, 1], [0, 1], [0, 3]).filter(([a, b, c]) => a + b + c);
  const from = xs => paper(stamps.flatMap((s, i) => Array(xs[i]).fill(s)), xs[3]);
  for (const [a, b] of grid(counts, counts)) {
    const left = doc([from(a)]), right = doc([from(b)]);
    const expected = ledger(from(a.map((n, i) => Math.max(n, b[i]))));
    const merged = api.mergeDav(left, right);
    for (const result of [merged, api.mergeDav(right, left), api.mergeDav(merged, right)]) {
      assert.deepEqual(Array.from(result.papers, ledger), [expected], `counts: ${a} / ${b}`);
    }
  }
});

test('WebDAV DOI upgrade requires an unambiguous URL and tombstones cut visits inclusively', () => {
  for (const [conflict, reverse] of grid(bits, bits)) {
    const sides = [doc([paper([stamps[0]], 0, '')]), doc([paper([stamps[1]])])];
    if (conflict) sides[1].papers.push(paper([stamps[2]], 0, doi + '-2'));
    const result = api.mergeDav(...(reverse ? sides.reverse() : sides));
    if (conflict) assert.deepEqual(ids(result.papers), [key + '-2', key, `url:${link}`]);
    else assert.deepEqual(Array.from(result.papers, ledger), [ledger(paper(stamps.slice(0, 2)))]);
    api.parseDavDocument(JSON.stringify(result));
    // Deleting this DOI also retires its URL-only predecessor, not a different DOI on that URL.
    const cutoff = Date.parse(stamps[2]);
    const deleted = { [key]: cutoff, [`alias:url:${link}`]: cutoff };
    const after = api.mergeDav(doc([], { deleted }), result);
    assert.deepEqual(ids(after.papers), conflict ? [key + '-2'] : []);
  }
  for (const [clear, remove] of grid([-1, 0, 1, 2], [-1, 0, 1, 2])) {
    const at = i => i < 0 ? 0 : Date.parse(stamps[i]);
    const markers = doc([], { cleared: at(clear), deleted: { [key]: at(remove) } });
    const original = doc([paper(stamps)]), remaining = stamps.slice(Math.max(clear, remove) + 1);
    const merged = api.mergeDav(original, markers);
    for (const result of [merged, api.mergeDav(merged, original)]) {
      assert.deepEqual(Array.from(result.papers, ledger), remaining.length ? [ledger(paper(remaining))] : []);
    }
  }
});

test('local and WebDAV retention both keep the latest 5,000 by instant, not by timestamp spelling', async () => {
  for (const oldest of ['2024-01-01T00:00:00.000Z', '2024-01-01T05:30:00+05:30']) {
    const rows = Array.from({ length: 5001 }, (_, i) => {
      const k = i * 2 % 5001;
      const time = k ? iso(Date.UTC(2024, 0, 1, 0, 0, k)) : oldest;
      return { ...paper([time], 0, `${doi}-${k}`), sourceUrls: [`${link}/${k}`] };
    });
    const expected = Array.from({ length: 5000 }, (_, i) => `${key}-${5000 - i}`);
    const p = open({ store: new Map([[STORAGE_KEY, rows]]) });
    p.api.loadRecords(); await p.api.saveRecords();
    const merged = api.mergeDav(doc(rows.slice(0, 2500)), doc(rows.slice(2500)));
    for (const [side, kept] of [['WebDAV', merged.papers], ['local', p.store.get(STORAGE_KEY)]]) {
      assert.equal(kept.length, 5000);
      assert.ok(!ids(kept).includes(`${key}-0`), `${side} retained the oldest instant ${oldest}`);
      kept.forEach((r, i) => assert.equal(r.key, expected[i], `${side} rank ${i} with oldest ${oldest}`));
    }
  }
});
