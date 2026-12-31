// The settings page must not conflate a working local API with a saved paper.
// All GM calls are simulated. These tests never access the running Zotero client.
const { JSDOM } = require('jsdom');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const source = readFileSync('paperTrail.user.js', 'utf8');
const library = 'https://github.com/robots.txt#paper-trail-library';
const types = [{itemType: 'journalArticle'}];
const storage = source.match(/const STORAGE_KEY = '([^']+)'/)[1];
const profilesKey = source.match(/const PROFILES_KEY = '([^']+)'/)[1];

function page(t, url, locale, scope = 'personal', rows = [], articleY, options = {}) {
  const w = new JSDOM('<title>Demo</title><body></body>', { url, runScripts:'outside-only', pretendToBeVisual:true }).window;
  t.after(() => w.close());
  if (options.html) w.document.body.innerHTML = options.html;
  if (articleY != null) w.scrollY = articleY;
  if (url === library || url === library + '/webdav') {
    Object.defineProperty(w.document, 'contentType', {value:'text/plain'});
    w.document.body.innerHTML = '<pre>User-agent: *</pre>';
  }
  const store = new Map([['paperTrail.language', locale], ['paperTrail.zoteroScope', scope]]);
  if (options.profiles) store.set(profilesKey,structuredClone(options.profiles));
  if (options.auto === false) store.set('paperTrail.autoOpen',false);
  if (rows.length) {
    store.set(storage, structuredClone(rows));
    store.set('paperTrail.onlineLogos',false);
  }
  const requests = [];
  const listeners=new Map();
  let root;
  const attach = w.Element.prototype.attachShadow;
  w.Element.prototype.attachShadow = function (options) { return root = attach.call(this, options); };
  w.Element.prototype.scrollIntoView = () => {};
  Object.assign(w, {
    GM_getValue: (key, fallback) => store.get(key) ?? fallback,
    GM_setValue: (key, value) => store.set(key, value),
    GM_addValueChangeListener: (key,fn) => listeners.set(key,fn),
    GM_xmlhttpRequest(options) {
      requests.push(options);
      return { abort() { options.aborted = true; options.onabort(); } };
    },
  });
  const api = w.eval(source.replace('init().catch(() => {});', `
    if (libraryMode) init();
    else if (${Boolean(options.html)}) { listenForHistory(); createWidget(); }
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
  return { q, requests, choose, reply, api, root, w, store, listeners };
}

test('library: show the connection, retry without a paper, translate and cancel when turned off', async t => {
  const {q, requests, choose, reply, api} = page(t, library, 'zh');
  assert.equal(q('.panel').classList.contains('hidden'),false);
  assert.equal(q('.panel').getAttribute('role'),'main');
  const indicator = q('.zotero-indicator'), status = q('.zotero-status'), retry = status.querySelector('button');
  assert.equal(q('#zotero-setting input[type="file"]'), null);
  assert.equal(q('[data-action="zotero"]').textContent, 'Zotero');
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

test('both paper lists select by key, preserve selection through grouping and sort, and confirm once',async t=>{
  const rows=[{...catalogRows[0],authors:['Demo Scholar','Sample Coauthor'],
    authorDetails:[...catalogRows[0].authorDetails,{name:'Sample Coauthor'}]},...catalogRows.slice(1,4),
    {...catalogRows[4],key:'doi:10.5555/demo',doi:'10.5555/demo'}];
  for(const [url,lang] of [[library,'en'],['https://journal.example/article/demo','zh']]) {
    const {q,root,w,store,requests}=page(t,url,lang,'off',rows);
    const all=q('.select-all input'), del=q('[data-action=delete]'), clear=q('[data-action=clear]');
    const change=(s,v)=>{const c=q(s);c.value=v;c.dispatchEvent(new w.Event('change'));};
    const boxes=()=>Array.from(root.querySelectorAll('[data-key="paper:0"] .paper-check'));
    const prompts=[];let accept=false;
    w.confirm=msg=>{prompts.push(msg);return accept;};
    assert.ok(del.disabled && !all.disabled && !clear.disabled);
    assert.equal(q('.record button[data-delete-key]'),null);
    assert.match(boxes()[0].getAttribute('aria-label'),/Study 0/);
    boxes()[0].closest('label').click();
    assert.ok(all.indeterminate && !all.checked && !del.disabled && clear.disabled);
    assert.ok(clear.classList.contains('hidden'));
    assert.equal(q('.selection-count').textContent,lang==='en'?'1 selected':'已选 1 篇');
    change('.group','author');change('.direction','asc');
    assert.equal(boxes().length,2);assert.ok(boxes().every(b=>b.checked));
    boxes()[1].click();assert.ok(boxes().every(b=>!b.checked));assert.ok(del.disabled);
    boxes()[0].click();del.click();assert.match(prompts[0],/Study 0/);
    assert.equal(store.get(storage).length,5);assert.ok(boxes().every(b=>b.checked));
    all.click();assert.ok(all.checked && !all.indeterminate);assert.match(q('.selection-count').textContent,/5/);
    if (url!==library) assert.ok(q('.current-paper .paper-check').checked);
    all.click();assert.equal(q('.paper-check:checked'),null);
    boxes()[0].click();q('[data-key="paper:3"] .paper-check').click();
    del.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    assert.equal(q('.paper-check:checked'),null);assert.ok(del.disabled);
    boxes()[0].click();q('[data-key="paper:3"] .paper-check').click();
    accept=true;del.click();del.click();await new Promise(resolve=>setImmediate(resolve));
    assert.equal(prompts.length,2);assert.match(prompts[1],/2/);
    assert.deepEqual(Array.from(store.get(storage),r=>r.key).sort(),['doi:10.5555/demo','paper:1','paper:2']);
    assert.equal(boxes().length,0);assert.ok(!all.checked && !all.indeterminate && del.disabled);
    assert.equal(requests.length,0);
  }
});

test('a new search disables stale actions; roles, detail and pane changes reset selection',async t=>{
  const rows=catalogRows.map((row,i)=>({...row,visitCount:i===0?2:1,
    authorDetails:[{...row.authorDetails[0],isCorrespondingAuthor:i===0}]}));
  const {q,root,w,store}=page(t,library,'zh','off',rows);
  const all=q('.select-all input'), del=q('[data-action=delete]'), clear=q('[data-action=clear]');
  const role=q('.role-filter');all.click();role.value='corresponding';role.dispatchEvent(new w.Event('change'));
  assert.ok(del.disabled && clear.disabled);all.click();assert.equal(q('.selection-count').textContent,'已选 1 篇');
  q('.author-button').click();assert.ok(del.disabled && !q('.actions').classList.contains('hidden'));
  assert.ok(!q('.export-menu').classList.contains('hidden') && clear.disabled);
  assert.equal(q('.export-range').value,'results');assert.equal(role.value,'corresponding');
  all.click();assert.equal(q('.selection-count').textContent,'已选 1 篇');
  q('.author-back').click();assert.ok(del.disabled);all.click();
  q('[data-pane=author]').click();assert.ok(q('.actions').classList.contains('hidden'));
  q('[data-pane=revisited]').click();assert.ok(del.disabled && clear.disabled);
  all.click();assert.equal(q('.selection-count').textContent,'已选 1 篇');
  q('[data-pane=papers]').click();assert.equal(role.value,'corresponding');
  q('[data-pane=papers]').click();assert.equal(role.value,'all');all.click();
  const input=q('.library-search input');input.value='Demo Scholar';input.dispatchEvent(new w.Event('input'));
  assert.ok(del.disabled && all.disabled && clear.disabled && q('.paper-check').disabled);
  assert.ok(q('[data-action=json]').disabled && q('[data-action=zotero]').disabled);
  await new Promise(resolve=>w.setTimeout(resolve,125));
  assert.equal(root.querySelectorAll('.paper-check').length,2);assert.equal(q('.paper-check:checked'),null);
  all.click();const prompts=[];w.confirm=msg=>{prompts.push(msg);return true;};
  del.click();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(prompts.length,1);assert.match(prompts[0],/2 篇/);
  assert.deepEqual(Array.from(store.get(storage),r=>r.key).sort(),['paper:2','paper:3','paper:4']);
  assert.ok(q('.empty') && all.disabled && del.disabled && clear.disabled);
});

test('a remote refresh prunes removed keys, never checks new arrivals and keeps focus on the same paper',async t=>{
  const {q,root,w,store}=page(t,library,'en','off',catalogRows.slice(0,2));
  const all=q('.select-all input');all.click();
  q('[data-key="paper:0"] .paper-check').focus();
  store.set(storage,[{...catalogRows[0],title:'Revised title'},catalogRows[2]]);
  w.dispatchEvent(new w.Event('focus'));
  assert.equal(root.activeElement,q('[data-key="paper:0"] .paper-check'));
  assert.ok(root.activeElement.checked && all.indeterminate && !q('[data-key="paper:2"] .paper-check').checked);
  const prompts=[];w.confirm=msg=>{prompts.push(msg);store.set(storage,[...store.get(storage),catalogRows[3]]);return true;};
  q('[data-action=delete]').click();await new Promise(resolve=>setImmediate(resolve));
  assert.match(prompts[0],/Revised title/);
  assert.deepEqual(Array.from(store.get(storage),r=>r.key).sort(),['paper:2','paper:3']);
});

test('failed saves preserve selection for retry; deleting every selected paper is not Clear history',async t=>{
  const {q,w,store,api}=page(t,library,'en','off',catalogRows);
  const all=q('.select-all input'),del=q('[data-action=delete]'),clear=q('[data-action=clear]');
  const cache='paperTrail.institutionIcons.v1',save=w.GM_setValue;
  store.set(cache,[{expires:Date.now()+100000}]);
  store.set('paperTrail.webdav.connection',{id:'example',folder:'https://dav.example/',auth:'example',user:'demo'});
  const prompts=[];w.confirm=msg=>{prompts.push(msg);return true;};
  w.GM_setValue=()=>{throw Error('full');};all.click();del.click();await new Promise(resolve=>setImmediate(resolve));
  assert.match(prompts[0],/5 selected papers.*other devices/s);assert.match(q('.toast').textContent,/storage/);
  assert.equal(api.papers.length,5);assert.ok(all.checked && !del.disabled && q('.paper-check').checked);
  w.GM_setValue=save;del.click();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(store.get(storage).length,0);assert.equal(store.get(cache).length,1);
  assert.ok(clear.disabled && all.disabled && del.disabled);
  store.set(storage,[catalogRows[0]]);store.delete(storage+'.revision');w.dispatchEvent(new w.Event('focus'));
  assert.ok(!clear.disabled);clear.click();await new Promise(resolve=>setImmediate(resolve));
  assert.match(prompts.at(-1),/all papers and their author details/);assert.equal(store.get(cache).length,0);
});

test('export is a single disclosure in both footers; Escape, outside clicks and navigation dismiss it', t=>{
  for(const [url,locale,label] of [[library,'en','Export'],['https://journal.example/article/demo','zh','导出']]) {
    const {q,root,w,requests}=page(t,url,locale,'off',catalogRows);
    const menu=q('.actions .export-menu'), toggle=menu.querySelector('summary');
    const key=(node,key)=>node.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,composed:true}));
    const tools=[toggle,q('[data-action=clear]'),q('.select-all input'),q('[data-action=delete]')];
    const names=locale==='en'?[label,'Clear history','Select all','Delete selected']:[label,'清空记录','全选','删除所选'];
    assert.deepEqual(tools.map(node=>node.title),names);
    assert.deepEqual(tools.map(node=>node.getAttribute('aria-label')),names);
    assert.ok(tools.every(node=>!node.textContent.trim() && (node.type==='checkbox'||node.querySelector('svg[aria-hidden=true]'))));
    assert.equal(q('.select-all').textContent.trim(),'');assert.equal(menu.open,false);
    assert.deepEqual(Array.from(menu.querySelectorAll('button'),b=>b.dataset.action),['excel','csv','json','zotero']);
    assert.deepEqual(Array.from(menu.querySelectorAll('button'),b=>b.textContent),['Excel','CSV','JSON','Zotero']);
    assert.equal(q('[data-action=clear]').parentNode,q('.actions'));
    toggle.click();assert.equal(menu.open,true);toggle.click();assert.equal(menu.open,false);
    key(toggle,'ArrowDown');assert.equal(root.activeElement.dataset.action,'excel');
    key(root.activeElement,'ArrowUp');assert.equal(root.activeElement.dataset.action,'zotero');
    key(root.activeElement,'Escape');assert.equal(menu.open,false);assert.equal(root.activeElement,toggle);
    assert.ok(!q('.panel').classList.contains('hidden'));
    toggle.click();q('.list').click();assert.equal(menu.open,false);
    toggle.click();w.document.body.click();assert.equal(menu.open,false);
    toggle.click();q(url===library?'[data-pane=settings]':'.settings-button').click();
    assert.equal(menu.open,false);assert.equal(requests.length,0);
  }
});

test('file export closes the options and Zotero only starts after selection and respects cancellation', async t=>{
  const rows=[{...catalogRows[0],key:'doi:10.5555/demo',doi:'10.5555/demo'}];
  const {q,root,w,requests}=page(t,library,'en','off',rows);
  const downloads=[];
  Object.assign(w,{TextEncoder,Blob});
  w.URL.createObjectURL=()=> 'blob:https://journal.example/demo';
  w.URL.revokeObjectURL=()=>{};
  w.HTMLAnchorElement.prototype.click=function(){downloads.push(this.download);};
  const menu=q('.export-menu'),toggle=q('#export-toggle'),status=q('.export-progress');
  for(const format of ['csv','json']){
    toggle.click();q(`[data-action=${format}]`).click();
    assert.equal(menu.open,false);assert.equal(root.activeElement,toggle);
  }
  assert.deepEqual(downloads.map(name=>name.split('.').at(-1)),['csv','json']);
  let confirms=0;w.confirm=()=>{confirms++;return false;};
  toggle.click();assert.equal(requests.length,0);
  const zotero=q('[data-action=zotero]');zotero.click();
  assert.equal(menu.open,false);assert.match(status.textContent,/Checking Zotero/);
  assert.equal(zotero.disabled,true);assert.equal(requests.length,1);
  const excel=q('[data-action=excel]');
  toggle.click();excel.click();assert.equal(menu.open,false);
  assert.equal(excel.disabled,true);assert.match(status.textContent,/Exporting/);
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(downloads.at(-1),/\.xlsx$/);assert.equal(excel.disabled,false);
  assert.match(status.textContent,/Checking Zotero/);
  assert.match(requests[0].url,/items\/top/);
  requests[0].onload({status:200,response:[]});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(confirms,1);assert.equal(requests.length,1);
  assert.equal(zotero.disabled,false);assert.equal(status.textContent,'');
});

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
  assert.deepEqual(Array.from(root.querySelectorAll('.record'),r=>r.dataset.key),['paper:1']);
  q('.remove-scope').click();assert.equal(root.querySelectorAll('.record').length,2);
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

test('Scholars: filter the full directory before pagination, and invalidate role counts on remote changes',t=>{
  const rows=Array.from({length:85},(_,i)=>({...catalogRows[0],key:`role-${i}`,
    authorDetails:[{name:`Author ${i}`},{name:`Contact ${i}`,isCorrespondingAuthor:i===84}]}));
  const {q,w,root,store,listeners}=page(t,library,'en','off',rows);
  q('[data-pane=author]').click();
  const role=q('.index-role');
  const select=value=>{role.value=value;role.dispatchEvent(new w.Event('change'));};
  select('first');assert.equal(q('.view-count').textContent,'85');assert.equal(root.querySelectorAll('.catalog-row').length,80);
  q('.more').click();assert.equal(root.querySelectorAll('.catalog-row').length,85);
  select('corresponding');assert.equal(q('.view-count').textContent,'1');assert.equal(q('.more'),null);
  assert.equal(q('.catalog-row button').textContent,'Contact 84');
  listeners.get(storage)(storage,null,structuredClone(rows.slice(0,-1)),true);
  assert.equal(role.value,'corresponding');assert.match(q('.empty').textContent,/No scholars match this role/);
  listeners.get(storage)(storage,null,structuredClone(rows),true);
  assert.equal(q('.view-count').textContent,'1');select('either');assert.equal(q('.view-count').textContent,'86');
  assert.equal(root.querySelectorAll('.catalog-row').length,80);assert.deepEqual(store.get(storage),rows);
});

test('Scholars: role, search and grouping compose, with independent detail filters and a reversible All roles',async t=>{
  const person={name:'Demo Scholar',orcid:'0000-0000-0000-001X'};
  const bylines=[
    [{...person,affiliations:['River University, Toronto, Canada']},{name:'Co First',isFirstAuthor:true,isCoFirstAuthor:true},{name:'Middle Author'}],
    [{name:'Both Roles',isCorrespondingAuthor:true},{...person,affiliations:['Hill University, Vancouver, Canada'],isCorrespondingAuthor:true}],
    [{name:'Another First'},person,{name:'Contact',isCorrespondingAuthor:true}],
  ];
  const rows=bylines.map((authors,i)=>({...catalogRows[i],authorDetails:authors,authors:authors.map(a=>a.name)}));
  const profiles=[{key:'scholar:Sample_123',lastSeenAt:'2026-06-01',author:{name:'Profile Only',links:[scholarURL],profileAffiliations:['Online University']}}];
  const {q,w,root,store,choose,requests}=page(t,library,'zh','off',rows,undefined,{profiles});
  const role=q('.index-role'), group=q('.index-group'), search=q('.library-search input');
  const change=(select,value)=>{select.value=value;select.dispatchEvent(new w.Event('change'));assert.equal(select.value,value);};
  const names=()=>Array.from(root.querySelectorAll('.catalog-row button'),b=>b.textContent).sort();
  assert.ok(role.parentElement.classList.contains('hidden'));
  q('[data-pane=author]').click();assert.ok(!role.disabled);assert.equal(role.value,'all');
  assert.deepEqual(Array.from(role.options,o=>o.textContent),['全部角色','一作或通讯','第一作者','通讯作者','一作兼通讯']);
  const all=names();assert.ok(all.includes('Middle Author')&&all.includes('Profile Only'));
  change(role,'either');assert.deepEqual(names(),['Another First','Both Roles','Co First','Contact','Demo Scholar']);
  assert.equal(q('.view-count').textContent,'5');assert.equal(q('.catalog-count').textContent,'2');
  change(role,'first');assert.deepEqual(names(),['Another First','Both Roles','Co First','Demo Scholar']);
  change(role,'corresponding');assert.deepEqual(names(),['Both Roles','Contact','Demo Scholar']);
  change(role,'both');assert.deepEqual(names(),['Both Roles']);
  change(role,'either');change(group,'institution');
  assert.equal(q('.view-count').textContent,'5');assert.equal(names().filter(n=>n==='Demo Scholar').length,2);
  assert.doesNotMatch(q('.list').textContent,/Online University|Profile Only|Middle Author/);
  search.value='Demo Scholar';search.dispatchEvent(new w.Event('input'));await new Promise(resolve=>w.setTimeout(resolve,125));
  assert.equal(q('.view-count').textContent,'1');assert.deepEqual(names(),['Demo Scholar','Demo Scholar']);
  const target=q('.catalog-row [data-paper-key="paper:1"]');target.click();
  assert.equal(q('.role-filter').value,'either');
  assert.deepEqual(Array.from(root.querySelectorAll('.record'),r=>r.dataset.key),['paper:1']);
  q('.remove-scope').click();assert.equal(root.querySelectorAll('.record').length,2);
  change(q('.role-filter'),'all');assert.equal(root.querySelectorAll('.record').length,3);
  q('.author-back').click();assert.equal(search.value,'Demo Scholar');assert.equal(role.value,'either');
  assert.equal(root.activeElement.dataset.paperKey,'paper:1');assert.equal(group.value,'institution');
  q('.catalog-heading button').click();assert.equal(q('.role-filter').value,'either');q('.author-back').click();
  change(role,'both');assert.ok(q('.empty'));assert.equal(q('.view-count').textContent,'0');
  q('[data-pane=institution]').click();assert.ok(role.disabled&&role.parentElement.classList.contains('hidden'));
  assert.ok(names().includes('Online University'));
  q('[data-pane=settings]').click();choose('language','en');q('.settings-back').click();
  q('[data-pane=author]').click();assert.equal(role.selectedOptions[0].textContent,'First & corresponding');
  assert.equal(role.getAttribute('aria-label'),'Role');assert.equal(search.value,'Demo Scholar');assert.deepEqual(names(),[]);
  q('[data-pane=author]').click();assert.equal(search.value,'');assert.equal(group.value,'none');assert.equal(role.value,'all');
  assert.deepEqual(names(),all);
  q('[data-pane=papers]').click();assert.equal(q('.role-filter').value,'all');
  assert.deepEqual(store.get(storage),rows);assert.deepEqual(store.get(profilesKey),profiles);assert.equal(requests.length,0);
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

const scholarURL='https://scholar.google.com/citations?hl=en&user=Sample_123&oi=ao';
const rgURL='https://www.researchgate.net/profile/Blair-Example';
const orcidURL='https://orcid.org/0000-0000-0000-001X';
const scholarHTML=`<div id="gsc_prf_i"><div id="gsc_prf_in">Blair Example</div>
  <div class="gsc_prf_il">Demo University</div><div id="gsc_prf_int"><a>Rock mechanics</a></div></div>
  <aside id="gsc_rsb_co"><a href="https://www.researchgate.net/profile/Other-Example">Coauthor</a></aside>`;
const rgHTML=`<main><div data-testid="profile-header"><h1>Blair Example</h1>
  <div class="institution">Demo University</div><span class="position">Researcher</span></div>
  <section class="coauthors"><div itemtype="https://schema.org/Person"><a href="${orcidURL}">Other Person</a></div></section></main>`;
const orcidHTML='<app-record-header><h1>Blair Example</h1></app-record-header><app-record-personal><div class="institution">Demo University</div></app-record-personal>';

test('Scholar, ResearchGate and ORCID persist independently, auto-open at the top and survive the library round trip',async t=>{
  for(const [url,html,site] of [[scholarURL,scholarHTML,'scholar'],[rgURL,rgHTML,'rg'],[orcidURL,orcidHTML,'orcid']]) {
    const {api,q,w,store,requests}=page(t,url,'zh','off',[],0,{html});
    const field=w.document.createElement('input');w.document.body.prepend(field);field.focus();
    const scroll=y=>{w.scrollY=y;w.dispatchEvent(new w.Event('scroll'));};
    const open=()=>q('.button').getAttribute('aria-expanded')==='true';
    await api.trackCurrentPage();
    assert.equal(store.has(storage),false);assert.equal(api.papers.length,0);
    const saved=store.get(profilesKey);assert.equal(saved.length,1);assert.ok(saved[0].key.startsWith(site+':'));
    assert.ok(open());assert.equal(w.document.activeElement,field);assert.ok(q('.actions.hidden'));
    assert.equal(q('.profile-heading h2').textContent,'Blair Example');assert.match(q('.empty').textContent,/暂未关联/);
    assert.equal(q('#heading').textContent,'学者');
    assert.ok(q(`[data-platform=${site}]`));assert.deepEqual([...saved[0].author.profileAffiliations],['Demo University']);
    assert.equal(saved[0].author.links.length,1);assert.equal(saved[0].author.links[0].includes('hl='),false);
    await api.trackCurrentPage();assert.equal(store.get(profilesKey),saved);
    q('.list').scrollTop=17;scroll(120);assert.ok(!open());scroll(0);assert.ok(open());
    assert.equal(q('.list').scrollTop,17);assert.equal(w.document.activeElement,field);
    q('.close').click();scroll(50);scroll(0);await api.trackCurrentPage();assert.ok(!open());
    q('.button').click();assert.ok(open()&&q('.profile-heading'));assert.equal(requests.length,0);
    const lib=page(t,library,'en','off',[],undefined,{profiles:saved});
    lib.q('[data-pane=author]').click();assert.equal(lib.q('.view-count').textContent,'1');
    assert.equal(lib.q('.catalog-count').textContent,'0');
    const group=lib.q('.index-group');group.value='institution';group.dispatchEvent(new lib.w.Event('change'));
    assert.equal(lib.q('.catalog-count').textContent,'0');lib.q('.catalog-row button').click();
    assert.equal(lib.q('.profile-heading h2').textContent,'Blair Example');assert.ok(lib.q(`[data-platform=${site}]`));
    assert.equal(lib.q('.record'),null);lib.q('.author-back').click();assert.equal(lib.root.activeElement,lib.q('.catalog-row button'));
    lib.q('[data-pane=papers]').click();assert.ok(lib.q('.empty'));assert.equal(lib.q('.record'),null);
  }
});

test('profile-only data survives a new tab; a later unambiguous byline links without changing paper evidence',async t=>{
  const a=page(t,scholarURL,'en','off',[],0,{html:scholarHTML});await a.api.trackCurrentPage();
  const b=page(t,scholarURL+'&view_op=list_works','en','off',[],0,{html:scholarHTML,profiles:a.store.get(profilesKey)});
  await b.api.trackCurrentPage();assert.equal(b.store.get(profilesKey).length,1);
  const linked={...catalogRows[0],authorDetails:[{name:'B. Example',links:[scholarURL]}]};
  const sameName={...catalogRows[1],authorDetails:[{name:'Blair Example'}]};
  const lib=page(t,library,'en','off',[linked,sameName],undefined,{profiles:b.store.get(profilesKey)});
  lib.q('[data-pane=author]').click();assert.equal(lib.q('.view-count').textContent,'2');
  lib.q('[data-paper-key="paper:0"]').click();assert.equal(lib.root.querySelectorAll('.record').length,1);
  assert.match(lib.q('.author-summary').textContent,/Rock mechanics/);assert.ok(lib.q('[data-platform=scholar]'));
  assert.deepEqual(lib.store.get(storage),[linked,sameName]);
  lib.w.confirm=()=>true;lib.q('[data-remove-profile]').click();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(lib.store.get(profilesKey).length,0);assert.deepEqual(lib.store.get(storage),[linked,sameName]);
});

test('profile detection below the fold, hover, manual close, late data and disabled auto-open respect the reader',async t=>{
  const {w,q,api,store}=page(t,scholarURL,'en','off',[],250,{html:scholarHTML});
  const hidden=()=>q('.panel').classList.contains('hidden');
  const pointer=type=>q('.button').dispatchEvent(Object.assign(new w.Event(type),{pointerType:'mouse',buttons:0}));
  const settle=()=>new Promise(resolve=>w.setTimeout(resolve,240));
  await api.trackCurrentPage();assert.ok(hidden());pointer('pointerenter');await settle();
  assert.ok(!hidden()&&q('.author-summary'));pointer('pointerleave');await settle();assert.ok(hidden());
  w.scrollY=0;w.dispatchEvent(new w.Event('scroll'));assert.ok(q('.author-summary')&&!hidden());
  q('.close').click();w.document.querySelector('#gsc_prf_int').innerHTML+='<a>Late field</a>';
  await api.trackCurrentPage();assert.ok(hidden());assert.ok(store.get(profilesKey)[0].author.subjects.includes('Late field'));
  const manual=page(t,rgURL,'en','off',[],0,{html:rgHTML,auto:false});await manual.api.trackCurrentPage();
  assert.ok(manual.q('.panel.hidden'));manual.q('.button').click();assert.ok(manual.q('.author-summary'));
  manual.w.scrollY=120;manual.w.dispatchEvent(new manual.w.Event('scroll'));assert.ok(!manual.q('.panel.hidden'));
  manual.w.confirm=()=>false;manual.q('[data-remove-profile]').click();assert.equal(manual.store.get(profilesKey).length,1);
  manual.w.confirm=()=>true;manual.q('[data-remove-profile]').click();await new Promise(resolve=>setImmediate(resolve));
  await manual.api.trackCurrentPage();assert.equal(manual.store.get(profilesKey).length,0);
});

test('Scholar keeps a linked affiliation and the personal homepage, but not the interest and verification rows',async t=>{
  const home='https://personal.ems.psu.edu/~sample/';
  const html=`<div id="gsc_prf_i"><div id="gsc_prf_in">Blair Example</div>
    <div class="gsc_prf_il" id="gsc_prf_ivh">Verified email at psu.edu - <a href="${home}">Homepage</a></div>
    <div class="gsc_prf_il" id="gsc_prf_org">Professor at <a href="/citations?view_op=view_org&amp;org=123">Pennsylvania State University</a></div>
    <div class="gsc_prf_il" id="gsc_prf_int"><a>University governance</a></div></div>`;
  const tab=page(t,scholarURL,'zh','off',[],0,{html});await tab.api.trackCurrentPage();
  const [profile]=tab.store.get(profilesKey);
  assert.deepEqual([...profile.author.profileAffiliations],['Pennsylvania State University']);
  assert.deepEqual([...profile.author.subjects],['University governance']);
  assert.equal(tab.q('[data-platform=campus]').href,home);assert.ok(tab.q('[data-platform=scholar]'));
  const school=tab.q('.author-summary [data-venue=institution]');
  assert.equal(school.textContent,'宾夕法尼亚州立大学');assert.equal(school.dataset.original,'Pennsylvania State University');
  assert.ok(school.querySelector('.unit-crest'));school.click();
  assert.equal(tab.q('.school-site a').href,'https://www.psu.edu/');
  assert.equal(tab.q('.scholars .directory-count').textContent,'0');
  tab.q('.scholar-button').click();assert.equal(tab.q('.profile-heading h2').textContent,'Blair Example');
  assert.equal(tab.store.has(storage),false);assert.equal(tab.requests.length,0);
});

test('ResearchGate separates owner, institution, department and tooltip with or without JSON-LD',async t=>{
  const school='Hebrew University of Jerusalem';
  const graph={'@graph':[{'@type':'Person',name:'Blair Example',url:rgURL,jobTitle:'Professor',
    affiliation:{'@type':'Organization',name:school,url:'https://www.researchgate.net/institution/Example'}}]};
  for (const json of ['',`<script type="application/ld+json">${JSON.stringify(graph)}</script>`]) {
    const html=`<div class="profile-details"><ul><li class="profile-details__breadcrumb-item"><a href="/institution/Example">${school}</a></li>
      <li class="profile-details__breadcrumb-item"><span>Example Institute of Physics</span></li>
      <li class="profile-details__breadcrumb-item"><span>Blair Example</span></li></ul>
      <div class="profile-header-details-wrapper"><div class="vcard"><h1><div class="fn">Blair Example<span class="name-verified-badge">Verified via institutional email</span></div>
      <a class="gtm-institution-item" href="/institution/Example"><ul><li>Doctor of Philosophy</li><li>Professor at ${school}</li></ul></a></h1></div></div></div>
      <div class="coauthors"><div class="vcard"><a href="/institution/other">Other University</a></div></div>${json}`;
    const tab=page(t,rgURL,'en','off',[],0,{html});await tab.api.trackCurrentPage();
    const data=tab.store.get(profilesKey)[0].author;
    assert.equal(data.name,'Blair Example');assert.equal(data.affiliations.length,0);
    const schools=tab.root.querySelectorAll('.author-summary [data-venue=institution]');
    assert.equal(schools.length,1);assert.equal(schools[0].textContent,school);
    assert.match(tab.q('.author-summary').textContent,/Example Institute of Physics/);
    assert.doesNotMatch(tab.q('.author-summary').textContent,/Verified|Philosophy|Other University/);
  }
});

test('profile-only schools are searchable from either directory and never backfill a paper byline',async t=>{
  const name='Blair Example', school='Pennsylvania State University';
  const profiles=[{key:'scholar:Sample_123',lastSeenAt:'2026-06-01',author:{name,links:[scholarURL],profileAffiliations:['Professor at Penn State',school]}}];
  const tab=page(t,library,'en','off',[],undefined,{profiles});
  tab.q('[data-pane=institution]').click();
  assert.equal(tab.q('.catalog-row button').textContent,school);assert.equal(tab.q('.catalog-count').textContent,'0');
  tab.q('.catalog-row button').click();assert.equal(tab.q('.scholar-button').textContent,name);
  tab.q('.scholar-button').click();assert.equal(tab.q('.author-summary [data-venue=institution]').textContent,school);
  assert.ok(!tab.q('.record'));assert.equal(tab.store.has(storage),false);
  tab.q('[data-pane=author]').click();const group=tab.q('.index-group');group.value='institution';group.dispatchEvent(new tab.w.Event('change'));
  assert.equal(tab.q('.catalog-heading button').textContent,school);assert.equal(tab.q('.catalog-count').textContent,'0');
  assert.equal(tab.root.querySelectorAll('.catalog-row').length,1);
  const rows=[{...catalogRows[0],authorDetails:[{name,links:[scholarURL],affiliations:['Original University']}]},
    {...catalogRows[1],authorDetails:[{name:'Another Example',affiliations:['Penn State, PA, USA']}]}];
  const lib=page(t,library,'en','off',rows,undefined,{profiles});lib.q('[data-pane=institution]').click();
  const psu=Array.from(lib.root.querySelectorAll('.catalog-row')).filter(el=>el.querySelector('button').textContent===school);
  assert.equal(psu.length,1);assert.equal(psu[0].querySelector('.catalog-count').textContent,'1');
  psu[0].querySelector('button').click();assert.deepEqual(Array.from(lib.root.querySelectorAll('.record'),r=>r.dataset.key),['paper:1']);
  assert.deepEqual(Array.from(lib.root.querySelectorAll('.scholars li'),r=>r.textContent).sort(),['Another Example1','Blair Example0']);
  assert.deepEqual(lib.store.get(storage),rows);assert.deepEqual(lib.store.get(profilesKey),profiles);
});

test('known personal subdomains are a labelled hint only without an explicit profile school',async t=>{
  const home='https://personal.ems.psu.edu/~sample/';
  for (const [href,listed,expected] of [[home,'','Pennsylvania State University'],[home,'Other University','Other University'],
    ['https://psu.edu.unrelated.edu/~sample/','',''],['https://www.psu.edu/','','']]) {
    const profiles=[{key:'scholar:Sample_123',lastSeenAt:'2026-06-01',author:{name:'Blair Example',links:[scholarURL,href],profileAffiliations:listed?[listed]:[]}}];
    const lib=page(t,library,'en','off',[],undefined,{profiles});lib.q('[data-pane=author]').click();lib.q('.catalog-row button').click();
    assert.equal(lib.q('.author-summary [data-venue=institution]')?.textContent||'',expected);
    assert.equal(lib.q('.author-summary').textContent.includes('Homepage domain'),Boolean(expected&&!listed));
    assert.deepEqual(lib.store.get(profilesKey),profiles);assert.equal(lib.requests.length,0);
  }
});

test('an open directory follows profile-only changes and a later paper without a reload',async t=>{
  const lib=page(t,library,'zh','off');lib.q('[data-pane=author]').click();assert.ok(lib.q('.empty'));
  const a=page(t,rgURL,'en','off',[],0,{html:'<main></main>'});await a.api.trackCurrentPage();
  assert.equal(a.store.has(profilesKey),false);
  a.w.document.title='Blair Example | Researcher | Demo University | ResearchGate';await a.api.trackCurrentPage();
  assert.equal(a.q('.profile-heading h2').textContent,'Blair Example');
  a.w.document.querySelector('main').innerHTML=rgHTML;await a.api.trackCurrentPage();
  const profiles=a.store.get(profilesKey);assert.equal(profiles.length,1);
  const remote=(key,value)=>{lib.store.set(key,structuredClone(value));lib.listeners.get(key)(key,null,structuredClone(value),true);};
  remote(profilesKey,profiles);assert.equal(lib.q('.catalog-count').textContent,'0');
  lib.q('.catalog-row button').click();assert.match(lib.q('.author-summary').textContent,/Demo University/);
  const row={...catalogRows[0],authorDetails:[{name:'B. Example',links:[rgURL]}]};
  remote(storage,[row]);assert.equal(lib.q('.record').dataset.key,row.key);assert.ok(!lib.q('.actions.hidden'));
  remote(storage,[]);assert.equal(lib.q('.record'),null);assert.ok(lib.q('.actions.hidden')&&lib.q('.author-summary'));
  remote(profilesKey,[]);assert.ok(!lib.q('.author-summary')&&!lib.q('.catalog-row'));assert.ok(lib.q('.empty'));
});

test('no profile is saved for a citation, search, login, verification, missing owner or failed write',async t=>{
  for(const [url,html] of [[scholarURL+'&view_op=view_citation',scholarHTML],[scholarURL+'&citation_for_view=x',scholarHTML],
    [scholarURL+'&view_op=search_authors',scholarHTML],[scholarURL,'<h1>Google Scholar</h1>'],
    [rgURL,'<h1>Log in to ResearchGate</h1>'],[rgURL,rgHTML+'<form id="challenge-form"></form>']]) {
    const p=page(t,url,'en','off',[],0,{html});await p.api.trackCurrentPage();
    assert.equal(p.store.has(profilesKey),false,url);assert.equal(p.store.has(storage),false);assert.ok(p.q('.panel.hidden'));
  }
  const blocked=page(t,rgURL,'en','off',[],0,{html:rgHTML});blocked.w.GM_setValue=()=>{throw Error('storage full');};
  await blocked.api.trackCurrentPage();assert.ok(blocked.q('.panel.hidden'));assert.match(blocked.q('.toast').textContent,/storage/);
  assert.equal(blocked.store.has(profilesKey),false);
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

test('select all includes pending animation frames and the next page without forcing an eager render',async t=>{
  const rows=Array.from({length:91},(_,i)=>({...catalogRows[0],key:`paper-${i}`}));
  const tab=await startup(t,{rows,early:false});
  const all=tab.q('.select-all input');all.click();
  assert.equal(tab.q('.selection-count').textContent,'91 selected');
  assert.ok(tab.frames.size && tab.all('.record').length<80);
  tab.flush();assert.equal(tab.all('.paper-check:checked').length,80);
  tab.q('.more').click();assert.equal(tab.all('.paper-check:checked').length,91);
  all.click();assert.equal(tab.all('.paper-check:checked').length,0);
  assert.equal(tab.stats.writes,0);
});

test('document-start defers publisher activation until the regular article DOM is ready',async t=>{
  const tab=await startup(t,{url:'https://journal.example/doi/10.5555/early',type:'text/html'});
  await tab.body();assert.equal(tab.stats.widgets,0);
  await tab.finish();assert.equal(tab.stats.widgets,1);
  assert.ok(tab.doc.querySelector('pre'));assert.equal(tab.q('.panel').getAttribute('role'),'dialog');
});

test('papers: a name and role must match the same byline; title hits still use the paper role',async t=>{
  const rows = catalogRows.slice(0,3).map((r,i)=>({...r,title:i===2?'Blair field notes':r.title,
    authorDetails:[{name:'Other Example',isCorrespondingAuthor:true},{name:i<2?'Blair Example':'Third Example',isCorrespondingAuthor:i===1}]}));
  const {q,w,root}=page(t,library,'en','off',rows);
  const input=q('.library-search input');input.value='Blair';input.dispatchEvent(new w.Event('input'));
  const role=q('.role-filter');role.value='corresponding';role.dispatchEvent(new w.Event('change'));
  assert.deepEqual(Array.from(root.querySelectorAll('.record'),n=>n.dataset.key).sort(),['paper:1','paper:2']);
  q('.select-all input').click();assert.equal(q('.export-range').selectedOptions[0].textContent,'Selected · 2');
  q('[data-pane=author]').click();assert.equal(input.value,'');q('[data-pane=papers]').click();
  assert.equal(input.value,'Blair');assert.equal(role.value,'corresponding');assert.equal(q('.export-range').value,'results');
});

test('a profile with unknown country cannot select papers from two namesake institutions',t=>{
  const profiles=[{key:'scholar:Demo_123',lastSeenAt:'2026-06-01',author:{name:'Demo Person',profileAffiliations:['River University']}}];
  const {q,root}=page(t,library,'en','off',[catalogRows[0],catalogRows[2]],undefined,{profiles});
  q('[data-pane=institution]').click();
  const buttons=Array.from(root.querySelectorAll('.catalog-row button'));
  assert.deepEqual(buttons.map(n=>n.dataset.country).sort(),['','CA','US']);
  const unknown=buttons.find(n=>n.dataset.country==='');
  assert.equal(unknown.closest('.catalog-row').querySelector('.catalog-count').textContent,'0');
  unknown.click();assert.equal(q('.record'),null);assert.ok(q('.select-all input').disabled);
  assert.ok(q('[data-action=delete]').disabled);assert.equal(q('.view-count').textContent,'0 papers');
});

test('export takes one frozen selection, explicit All papers is separate, and checks do not start a write',async t=>{
  const rows=catalogRows.map((r,i)=>({...r,doi:`10.5555/demo${i}`}));
  const {q,w,requests}=page(t,library,'en','off',rows);
  const files=[];Object.assign(w,{Blob,TextEncoder});
  w.URL.createObjectURL=blob=>{files.push(blob);return 'blob:https://journal.example/sample';};
  w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=()=>{};
  const check=q('[data-key="paper:1"] .paper-check'),toggle=q('#export-toggle'),range=q('.export-range');
  check.click();toggle.click();assert.equal(range.value,'selected');q('[data-action=json]').click();
  assert.deepEqual(JSON.parse(await files[0].text()).map(r=>r.key),['paper:1']);
  toggle.click();range.value='all';range.dispatchEvent(new w.Event('change'));q('[data-action=json]').click();
  assert.equal(JSON.parse(await files[1].text()).length,5);
  toggle.click();assert.equal(range.value,'selected');q('[data-action=csv]').click();
  assert.match(await files[2].text(),/Study 1/);assert.doesNotMatch(await files[2].text(),/Study 0/);
  let prompt;w.confirm=m=>{prompt=m;return false;};
  toggle.click();q('[data-action=zotero]').click();check.click();q('.select-all input').click();
  requests[0].onload({status:200,response:[]});await new Promise(resolve=>setImmediate(resolve));
  assert.match(prompt,/Create 1 journal article /);assert.equal(requests.length,1);
});

test('clear refuses intervening additions; local undo restores only deleted keys alongside later arrivals',async t=>{
  const {q,w,store}=page(t,library,'en','off',catalogRows.slice(0,2));
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  w.confirm=()=>{store.set(storage,catalogRows.slice(0,3));return true;};
  q('[data-action=clear]').click();await tick();
  assert.equal(store.get(storage).length,3);assert.match(q('.toast').textContent,/changed/);
  w.confirm=()=>true;q('[data-key="paper:1"] .paper-check').click();q('[data-action=delete]').click();await tick();
  assert.equal(store.get(storage).length,2);store.set(storage,[...store.get(storage),catalogRows[3]]);
  q('.undo').click();await tick();assert.deepEqual(Array.from(store.get(storage),r=>r.key).sort(),['paper:0','paper:1','paper:2','paper:3']);
  assert.equal(q('.undo'),null);
});
