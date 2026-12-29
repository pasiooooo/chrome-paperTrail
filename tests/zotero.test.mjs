import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Script } from 'node:vm';

const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const hook = new Script(source.replace('init().catch(() => {});', `
  return {
    zoteroTarget, zoteroMatch: (...args) => zoteroMatch(...args).href, refreshZotero, resetZotero,
    testConnection: () => testZoteroConnection(),
    connection: () => zoteroConnection(zoteroScope()),
    current(paper) { currentPaper = paper; trackedRecord = paper; },
    get result() { return zoteroCheck; },
  };
`));
const paper = { key:'example', doi:'10.5555/alpha', link:'https://publisher.example/paper/a?via=xyz#section',
  sourceUrl:'https://publisher.example/paper/a?utm_source=campaign&via=xyz', title:'Not sent to Zotero' };
const item = (key, data = {}) => ({ key, library:{type:'user'}, data:{key, itemType:'journalArticle', ...data} });
function session(scope = 'personal', href = paper.link) {
  const requests = [];
  const document = { hidden:false };
  const api = hook.runInNewContext({
    URL, document, location:new URL(href), setTimeout, clearTimeout,
    GM_getValue: (_, fallback) => scope ?? fallback,
    GM_setValue: assert.fail,
    GM_xmlhttpRequest(options) {
      const entry = { options, url:new URL(options.url), aborted:false };
      requests.push(entry);
      return { abort() { entry.aborted = true; options.onabort(); } };
    },
  });
  api.current(paper);
  const reply = (i, response, extra = {}) => requests[i].options.onload({ status:200, response, ...extra });
  return { api, requests, document, reply };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test('Zotero requires exact bibliographic identity, not a similar title, substring or citation', () => {
  const {api} = session();
  const target = api.zoteroTarget(paper);
  const match = (...entries) => api.zoteroMatch(entries,target);
  const doi = { DOI:'https://doi.org/10.5555/ALPHA' };
  assert.equal(match(item('TEST2345',doi)),'zotero://select/library/items/TEST2345');
  assert.equal(match(item('TEST2345',{extra:'DOI: 10.5555/alpha'})),'zotero://select/library/items/TEST2345');
  assert.equal(match(item('TEST2345',{url:'https://doi.org/10.5555/alpha'})),'zotero://select/library/items/TEST2345');
  assert.equal(match(item('TEST2345',{title:paper.title,abstractNote:paper.doi})), '');
  assert.equal(match(item('TEST2345',{DOI:paper.doi+'-2',url:paper.link})), '');
  for (const DOI of ['See 10.5555/alpha', '10.5555/alpha+2', '10.5555/alpha and others', '10.5555/alpha)']) {
    assert.equal(match(item('TEST2345', { DOI, url:paper.link })), '');
  }
  assert.equal(match(item(12345678,doi)), '');
  const balanced = api.zoteroTarget({doi:'10.5555/alpha(1)'});
  assert.equal(balanced.doi, '10.5555/alpha(1)');
  assert.equal(api.zoteroMatch([item('TEST2345',{ DOI:'https://doi.org/10.5555/alpha%281%29?ref=demo' })], balanced),
    'zotero://select/library/items/TEST2345');
  for (const props of [{deleted:true},{parentItem:'ABCD2345'},{itemType:'note'},{itemType:'attachment'},{itemType:'annotation'}]) {
    assert.equal(match(item('TEST2345',{...doi,...props})), '');
  }
  assert.equal(match(item('../other',doi),item('BAD KEY!',doi),item('TEST2345',{...doi,key:'TEST6789'})), '');
  assert.equal(match(item('ABCD2345',{url:paper.link}),item('ABCD2346',doi),item('ABCD2347',{...doi,url:paper.link})),
    'zotero://select/library/items/ABCD2347');
});

test('URL-only matches preserve article IDs, ignore tracking and never send the query string', () => {
  const {api} = session();
  const url='https://journal.example/view?id=aa&source=ref&utm_source=campaign';
  const target=api.zoteroTarget({link:url});
  assert.deepEqual(Array.from(target.queries),['journal.example/view']);
  const root = api.zoteroTarget({sourceUrl:'https://journal.example/?id=aa&session=demo#section'});
  assert.deepEqual(Array.from(root.queries), ['journal.example/']);
  assert.equal(api.zoteroMatch([item('ABCD2345',{url:'https://journal.example/?id=aa'})],root),
    'zotero://select/library/items/ABCD2345');
  assert.equal(api.zoteroMatch([item('ABCD2345',{url:'https://journal.example/?id=bb'})],root), '');
  assert.equal(api.zoteroMatch([item('ABCD2345',{itemType:'webpage',url:'http://journal.example/view/?id=aa&utm_term=test'})],target),
    'zotero://select/library/items/ABCD2345');
  for (const bad of ['https://journal.example/view?id=bb','https://other.example/view?id=aa','javascript:alert(1)']) {
    assert.equal(api.zoteroMatch([item('ABCD2345',{url:bad})],target),'');
  }
});

test('one anonymous, read-only loopback request on a DOI hit; rechecks coalesce and do not persist', async () => {
  const {api,requests,reply}=session();
  const pending=api.refreshZotero();
  assert.equal(api.refreshZotero(),pending);
  assert.equal(requests.length,1);
  const {options,url}=requests[0];
  assert.equal(url.origin,'http://127.0.0.1:23119');
  assert.deepEqual(url.pathname.split('/'), ['', 'api', 'users', '0', 'items', 'top']);
  assert.equal(url.searchParams.get('q'),paper.doi);
  assert.equal(url.searchParams.get('qmode'),'fields');
  assert.equal(options.method,'GET'); assert.equal(options.redirect,'error'); assert.equal(options.anonymous,true);
  assert.equal(options.headers['Zotero-API-Version'],'3');assert.equal(options.headers['Zotero-Allowed-Request'],'true');
  assert.doesNotMatch(url.href,/private|campaign|Not%20sent|section/);
  reply(0,[item('ABCD2345',{DOI:paper.doi})]);await pending;
  assert.equal(api.result.status,'matched'); assert.equal(api.result.href,'zotero://select/library/items/ABCD2345');
  await api.refreshZotero();assert.equal(requests.length,1);
  const again=api.refreshZotero(true);reply(1,[]);await tick();
  assert.equal(requests[2].url.searchParams.get('q'),'publisher.example/paper/a');
  reply(2,[]);await again;
  assert.equal(api.result.status,'missing');assert.equal(api.result.href,'');
});

test('group lookup is opt-in, scoped by numeric ID and returns a native group URI', async () => {
  const {api,requests,reply}=session('groups');
  const pending=api.refreshZotero();reply(0,[]);await tick();reply(1,[]);await tick();
  assert.deepEqual(requests[2].url.pathname.split('/'), ['', 'api', 'users', '0', 'groups']);
  reply(2,[{id:'../bad'},{id:321}]);await tick();
  assert.equal(requests[3].url.pathname,'/api/groups/321/items/top');
  const group={...item('GRUP2345',{DOI:paper.doi}),library:{type:'group',id:321}};
  reply(3,[group]);await pending;
  assert.equal(api.result.href,'zotero://select/groups/321/items/GRUP2345');
  assert.equal(api.zoteroMatch([group],api.zoteroTarget(paper),'999'),'');
  assert.equal(api.zoteroMatch([group],api.zoteroTarget(paper)), '');
});

test('switching papers aborts stale requests and rejects late responses', async () => {
  const {api,requests,reply}=session();
  const old=api.refreshZotero(); api.current({...paper,key:'new',doi:'10.5555/new'});
  const fresh=api.refreshZotero(); assert.equal(requests[0].aborted,true);
  reply(1,[item('FRESH234',{DOI:'10.5555/new'})]);reply(0,[item('PAST2345',{DOI:paper.doi})]);
  await Promise.all([old,fresh]);
  assert.equal(api.result.recordKey,'new'); assert.equal(api.result.href,'zotero://select/library/items/FRESH234');
  api.resetZotero();assert.equal(api.result,null);
});

test('off, hidden and library views are silent; failed API calls never become negative results', async () => {
  const hidden=session(); hidden.document.hidden=true;
  await hidden.api.refreshZotero(); assert.equal(hidden.requests.length,0);
  for(const ctx of [session('off'),session('invalid'),session('personal','https://github.com/robots.txt#paper-trail-library')]) {
    await ctx.api.refreshZotero();assert.equal(ctx.requests.length,0);
  }
  for(const [extra,status] of [[{status:403},'denied'],[{status:500},'unavailable'],[{finalUrl:'https://example.org/'},'unavailable']]) {
    const {api,reply}=session();const pending=api.refreshZotero();reply(0,[],extra);await pending;
    assert.equal(api.result.status,status);assert.equal(api.result.href,'');
  }
});

test('Zotero scans later result pages and stops on network or timeout errors', async () => {
  const {api,requests,reply}=session();
  const pending=api.refreshZotero();
  const rows = Array.from({length:50},()=>item('OTHER234',{DOI:'10.5555/alpha-2'}));
  rows[0] = item('URLONLY2',{url:paper.link});
  reply(0,rows,{responseHeaders:'Total-Results: 51\r\n'});
  await tick(); assert.equal(requests[1].url.searchParams.get('start'),'50');
  reply(1,[item('TARGET23',{DOI:paper.doi})]); await pending;
  assert.equal(api.result.href,'zotero://select/library/items/TARGET23');
  for (const fail of ['ontimeout','onerror']) {
    const next=api.refreshZotero(true); requests.at(-1).options[fail](); await next;
    assert.equal(api.result.status,'unavailable');assert.equal(api.result.href,'');
  }
});

test('a truncated search is inconclusive and is bounded even without a result count', async () => {
  for (const responseHeaders of ['', 'Total-Results: 156']) {
    const {api,requests,reply} = session();
    const pending = api.refreshZotero();
    for (let i=0;i<3;i++) {
      reply(i,Array.from({length:50},()=>item('OTHER234')), {responseHeaders});
      await tick();
    }
    await pending;
    assert.equal(requests.length,3);
    assert.equal(api.result.status,'incomplete');
    assert.equal(api.result.href,'');
  }
});

const libraryUrl = 'https://github.com/robots.txt#paper-trail-library';
const types = [{itemType:'journalArticle', localized:'Journal Article'}];

test('the library connection probe is local, metadata-only and independent of paper matches', async () => {
  for (const scope of ['personal', 'groups']) {
    const {api, requests, reply} = session(scope, libraryUrl);
    assert.equal(api.connection(), 'idle');
    const pending = api.refreshZotero(false, true);
    assert.equal(api.connection(), 'checking');
    assert.equal(api.refreshZotero(true, true), pending);
    assert.equal(requests.length, 1);
    const {options} = requests[0];
    assert.equal(options.url, 'http://127.0.0.1:23119/api/itemTypes');
    assert.equal(options.method, 'GET'); assert.equal(options.anonymous, true);
    assert.equal(options.redirect, 'error'); assert.equal(options.data, undefined);
    reply(0, types); await pending;
    assert.equal(api.connection(), 'connected');
    assert.equal(api.result.status, 'connected'); assert.equal(api.result.href, '');
    assert.ok(api.result.checkedAt > 0);
    await api.refreshZotero(false, true); assert.equal(requests.length, 1);
    const retry = api.refreshZotero(true, true); requests[1].options.onerror(); await retry;
    assert.equal(api.connection(), 'unavailable');
  }
});

test('no paper, API off, disabled scope, malformed replies and stale probes never claim a match', async () => {
  for (const [response, extra, expected] of [[types,{status:403},'denied'], [[],{},'unavailable'],
    [[{title:'unrelated'}],{},'unavailable'], [types,{finalUrl:'https://other.example/'},'unavailable']]) {
    const {api, reply, requests} = session(); api.current(null);
    const pending = api.refreshZotero(true, true);
    assert.equal(requests[0].url.pathname, '/api/itemTypes');
    reply(0, response, extra); await pending;
    assert.equal(api.connection(), expected); assert.equal(api.result.href, '');
  }
  const off = session('off', libraryUrl), hidden = session('personal', libraryUrl);
  hidden.document.hidden = true;
  for (const ctx of [off, hidden]) {
    await ctx.api.refreshZotero(true, true); assert.equal(ctx.requests.length, 0);
  }
  assert.equal(off.api.connection(), 'off');
  const {api, reply, requests} = session(); api.current(null);
  const probe = api.refreshZotero(true, true); api.current(paper);
  const article = api.refreshZotero(); assert.equal(requests[0].aborted, true);
  reply(1, [], {status:403}); reply(0, types); await Promise.all([probe, article]);
  assert.equal(api.connection(), 'denied'); assert.equal(api.result.recordKey, paper.key);
});

test('a normal paper lookup proves connectivity even on a miss or incomplete search, without an extra probe', async () => {
  for (const [rows, total, status] of [[[item('TEST2345',{DOI:paper.doi})],1,'matched'], [[],0,'missing'], [[],100,'incomplete']]) {
    const {api, requests, reply} = session(); api.current({key:paper.key,doi:paper.doi});
    const pending = api.refreshZotero(true, true);
    reply(0, rows, {responseHeaders:`Total-Results: ${total}`}); await pending;
    assert.equal(api.result.status, status); assert.equal(api.connection(), 'connected');
    assert.equal(Boolean(api.result.href), status==='matched'); assert.equal(requests.length, 1);
  }
});

test('GM JSON and text response shapes must agree for both itemTypes and item lookups', async () => {
  for (const make of [rows=>({response:rows}),rows=>({response:JSON.stringify(rows)}),
    rows=>({response:null,responseText:JSON.stringify(rows)}),rows=>({responseText:JSON.stringify(rows)})]) {
    for (const library of [true,false]) {
      const {api,requests}=session('personal',library?libraryUrl:paper.link);
      const pending=api.refreshZotero(true,true);
      const rows=library?types:[item('TEST2345',{DOI:paper.doi})];
      requests[0].options.onload({status:200,finalUrl:requests[0].options.url,...make(rows)});
      await pending;assert.equal(api.connection(),'connected');assert.equal(api.result.status,library?'connected':'matched');
      assert.equal(Boolean(api.result.href),!library);
    }
  }
  for (const extra of [{response:'<html>'},{responseText:'{}'},{response:'null'},{response:'[]',finalUrl:'http://127.0.0.1:23119/api/other'},
    {response:types,finalUrl:'https://example.org/api/itemTypes'},{response:'not json',responseText:JSON.stringify(types)}]) {
    const {api,requests}=session('personal',libraryUrl);const pending=api.refreshZotero(true,true);
    requests[0].options.onload({status:200,...extra});await pending;assert.equal(api.connection(),'unavailable');
  }
});

test('a manual metadata-only test never replaces or races a paper result', async()=>{
  const {api,requests,reply,document}=session();
  const lookup=api.refreshZotero();api.testConnection();assert.equal(requests.length,1);
  reply(0,[item('TEST2345',{DOI:paper.doi})]);await lookup;const original=api.result.href;
  for (const state of ['connected','denied','unavailable']) {
    const check=api.testConnection();assert.equal(api.testConnection(),check);
    assert.equal(requests.at(-1).url.pathname,'/api/itemTypes');assert.equal(api.result.href,original);
    if (state==='unavailable') requests.at(-1).options.ontimeout();
    else reply(requests.length-1,JSON.stringify(types),{status:state==='denied'?403:200});
    await check;assert.equal(api.connection(),state);assert.equal(api.result.href,original);assert.equal(api.result.status,'matched');
  }
  document.hidden=true;await api.testConnection();assert.equal(requests.length,4);document.hidden=false;
  const stale=api.testConnection();api.current({...paper,key:'other',doi:'10.5555/other'});
  const next=api.refreshZotero();assert.ok(requests[4].aborted);reply(4,types);reply(5,[],{status:403});
  await Promise.all([stale,next]);assert.equal(api.connection(),'denied');assert.equal(api.result.href,'');
});
