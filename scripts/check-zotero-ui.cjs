// The settings page must not conflate a working local API with a saved paper.
// All GM calls are simulated. These tests never access the running Zotero client.
const { JSDOM } = require('jsdom');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const source = readFileSync('paperTrail.user.js', 'utf8');
const library = 'https://github.com/robots.txt#paper-trail-library';
const types = [{itemType: 'journalArticle'}];

function page(t, url, locale, scope = 'personal', rows = [], articleY) {
  const w = new JSDOM('<title>Demo</title><body></body>', { url, runScripts:'outside-only', pretendToBeVisual:true }).window;
  t.after(() => w.close());
  if (articleY != null) w.scrollY = articleY;
  if (url === library || url === library + '/webdav') {
    Object.defineProperty(w.document, 'contentType', {value:'text/plain'});
    w.document.body.innerHTML = '<pre>User-agent: *</pre>';
  }
  const store = new Map([['paperTrail.language', locale], ['paperTrail.zoteroScope', scope]]);
  if (rows.length) {
    store.set(source.match(/const STORAGE_KEY = '([^']+)'/)[1], structuredClone(rows));
    store.set('paperTrail.onlineLogos',false);
  }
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
    if (libraryMode) init();
    else {
      currentPaper = trackedRecord = { key: 'doi:10.5555/demo', doi: '10.5555/demo' };
      ${articleY == null ? 'createWidget().openLibrary();' : 'loadRecords(); createWidget().autoOpen();'}
    }
    return { widget, trackCurrentPage, get papers() { return records; },
      get pending() { return zoteroCheck?.probe?.pending || zoteroCheck?.pending; } };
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
  return { q, requests, choose, reply, api, root, w };
}

test('library: show the connection, retry without a paper, translate and cancel when turned off', async t => {
  const {q, requests, choose, reply, api} = page(t, library, 'zh');
  assert.equal(q('.panel').classList.contains('hidden'),false);
  assert.equal(q('.panel').getAttribute('role'),'main');
  const indicator = q('.zotero-indicator'), status = q('.zotero-status'), retry = status.querySelector('button');
  assert.equal(q('#zotero-setting input[type="file"]'), null);
  assert.equal(q('[data-action="zotero"]').textContent, '导出到 Zotero');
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
  assert.equal(q('.launcher .button').dataset.phase,'trace');
  assert.equal(retry.textContent, 'Check now');
  retry.click(); await reply([{key:'ITEM2345',data:{itemType:'journalArticle', DOI:'10.5555/demo'}}]);
  assert.match(q('#zotero-help').textContent, /saved in Zotero/);
  assert.equal(q('.zotero-link').href, 'zotero://select/library/items/ITEM2345');
  for (const failure of ['onerror', 'ontimeout']) {
    retry.click(); requests.at(-1)[failure](); await api.pending;
    assert.equal(q('.zotero-indicator').dataset.state, 'unavailable');
    assert.equal(q('.zotero-link'), null);
    assert.equal(q('.launcher .button').hasAttribute('data-match'), false);
    assert.equal(q('.launcher .button').dataset.phase,'trace');
    assert.match(q('#zotero-help').textContent, /Tampermonkey/);
  }
  assert.equal(requests.length, 4);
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

test('one quiet launcher keeps the shortcut and the header link only for a match',async t=>{
  const {q,root,w,choose,reply}=page(t,'https://journal.example/article/demo','zh');
  const indicator=q('.zotero-indicator'),launcher=q('.launcher .button');
  assert.equal(q('.launcher').children.length,1);assert.equal(q('[data-resize="corner"] svg'),null);
  assert.equal(root.querySelectorAll('.browse-controls select').length,4);
  for(const label of root.querySelectorAll('.browse-controls label')) assert.ok(label.title && label.querySelector('svg[aria-hidden=true]'));
  await reply([{key:'ITEM2345',data:{itemType:'journalArticle',DOI:'10.5555/demo'}}]);
  assert.equal(q('.zotero-link'),indicator);assert.equal(root.querySelectorAll('a[href^="zotero:"]').length,1);
  assert.equal(indicator.getAttribute('role'),null);assert.match(indicator.getAttribute('aria-label'),/打开对应条目/);
  assert.ok(indicator.querySelector('svg'));assert.equal(launcher.dataset.match,'matched');
  assert.equal(launcher.dataset.phase,'linked');
  const hits=[];indicator.addEventListener('click',e=>{e.preventDefault();hits.push(indicator.href)});
  launcher.dispatchEvent(new w.MouseEvent('click',{shiftKey:true}));
  launcher.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',shiftKey:true}));
  assert.deepEqual(hits,Array(2).fill('zotero://select/library/items/ITEM2345'));
  assert.equal(q('.panel').classList.contains('settings-open'),false);
  choose('zotero','off');assert.equal(launcher.hasAttribute('data-match'),false);assert.ok(!indicator.hasAttribute('href'));
  assert.equal(launcher.dataset.phase,'trace');
  assert.equal(indicator.getAttribute('role'),'button');indicator.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter'}));
  assert.ok(q('.panel').classList.contains('settings-open'));
});

test('Orbit Phase follows the first record and exact Zotero match, not panel visibility or metadata refresh', async t=>{
  const url='https://journal.example/doi/10.5555/demo';
  const article = rows => {
    const tab=page(t,url,'en','off',rows,0);
    tab.w.document.head.insertAdjacentHTML('beforeend', '<meta name="citation_title" content="Study"><meta name="citation_doi" content="10.5555/demo"><meta name="citation_author" content="Example Author">');
    return tab;
  };
  const {q,w,api,choose,reply,requests}=article([]);
  const icon=q('.launcher .button');
  assert.equal(icon.dataset.phase,'trace');
  await api.trackCurrentPage();
  assert.equal(icon.dataset.phase,'fresh');
  assert.match(icon.getAttribute('aria-description'),/first recorded/i);
  q('.close').click();
  w.document.head.insertAdjacentHTML('beforeend','<meta name="citation_journal_title" content="Example Journal">');
  await api.trackCurrentPage();
  assert.equal(api.papers[0].journal,'Example Journal');
  assert.equal(api.papers[0].visitCount,1);
  assert.equal('fresh' in api.papers[0],false);
  assert.equal(icon.dataset.phase,'fresh');
  assert.equal(requests.length,0);
  choose('zotero','personal');
  await reply([{key:'ITEM2345',data:{itemType:'journalArticle',DOI:'10.5555/demo'}}]);
  assert.equal(icon.dataset.phase,'linked');
  assert.equal(icon.getAttribute('aria-expanded'),'false');
  choose('zotero','off');
  assert.equal(icon.dataset.phase,'fresh');
  const again=article(structuredClone(api.papers));
  await again.api.trackCurrentPage();
  assert.equal(again.api.papers[0].visitCount,2);
  assert.equal(again.q('.button').dataset.phase,'trace');
  assert.equal(again.q('.button').getAttribute('aria-expanded'),'true');
});

test('author evidence and visit logs can be open together while navigating city links and returning',async t=>{
  const rows=['demo','other'].map((code,i)=>({key:`doi:10.5555/${code}`,doi:`10.5555/${code}`,title:'Paper '+i,
    visitCount:2,firstSeenAt:'2025-01-01T00:00:00Z',lastSeenAt:'2025-01-02T00:00:00Z',openTimes:['2025-01-01T00:00:00Z','2025-01-02T00:00:00Z'],
    authors:['Alex Sample'],authorDetails:[{name:'Alex Sample',orcid:'0000-0000-0000-001X',affiliations:
      (i?['Physics Laboratory']:['Test Laboratory','Geology Laboratory']).map(s=>`${s}, River University, London, UK`)}]}));
  const {q,w,root}=page(t,'https://journal.example/article/demo','en','off',rows);
  q('.author-button').click();
  const sources=q('.unit-evidence');assert.ok(sources);sources.open=true;sources.dispatchEvent(new w.Event('toggle'));
  assert.equal(sources.querySelectorAll('p').length,2);assert.match(sources.textContent,/Test Laboratory/);assert.match(sources.textContent,/Geology Laboratory/);
  const log=q('details.visit-log');log.open=true;
  assert.equal(root.querySelectorAll('[data-kind=country] .city-icon').length,0);
  q('[data-kind=city] .city-icon svg').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  assert.equal(q('.venue-summary h2').textContent,'London');assert.ok(q('.venue-summary .city-icon svg'));
  q('.author-back').click();assert.ok(q('.unit-evidence').open);assert.ok(q('details.visit-log').open);
  assert.equal(root.activeElement.dataset.kind,'city');
});

test('address labels are not city links; state and province icons navigate and restore focus', t=>{
  const rows=['Pennsylvania State University, University Park, PA 16802, USA',
    'Example University, 湖北省武汉市 430000, 中国'].map((line,i)=>({
    key:'paper'+i,title:'Example '+i,authors:['Author '+i],authorDetails:[{name:'Author '+i,affiliations:[line]}],
    visitCount:1,firstSeenAt:'2026-01-02T00:00:00Z',lastSeenAt:'2026-01-02T00:00:00Z',
  }));
  for (const locale of ['zh','en']) {
    const {q,w,root}=page(t,'https://journal.example/article/demo',locale,'off',rows);
    q('.author-button').click();
    assert.equal(q('.unit-address .address-note').textContent,'University Park');
    assert.equal(q('.unit-address [data-kind=city]'),null);
    const region=q('.unit-address [data-kind=region]');
    assert.equal(region.textContent,locale==='zh'?'宾夕法尼亚州':'Pennsylvania');
    region.querySelector('.region-icon svg[aria-hidden=true]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
    assert.ok(q('.venue-summary h2 .region-icon svg'));
    assert.equal(q('.venue-summary h2').textContent,region.textContent);
    q('.author-back').click();assert.equal(root.activeElement.dataset.kind,'region');
    q('.author-back').click();root.querySelectorAll('.author-button')[1].click();
    assert.equal(q('.unit-address [data-kind=region]').textContent,locale==='zh'?'湖北省':'Hubei');
    assert.ok(q('.unit-address [data-kind=city] .city-icon'));
    assert.equal(q('.unit-address [data-kind=country] .region-icon'),null);
    q('.unit-address [data-kind=city]').click();
    assert.ok(q('.venue-summary h2 .city-icon'));
    assert.ok(q('.venue-summary [data-kind=region] .region-icon'));
  }
});

const catalogRows = ['Toronto, Canada','Vancouver, BC, Canada','Springfield, IL, USA','Springfield, MA, USA',''].map((site,i)=>({
  key:`paper:${i}`,title:`Study ${i}`,authors:[i<2?'Demo Scholar':`Example ${i}`],visitCount:1,
  firstSeenAt:'2026-01-01T00:00:00Z',lastSeenAt:`2026-01-0${i+1}T00:00:00Z`,
  authorDetails:[{name:i<2?'Demo Scholar':`Example ${i}`,orcid:i<2?'0000-0000-0000-001X':'',
    affiliations:site?[`River University, ${site}`]:[]}],
}));

test('library: independent grouping, paper counts, localization and focus on the exact occurrence', t=>{
  const {q,w,root,choose,requests}=page(t,library,'en','off',catalogRows);
  const group = value => {
    const control=q('.index-group'); control.value=value; control.dispatchEvent(new w.Event('change'));
    assert.equal(control.value,value);
  };
  q('[data-pane=author]').click();
  assert.deepEqual(Array.from(q('.index-group').options,o=>o.value),['none','institution','country','region','city']);
  group('institution');
  assert.equal(q('.view-count').textContent,'4');
  assert.equal(root.querySelectorAll('.catalog-heading').length,3);
  assert.equal(q('.catalog-row .catalog-count').textContent,'2');
  group('country');
  assert.ok(q('.catalog-heading [data-country=CA] .country-flag svg'));
  group('city');
  assert.equal(root.querySelectorAll('.catalog-row').length,5);
  assert.equal(q('.view-count').textContent,'4');
  const target=q('.catalog-row [data-section$=vancouver]');
  assert.equal(target.parentElement.querySelector('.catalog-count').textContent,'1');
  q('.list').scrollTop=80; target.click();
  assert.equal(root.querySelectorAll('.record').length,2);
  assert.ok(q('.unit-address .country-flag svg'));
  q('.author-back').click();
  assert.equal(root.activeElement.dataset.section,target.dataset.section);
  assert.equal(q('.list').scrollTop,80);
  q('[data-pane=institution]').click();
  assert.equal(q('.index-group').value,'none');
  assert.equal(q('.index-group [value=institution]'),null);
  group('region');
  assert.equal(root.querySelectorAll('.catalog-heading .region-icon').length,4);
  q('[data-pane=settings]').click(); choose('language','zh'); q('.settings-back').click();
  assert.equal(q('.index-group').value,'region');
  assert.match(q('.index-group').selectedOptions[0].textContent,/州/);
  q('[data-pane=author]').click(); assert.equal(q('.index-group').value,'city');
  q('[data-pane=journal]').click(); assert.ok(q('.index-group').parentElement.classList.contains('hidden'));
  assert.equal(requests.length,0);
});

test('library: disclosure, matching path and linked region detail stay separate', async t=>{
  const {q,w,root,requests}=page(t,library,'zh','off',catalogRows);
  q('[data-pane=location]').click();
  const ca = '.place-row [data-kind=country][data-country=CA]';
  const toggle = () => q(ca).parentElement.querySelector('.place-toggle');
  assert.equal(q(ca).textContent,'加拿大'); assert.ok(q(ca+' .country-flag svg path'));
  assert.equal(toggle().getAttribute('aria-expanded'),'true');
  toggle().focus(); toggle().click();
  assert.equal(root.activeElement,toggle());
  assert.equal(toggle().getAttribute('aria-expanded'),'false');
  assert.ok(root.getElementById(toggle().getAttribute('aria-controls')).hidden);
  assert.equal(q('[data-original=Toronto]'),null);
  const search = async value => {
    const field=q('.library-search input');field.value=value;field.dispatchEvent(new w.Event('input'));
    await new Promise(resolve=>w.setTimeout(resolve,130));
  };
  await search('Toronto');
  assert.deepEqual(Array.from(root.querySelectorAll('.place-row .venue-button'),b=>b.dataset.original),['Canada','Ontario','Toronto']);
  assert.equal(q('[data-original=Toronto]').parentElement.querySelector('.place-toggle'),null);
  q('[data-original=Ontario]').click(); assert.equal(root.querySelectorAll('.record').length,1);
  assert.equal(q('.venue-summary h2').textContent,'安大略省');
  q('.author-back').click(); assert.equal(q('.library-search input').value,'Toronto');
  assert.equal(root.activeElement.dataset.original,'Ontario');
  await search('');assert.equal(toggle().getAttribute('aria-expanded'),'false');
  q(ca).click(); assert.ok(q('.venue-summary h2 .country-flag svg')); assert.equal(root.querySelectorAll('.record').length,2);
  q('.author-back').click(); assert.equal(root.activeElement,q(ca));
  assert.equal(requests.length,0);
});

function readingPanel(t, y = 0) {
  const row = {...catalogRows[0], key:'doi:10.5555/demo', doi:'10.5555/demo'};
  const {q,w,api,requests} = page(t,'https://journal.example/article/demo','en','off',[row],y);
  const icon=q('.button'), panel=q('.panel');
  const scroll = offset => { w.scrollY=offset; w.dispatchEvent(new w.Event('scroll')); };
  const visible = expected => {
    assert.equal(!panel.classList.contains('hidden'),expected);
    assert.equal(icon.getAttribute('aria-expanded'),String(expected));
  };
  const pointer = (el, type, props={}) => el.dispatchEvent(Object.assign(new w.Event(type),
    {pointerType:'mouse',pointerId:1,isPrimary:true,button:0,buttons:0,clientX:1,clientY:1},props));
  const settle = () => new Promise(resolve=>w.setTimeout(resolve,240));
  return {q,w,api,requests,icon,panel,scroll,visible,pointer,settle};
}

test('article: only viewport scrolling hides the panel and returning restores the same detail without focus theft', t=>{
  const {q,w,api,scroll,visible,requests}=readingPanel(t);
  visible(true);
  q('.author-button').click(); assert.ok(q('.author-summary'));
  const field=w.document.createElement('input'); w.document.body.prepend(field); field.focus();
  q('.list').scrollTop=45; q('.list').dispatchEvent(new w.Event('scroll'));
  scroll(1); visible(true);
  scroll(120); visible(false); api.widget.autoOpen(); visible(false);
  scroll(10); visible(false); scroll(0); visible(true);
  assert.ok(q('.author-summary')); assert.equal(q('.list').scrollTop,45);
  assert.equal(w.document.activeElement,field);
  q('.close').click(); scroll(100); scroll(0); api.widget.autoOpen(); visible(false);
  assert.equal(requests.length,0);
});

test('article: restored reading position, explicit settings and disabled auto-open take precedence', t=>{
  const {q,w,icon,scroll,visible}=readingPanel(t,550);
  visible(false); scroll(0); visible(true);
  q('.settings-button').click(); scroll(90); visible(true);
  q('#preference-auto-open').click(); q('.settings-back').click();
  scroll(180); visible(true); icon.click(); scroll(0); visible(false);
  const lib=page(t,library,'zh','off',catalogRows);
  lib.w.scrollY=500; lib.w.dispatchEvent(new lib.w.Event('scroll'));
  assert.equal(lib.q('.button').getAttribute('aria-expanded'),'true');
  assert.equal(w.document.querySelectorAll('#paper-trail-widget').length,1);
});

test('article: mouse preview spans the launcher gap, closes on exit and becomes regular at the top or on click', async t=>{
  const {q,icon,panel,pointer,scroll,visible,settle,requests}=readingPanel(t,120);
  pointer(icon,'pointerenter'); await settle(); visible(true);
  pointer(icon,'pointerleave'); pointer(panel,'pointerenter'); await settle(); visible(true);
  pointer(panel,'pointerleave'); await settle(); visible(false);
  pointer(icon,'pointerenter'); await settle(); visible(true);
  pointer(icon,'pointerleave'); scroll(0); await settle(); visible(true);
  scroll(100); pointer(icon,'pointerenter'); await settle(); visible(true);
  icon.click(); pointer(icon,'pointerleave'); await settle(); visible(true);
  q('.close').click(); scroll(0); visible(false);
  assert.equal(requests.length,0);
});

test('article: touch, a brief pass, a drag or leaving the route cannot leave a preview behind', async t=>{
  const {icon,pointer,visible,settle,api}=readingPanel(t,200);
  pointer(icon,'pointerenter',{pointerType:'touch'}); await settle(); visible(false);
  pointer(icon,'pointerenter'); pointer(icon,'pointerleave'); await settle(); visible(false);
  icon.setPointerCapture=()=>{};
  pointer(icon,'pointerenter'); await settle(); visible(true);
  pointer(icon,'pointerdown',{buttons:1}); pointer(icon,'pointermove',{clientX:80,buttons:1});
  pointer(icon,'pointerup',{clientX:80}); visible(false);
  pointer(icon,'pointerenter'); api.widget.setAvailable(false); await settle(); visible(false);
});

// Run the shipped entry point (including document-start) with a controllable
// parser and frame queue. No timers, real storage or network are needed here.
async function startup(t, {url=library, type='text/plain', early=true, rows=[]}={}) {
  const w = new JSDOM('<title>Test</title><body><pre>User-agent: *</pre></body>',
    {url,runScripts:'outside-only',pretendToBeVisual:true}).window;
  t.after(()=>w.close());
  const doc=w.document;
  await new Promise(resolve=>w.addEventListener('load',resolve,{once:true}));
  const html=doc.documentElement;
  if (early) html.remove();
  let loading=early, root, next=0;
  Object.defineProperties(doc,{readyState:{get:()=>loading?'loading':'complete'},contentType:{value:type}});
  const stats={reads:0,writes:0,widgets:0}, frames=new Map();
  const attach=w.Element.prototype.attachShadow;
  w.Element.prototype.attachShadow=function(options){stats.widgets++;return root=attach.call(this,options);};
  w.Element.prototype.scrollIntoView=()=>{};
  const storage=source.match(/const STORAGE_KEY = '([^']+)'/)[1];
  Object.assign(w,{
    GM_getValue(key,fallback){
      if (key===storage) { stats.reads++; return structuredClone(rows); }
      if (key==='paperTrail.language') return 'en';
      if (key==='paperTrail.zoteroScope') return 'off';
      return fallback;
    },
    GM_setValue(){stats.writes++;},
    requestAnimationFrame(fn){frames.set(++next,fn);return next;},
    cancelAnimationFrame(id){frames.delete(id);},
  });
  w.eval(source);
  return {w,doc,stats,frames,q:s=>root?.querySelector(s),all:s=>Array.from(root.querySelectorAll(s)),
    async body(){doc.append(html);await Promise.resolve();},
    async finish(){loading=false;doc.dispatchEvent(new w.Event('DOMContentLoaded'));await Promise.resolve();
      w.dispatchEvent(new w.PageTransitionEvent('pageshow'));},
    flush(){
      for(let i=0;frames.size&&i<80;i++){
        const [id,callback]=frames.entries().next().value;frames.delete(id);callback();
      }
      assert.equal(frames.size,0);
    },
  };
}

test('library takes over a streaming text document once, before DOMContentLoaded, including late text',async t=>{
  assert.match(source,/^\/\/ @run-at\s+document-start$/m);
  const tab=await startup(t);
  assert.equal(tab.stats.reads,0);
  await tab.body();
  assert.ok(tab.q('.panel:not(.hidden) .empty'));
  assert.equal(tab.doc.querySelector('pre'),null);
  const host=tab.doc.getElementById('paper-trail-widget');
  const extra=tab.doc.createElement('pre');extra.textContent='Disallow: /';
  tab.doc.body.append(extra,'late text');await Promise.resolve();
  assert.deepEqual([...tab.doc.body.childNodes],[host]);
  tab.doc.documentElement.replaceChild(tab.doc.createElement('body'),tab.doc.body);
  await Promise.resolve();
  assert.equal(tab.doc.body.firstElementChild,host);
  await tab.finish();
  assert.deepEqual(tab.stats,{reads:1,writes:0,widgets:1});
  const later=tab.doc.createElement('pre');tab.doc.body.append(later);await Promise.resolve();
  assert.ok(later.isConnected,'parser observer disconnected');
  tab.w.dispatchEvent(new tab.w.PageTransitionEvent('pageshow',{persisted:true}));
  assert.equal(tab.stats.reads,2,'back/forward restore still checks history');
});

test('library accepts only its exact text routes; a failed read offers retry, never a writable empty list',async t=>{
  for(const options of [{url:'https://github.com/robots.txt'},{url:library+'/other'},{type:'text/html'}]){
    const tab=await startup(t,options);await tab.body();await tab.finish();
    assert.ok(tab.doc.querySelector('pre'));assert.deepEqual(tab.stats,{reads:0,writes:0,widgets:0});
  }
  const failed=await startup(t,{rows:{invalid:true},early:false});
  assert.ok(failed.doc.querySelector('[role=alert] button'));
  assert.equal(failed.doc.querySelector('pre'),null);
  assert.deepEqual(failed.stats,{reads:1,writes:0,widgets:0});
  const dav=await startup(t,{url:library+'/webdav',early:false,rows:catalogRows});
  assert.ok(dav.q('.settings-open #dav-setting'));assert.equal(dav.q('.record'),null);
  assert.equal(dav.stats.reads,1);dav.q('.settings-back').click();assert.equal(dav.all('.record').length,5);
});

test('library fills its first page in order, preserves pagination and cancels stale batches on navigation',async t=>{
  const rows=Array.from({length:91},(_,i)=>({...catalogRows[0],key:`paper-${i}`,title:`Article ${i}`,
    lastSeenAt:new Date(Date.UTC(2026,0,i+1)).toISOString()}));
  const tab=await startup(t,{rows,early:false});
  const keys=()=>tab.all('.record').map(el=>el.dataset.key);
  assert.equal(tab.q('.view-count').textContent,'91');assert.equal(keys()[0],'paper-90');
  assert.ok(keys().length<80&&tab.frames.size===1);tab.flush();
  assert.deepEqual(keys(),rows.slice().reverse().slice(0,80).map(row=>row.key));
  tab.q('.more').click();assert.equal(keys().length,91);assert.equal(tab.q('.more'),null);
  const switching=await startup(t,{rows,early:false});
  switching.q('[data-pane=author]').click();switching.flush();
  assert.ok(switching.q('.catalog-row'));assert.equal(switching.q('.record'),null);
  const sorting=await startup(t,{rows,early:false});
  const direction=sorting.q('.direction');direction.value='asc';direction.dispatchEvent(new sorting.w.Event('change'));
  sorting.flush();assert.equal(sorting.all('.record').length,80);assert.equal(sorting.q('.record').dataset.key,'paper-0');
});

test('document-start defers publisher activation until the regular article DOM is ready',async t=>{
  const tab=await startup(t,{url:'https://journal.example/doi/10.5555/early',type:'text/html'});
  await tab.body();assert.equal(tab.stats.widgets,0);
  await tab.finish();assert.equal(tab.stats.widgets,1);
  assert.ok(tab.doc.querySelector('pre'));assert.equal(tab.q('.panel').getAttribute('role'),'dialog');
});
