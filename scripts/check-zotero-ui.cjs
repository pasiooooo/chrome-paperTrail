// The settings page must not conflate a working local API with a saved paper.
// All GM calls are simulated. These tests never access the running Zotero client.
const { JSDOM } = require('jsdom');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const source = readFileSync('paperTrail.user.js', 'utf8');
const library = 'https://github.com/robots.txt#paper-trail-library';
const types = [{itemType: 'journalArticle'}];

function page(t, url, locale, scope = 'personal') {
  const w = new JSDOM('<title>Demo</title><body></body>', { url, runScripts:'outside-only', pretendToBeVisual:true }).window;
  t.after(() => w.close());
  const store = new Map([['paperTrail.language', locale], ['paperTrail.zoteroScope', scope]]);
  const requests = [];
  let root;
  const attach = w.Element.prototype.attachShadow;
  w.Element.prototype.attachShadow = function (options) { return root = attach.call(this, options); };
  w.Element.prototype.scrollIntoView = () => {};
  Object.assign(w, {
    GM_getValue: (key, fallback) => store.get(key) ?? fallback,
    GM_setValue: (key, value) => store.set(key, value),
    GM_xmlhttpRequest(options) {
      requests.push(options);
      return { abort() { options.aborted = true; options.onabort(); } };
    },
  });
  const api = w.eval(source.replace('init().catch(() => {});', `
    if (libraryMode) routeActive = false;
    else currentPaper = trackedRecord = { key: 'doi:10.5555/demo', doi: '10.5555/demo' };
    createWidget().openLibrary();
    return { get pending() { return zoteroCheck?.probe?.pending || zoteroCheck?.pending; } };
  `));
  const q = selector => root.querySelector(selector);
  const choose = (id, value) => {
    const control = q('#preference-' + id);
    control.value = value;
    control.dispatchEvent(new w.Event('change'));
  };
  const reply = async (response, status = 200) => {
    const pending = api.pending;
    requests.at(-1).onload({status, response});
    await pending;
  };
  return { q, requests, choose, reply, api };
}

test('library: show the connection, retry without a paper, translate and cancel when turned off', async t => {
  const {q, requests, choose, reply, api} = page(t, library, 'zh');
  const indicator = q('.zotero-indicator'), status = q('.zotero-status'), retry = status.querySelector('button');
  assert.equal(indicator.dataset.state, 'checking');
  assert.equal(retry.disabled, true);
  await reply(types);
  assert.equal(indicator.textContent, 'Zotero 已连接');
  indicator.click();
  assert.ok(q('.panel').classList.contains('settings-open'));
  assert.ok(!status.classList.contains('hidden'));
  assert.match(status.querySelector('[role="status"]').textContent, /已连接.*上次检测/);
  assert.ok(!retry.hidden && !retry.disabled);
  assert.equal(retry.textContent, '检测连接');
  retry.click(); await reply([], 403);
  assert.match(status.textContent, /访问受限.*本地 API/s);
  choose('language','en');
  assert.match(status.textContent, /access denied.*Advanced/s);
  retry.click(); await reply(types);
  assert.equal(indicator.textContent, 'Zotero connected');
  retry.click(); const stale = api.pending;
  choose('zotero','off');
  assert.ok(requests.at(-1).aborted);
  requests.at(-1).onload({status:200, response:types}); await stale;
  assert.equal(indicator.dataset.state, 'off');
  assert.ok(retry.hidden && retry.disabled);
  assert.equal(q('.zotero-link'), null);
  assert.equal(requests.length, 4);
  assert.ok(requests.every(o => o.url === 'http://127.0.0.1:23119/api/itemTypes'));
});

test('article: an exact match alone shows the red Z; no match is still connected', async t => {
  const {q, requests, choose, reply, api} = page(t, 'https://journal.example/article/demo', 'en', 'off');
  assert.equal(requests.length, 0);
  q('.zotero-indicator').click(); choose('zotero', 'personal');
  const retry = q('.zotero-status button');
  await reply([]);
  assert.equal(q('.zotero-indicator').dataset.state, 'connected');
  assert.match(q('#zotero-help').textContent, /no exact match/i);
  assert.equal(q('.zotero-link'), null);
  assert.equal(retry.textContent, 'Check now');
  retry.click(); await reply([{key:'ITEM2345',data:{itemType:'journalArticle', DOI:'10.5555/demo'}}]);
  assert.match(q('#zotero-help').textContent, /saved in Zotero/);
  assert.equal(q('.zotero-link').href, 'zotero://select/library/items/ITEM2345');
  retry.click(); requests.at(-1).onerror(); await api.pending;
  assert.equal(q('.zotero-indicator').dataset.state, 'unavailable');
  assert.equal(q('.zotero-link'), null);
  assert.match(q('#zotero-help').textContent, /Tampermonkey/);
  assert.equal(requests.length, 3);
});

test('on an article, test connection does not repeat the search or discard the last exact link', async t=>{
  const {q,requests,choose,reply}=page(t,'https://journal.example/article/demo','en','off');
  q('.zotero-indicator').click();choose('zotero','personal');
  await reply(JSON.stringify([{key:'ITEM2345',data:{itemType:'journalArticle',DOI:'10.5555/demo'}}]));
  const probe=q('.zotero-test');assert.ok(!probe.hidden);assert.equal(probe.textContent,'Test connection');
  for(const status of [403,200]) {
    probe.click();assert.equal(requests.at(-1).url,'http://127.0.0.1:23119/api/itemTypes');
    assert.ok(probe.disabled);await reply(JSON.stringify(types),status);
    assert.equal(q('.zotero-indicator').dataset.state,status===200?'connected':'denied');
    assert.match(q('#zotero-help').textContent,status===200?/saved in Zotero/:/Miscellaneous/);
    assert.equal(q('.zotero-link').href,'zotero://select/library/items/ITEM2345');
  }
  assert.equal(requests.length,3);choose('zotero','off');assert.ok(probe.hidden);assert.equal(q('.zotero-link'),null);
});
