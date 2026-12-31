import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const hook = new Script(source.replace('init().catch(() => {});', `return {
  zoteroExportItem, zoteroExportPlan, zoteroExistingIndex, zoteroWriteBatch,
  prepareZoteroExport, writeZoteroExport, zoteroMatch, zoteroTarget,
};`));

const row = (key, extra = {}) => ({ key, title: `Paper ${key}`, doi: `10.5555/${key}`,
  journal: 'Example Journal', publisher: 'Example Press', publishedDate: '2025-01-02',
  authors: ['Alex Example'], authorDetails: [{name:'Alex Example',isFirstAuthor:true}], ...extra });

function session() {
  const requests = [];
  const api = hook.runInNewContext({
    URL, location:new URL('https://journal.example/'), setTimeout, clearTimeout,
    crypto: { randomUUID: () => '01234567-89ab-cdef-0123-456789abcdef' },
    GM_getValue: (_, fallback) => fallback,
    GM_xmlhttpRequest(options) { requests.push(options); return { abort() { options.onabort(); } }; },
  });
  return {api, requests};
}

const respond = (requests, index, response, status = 200, responseHeaders = '') => {
  requests[index].onload({status, response, responseHeaders});
};
const tick = () => new Promise(resolve => setImmediate(resolve));

test('Zotero export maps saved papers to editable journalArticle data and skips exact DOI or URL matches', () => {
  const {api} = session();
  const rows = [row('new'), row('doi-hit'), row('url-hit'), {key:'no-id',title:'No identifier',authors:['Nobody']}];
  const existing = [
    {data:{itemType:'journalArticle', DOI:'10.5555/doi-hit', title:'Old'}},
    {data:{itemType:'journalArticle', url:'https://journal.example/article/url-hit?utm_source=old', title:'Old URL'}},
  ];
  rows[2].doi = '';
  rows[2].link = 'https://journal.example/article/url-hit?utm_source=new';
  const plan = api.zoteroExportPlan(rows, existing);
  assert.equal(plan.items.length, 1);
  assert.equal(plan.skipped, 2);
  assert.equal(plan.invalid, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(plan.items[0])), {
    itemType:'journalArticle', title:'Paper new',
    creators:[{creatorType:'author', name:'Alex Example'}], DOI:'10.5555/new',
    url:'https://doi.org/10.5555/new', publicationTitle:'Example Journal', publisher:'Example Press', date:'2025-01-02',
  });
  const index = api.zoteroExistingIndex(existing);
  assert.ok(index.dois.has('10.5555/doi-hit'));
});

test('Zotero write authorization first reads Server ID, then requests and uses a local write key', async () => {
  const {api, requests} = session();
  const pending = api.zoteroWriteBatch([{itemType:'journalArticle',title:'Paper'}]);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'GET');
  assert.equal(requests[0].url, 'http://127.0.0.1:23119/api/');
  respond(requests, 0, {}, 200, 'Zotero-Server-ID: test-server-id\r\n'); await tick();
  assert.equal(requests.length, 2);
  assert.equal(requests[1].method, 'POST');
  assert.equal(requests[1].url, 'http://127.0.0.1:23119/api/local/authorize');
  assert.equal(requests[1].headers['Zotero-Server-ID'], 'test-server-id');
  respond(requests, 1, {key:'local-write-key',remember:false}); await tick();
  assert.equal(requests.length, 3);
  const endpoint = new URL(requests[2].url);
  assert.equal(endpoint.origin, 'http://127.0.0.1:23119');
  assert.deepEqual(endpoint.pathname.split('/'), ['', 'api', 'users', '0', 'items']);
  assert.equal(endpoint.search + endpoint.hash, '');
  assert.equal(requests[2].headers['Zotero-API-Key'], 'local-write-key');
  assert.equal(requests[2].headers['Zotero-Server-ID'], 'test-server-id');
  assert.match(requests[2].headers['Zotero-Write-Token'], /^[0-9a-z]{32}$/);
  assert.match(requests[2].headers['Content-Type'], /application\/json/);
  respond(requests, 2, {successful:{0:'ABCD2345'},failed:{}});
  const result = await pending;
  assert.deepEqual(result, {successful:{0:'ABCD2345'},failed:{}});
});

test('missing local Server ID rejects writing before authorization', async () => {
  const {api, requests} = session();
  const pending = api.zoteroWriteBatch([{itemType:'journalArticle',title:'Paper'}]);
  respond(requests, 0, {});
  await assert.rejects(pending, /unsupported/);
  assert.equal(requests.length, 1);
});

test('a 401 write authorization is refreshed once, but object failures are not retried', async () => {
  const {api, requests} = session();
  const pending = api.zoteroWriteBatch([{itemType:'journalArticle',title:'Paper'}]);
  respond(requests, 0, {}, 200, 'Zotero-Server-ID: test-server-id\r\n'); await tick();
  respond(requests, 1, {key:'first',remember:true}); await tick();
  assert.equal(requests.length, 3);
  respond(requests, 2, {message:'expired'}, 401); await tick();
  assert.equal(requests.length, 4);
  respond(requests, 3, {key:'second',remember:true}); await tick();
  assert.equal(requests.length, 5);
  respond(requests, 4, {successful:{},failed:{0:{code:400,message:'Invalid title'}}});
  const result = await pending;
  assert.deepEqual(result.failed, {0:{code:400,message:'Invalid title'}});
});

test('batch creation sends at most fifty items per request', async () => {
  const {api, requests} = session();
  const pending = (async () => {
    for (const count of [50, 50, 1]) await api.zoteroWriteBatch(Array.from({length:count},(_,n)=>({itemType:'journalArticle',title:`Paper ${n}`})));
  })();
  respond(requests, 0, {}, 200, 'Zotero-Server-ID: test-server-id\r\n'); await tick();
  respond(requests, 1, {key:'key',remember:true}); await tick();
  for (const index of [2,3,4]) {
    assert.ok(requests[index]);
    assert.equal(JSON.parse(requests[index].data).length, index===4?1:50);
    respond(requests, index, {successful:{0:'ABCD2345'},failed:{}}); await tick();
  }
  await pending;
  assert.equal(requests.length,5);
});

test('lookup and export agree on resolver URLs and excluded records; dates and links are safe', () => {
  const {api} = session();
  const sample = row('a+1',{publishedDate:'',receivedDate:'2021',acceptedDate:'2022',
    link:'https://journal.example/view?id=123&session=private&ref=synthetic#fragment'});
  const item = {key:'TEST2345',data:{itemType:'journalArticle',url:'https://doi.org/10.5555/a%2B1'}};
  assert.equal(api.zoteroMatch([item],api.zoteroTarget(sample)).score,2);
  assert.equal(api.zoteroExportPlan([sample],[item]).skipped,1);
  for (const props of [{deleted:1},{itemType:'attachment'},{itemType:'annotation'},{itemType:'note'},{parentItem:'TEST1234'}]) {
    const excluded = {...item,data:{...item.data,...props}};
    assert.equal(api.zoteroMatch([excluded],api.zoteroTarget(sample)).score,0);
    const [payload] = api.zoteroExportPlan([sample],[excluded]).items;
    assert.equal(payload.date,undefined);
    assert.equal(payload.url,'https://journal.example/view?id=123');
  }
});

test('short pages advance by the actual count and missing pages block creation', async () => {
  for (const missing of [false,true]) {
    const {api,requests} = session();
    const plan = api.prepareZoteroExport([row('hit')]);
    const headers = 'Total-Results: 2\r\n';
    respond(requests,0,[{data:row('other',{itemType:'journalArticle'})}],200,headers); await tick();
    assert.equal(new URL(requests[1].url).searchParams.get('start'),'1');
    respond(requests,1,missing ? [] : [{data:{itemType:'journalArticle',DOI:'10.5555/hit'}}],200,headers);
    if (missing) await assert.rejects(plan,/incomplete/);
    else assert.equal((await plan).skipped,1);
    assert.ok(requests.every(r => r.method === 'GET'));
  }
});

test('an interrupted second batch preserves the confirmed outcome and distinguishes unattempted rows', async () => {
  const {api,requests} = session();
  const work = api.writeZoteroExport(Array.from({length:101},()=>({itemType:'journalArticle'})));
  respond(requests,0,{},200,'Zotero-Server-ID: example\r\n'); await tick();
  respond(requests,1,{key:'example',remember:true}); await tick();
  respond(requests,2,{successful:Array(49).fill('TEST1234'),failed:{49:{code:400}}}); await tick();
  requests[3].onerror();
  assert.deepEqual(structuredClone(await work),{created:49,failed:1,unknown:50,remaining:1,stopped:true});
  assert.equal(requests.length,4);
});
