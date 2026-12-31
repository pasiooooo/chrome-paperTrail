import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Script } from 'node:vm';

const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const hook = new Script(source.replace('init().catch(() => {});', `return {
  mergeDav, parseDavDocument, validDavRow, davSnapshot, makeDavConnection, davFolder, runDav,
  davMeta,
  recordPaper, removePapers, markDavChange, scheduleDav, REVISION_KEY, watchDav,
  DAV_KEY, DAV_META, DAV_STATUS, STORAGE_KEY, LANGUAGE_KEY, THEME_KEY, AUTO_OPEN_KEY,
};`));
const paper = (key, overrides = {}) => ({
  key, doi: key.startsWith('doi:') ? key.slice(4) : '', link: key.startsWith('doi:') ? 'https://doi.org/' + key.slice(4) : key.slice(4),
  sourceUrls: key.startsWith('doi:') ? ['https://journal.example/article/' + key.slice(4).split('/').at(-1)] : [key.slice(4)],
  title: 'Synthetic paper ' + key, authors: [], authorDetails: [], journal: 'Journal', publisher: 'Press',
  firstSeenAt: '2026-12-28T08:00:00.000Z', lastSeenAt: '2026-12-28T08:00:00.000Z',
  openTimes: ['2026-12-28T08:00:00.000Z'], visitCount: 1, evidence: [], ...overrides,
});
const doc = (papers = [], extra = {}) => ({format:'paper-trail/1',papers,cleared:0,deleted:{},edits:Object.fromEntries(papers.map(p=>[p.key,Date.parse(p.lastSeenAt)])),preferences:{
  'paperTrail.language':{value:'auto',at:0},'paperTrail.appearance':{value:'auto',at:0},'paperTrail.autoOpen':{value:true,at:0},
},...extra});
const sandbox = (values = new Map(), request = null, extra = {}) => hook.runInNewContext({
  URL, location:new URL('https://journal.example/article/demo'), TextEncoder, btoa, document:{hidden:false,prerendering:false}, setTimeout:()=>({}), clearTimeout(){},
  GM_getValue:(key, fallback)=>structuredClone(values.has(key) ? values.get(key) : fallback),
  GM_setValue:(key,value)=>values.set(key,structuredClone(value)),
  GM_xmlhttpRequest: request || (()=>assert.fail('unexpected WebDAV request')),
  ...extra,
});

test('merge keeps one DOI paper, unions distinct visit timestamps, and upgrades URL-only history', () => {
  const local = doc([paper('doi:10.5555/demo')]);
  const later = '2026-12-28T10:00:00.000Z';
  const remote = doc([paper('doi:10.5555/demo',{openTimes:[later],firstSeenAt:later,lastSeenAt:later})]);
  const api = sandbox();
  const merged = api.mergeDav(local, remote);
  assert.equal(merged.papers.length,1);
  assert.deepEqual(Array.from(merged.papers[0].openTimes),['2026-12-28T08:00:00.000Z',later]);
  assert.equal(merged.papers[0].visitCount,2);
  assert.equal(api.mergeDav(merged,remote).papers[0].visitCount,2);

  const url = paper('url:https://journal.example/article/demo');
  const doi = paper('doi:10.5555/demo');
  const upgraded = api.mergeDav(doc([url]),doc([doi]));
  assert.equal(upgraded.papers.length,1);
  assert.equal(upgraded.papers[0].doi,'10.5555/demo');
  assert.equal(upgraded.papers[0].visitCount,1);
});

test('delete tombstones suppress old papers but allow a genuinely newer re-open', () => {
  const api = sandbox();
  const old = paper('doi:10.5555/demo');
  const deletedAt = Date.parse('2026-12-28T12:00:00.000Z');
  const hidden = api.mergeDav({ ...doc([]), deleted:{[old.key]:deletedAt} }, doc([old]));
  assert.equal(hidden.papers.length,0);
  const newer = paper('doi:10.5555/demo',{firstSeenAt:'2026-12-28T13:00:00.000Z',lastSeenAt:'2026-12-28T13:00:00.000Z',openTimes:['2026-12-28T13:00:00.000Z']});
  const reopened = api.mergeDav({ ...doc([]), deleted:{[old.key]:deletedAt} }, doc([newer]));
  assert.equal(reopened.papers.length,1);
});

test('malformed or oversized documents are rejected and local snapshots exclude credentials', () => {
  const values = new Map();
  const api = sandbox(values);
  values.set(api.DAV_KEY,api.makeDavConnection('https://dav.example/folder/','alice','synthetic'));
  values.set(api.STORAGE_KEY,[paper('doi:10.5555/demo')]);
  values.set('paperTrail.zoteroScope','groups');
  values.set('paperTrail.onlineLogos',false);
  assert.throws(() => api.parseDavDocument(JSON.stringify({...doc(), ['__proto__']: {}})), /invalid/);
  assert.throws(() => api.parseDavDocument(JSON.stringify(doc([paper('doi:10.5555/wrong', {doi:'10.5555/demo'})]))), /invalid/);
  assert.throws(() => api.parseDavDocument(JSON.stringify(doc([], {preferences:{other:{value:'en',at:0}}}))), /invalid/);
  assert.throws(()=>api.parseDavDocument('x'.repeat(64*1024*1024+1)));
  const snapshot=api.davSnapshot({id:'x',cleared:0,deleted:{},edits:{},clocks:{}});
  assert.equal(snapshot.papers.length,1);
  assert.doesNotMatch(JSON.stringify(snapshot), /alice|dav\.example|Authorization|zoteroScope|onlineLogos/i);
  assert.ok(!JSON.stringify(snapshot).includes(values.get(api.DAV_KEY).auth));
  const embeddedAccount = new URL('https://dav.example/');
  embeddedAccount.username = 'demo';
  assert.throws(()=>api.davFolder(embeddedAccount.href));
  assert.throws(()=>api.davFolder('https://dav.example/folder/?query=test'));
  assert.throws(()=>api.davFolder('http://dav.example/folder/'));
  assert.throws(()=>api.davFolder('https://dav.example/folder/file.json'));
});

test('first sync creates a file with conditional PUT, verifies its ETag, and never sends cookies', async () => {
  const values = new Map();
  const api0 = sandbox(values);
  values.set(api0.DAV_KEY,{id:'connection-1',folder:'https://dav.example/paper-trail/',user:'alice',auth:'basic-token'});
  values.set(api0.DAV_META,{id:'connection-1',stamp:'local',cleared:0,deleted:{},edits:{'doi:10.5555/demo':Date.now()},clocks:{}});
  values.set(api0.DAV_STATUS,{id:'connection-1'});
  values.set(api0.STORAGE_KEY,[paper('doi:10.5555/demo')]);
  const requests=[]; let putBody='';
  const api = sandbox(values, options => {
    requests.push(options);
    return {abort(){}};
  });
  const pending=api.runDav(true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requests.length,1);assert.equal(requests[0].method,'GET');assert.equal(requests[0].url,'https://dav.example/paper-trail/paper-trail-v1.json');
  assert.equal(requests[0].anonymous,true);assert.equal(requests[0].headers.Authorization,'Basic basic-token');
  requests[0].onload({status:404,finalUrl:requests[0].url,responseHeaders:'',responseText:''});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requests.length,2);assert.equal(requests[1].method,'PUT');assert.equal(requests[1].headers['If-None-Match'],'*');assert.equal(requests[1].headers.Cookie,undefined);putBody=requests[1].data;assert.match(putBody,/paper-trail\/1/);
  requests[1].onload({status:201,finalUrl:requests[1].url,responseHeaders:'ETag: "v1"\r\n',responseText:''});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requests.length,3);assert.equal(requests[2].method,'GET');
  requests[2].onload({status:200,finalUrl:requests[2].url,responseHeaders:'ETag: "v1"\r\n',responseText:putBody});
  const result=await pending;assert.equal(result.error,undefined);assert.equal(values.get(api.DAV_STATUS).error,'');
});

function client(reply, extras) {
  const store = new Map(), calls = [];
  const api = sandbox(store, (options) => {
    calls.push(options);
    queueMicrotask(() => {
      const result = reply(options, calls.length, store, api);
      if (result == null) options.onerror();
      else options.onload({finalUrl:options.url, responseHeaders:'ETag: "rev1"', ...result});
    });
    return {abort:options.onabort};
  },extras);
  store.set(api.DAV_KEY,api.makeDavConnection('https://dav.example/folder','demo','synthetic'));
  store.set(api.STORAGE_KEY, [paper('doi:10.5555/local')]);
  return {api, store, calls};
}

test('concurrent edits cause a fresh GET and conditional retry, never an unconditional overwrite', async () => {
  let uploaded;
  const {api,calls,store} = client((req,n) => {
    if (n===1) return {status:200,responseText:JSON.stringify(doc())};
    if (n===2) return {status:412};
    if (n===3) return {status:200,responseHeaders:'ETag: "rev2"',responseText:JSON.stringify(doc([paper('doi:10.5555/peer')]))};
    if (n===4) { uploaded=req.data; return {status:204}; }
    return {status:200,responseText:uploaded};
  });
  const first = api.runDav();
  assert.equal(api.runDav(),first);
  assert.ok((await first).last);
  assert.deepEqual(calls.map(c=>c.method),['GET','PUT','GET','PUT','GET']);
  assert.equal(calls[1].headers['If-Match'],'"rev1"');
  assert.equal(calls[3].headers['If-Match'],'"rev2"');
  assert.deepEqual(JSON.parse(uploaded).papers,store.get(api.STORAGE_KEY));
  assert.equal(store.get(api.STORAGE_KEY).length,2);
});

test('refuses to overwrite broken files, redirects, missing versions, or unreachable folders', async () => {
  for (const [response, error] of [
    [null,'network'], [{status:401},'access'], [{status:403},'access'], [{status:500},'network'],
    [{status:200,responseText:'<html>Sign in</html>'},'invalid'],
    [{status:200,responseText:JSON.stringify(doc()),responseHeaders:'ETag: W/"weak"'},'unsafe'],
    [{status:200,finalUrl:'https://other.example/'},'address'], [{status:404},'missing'],
  ]) {
    const {api,store,calls}=client(()=>response);
    store.set(api.DAV_STATUS,{id:store.get(api.DAV_KEY).id,last:Date.now()});
    const before=structuredClone(store.get(api.STORAGE_KEY));
    assert.equal((await api.runDav()).error,error);
    assert.deepEqual(store.get(api.STORAGE_KEY),before);
    if (error!=='network') await api.runDav(false);
    assert.equal(calls.length,1);
  }
});

test('merge preserves unknown visit counts, separates conflicting DOIs and applies clear cutoffs', () => {
  const api=sandbox(), key='doi:10.5555/a';
  const later='2026-12-28T11:00:00.000Z';
  const old=doc([paper(key,{visitCount:7,openTimes:[]})]);
  const fresh=doc([paper(key,{openTimes:[later,later],lastSeenAt:later,firstSeenAt:later,visitCount:2})]);
  const merged=api.mergeDav(old,fresh);
  assert.equal(merged.papers[0].visitCount,9);
  assert.equal(api.mergeDav(old,merged).papers[0].visitCount,9);
  assert.equal(api.mergeDav({...doc(),cleared:Date.parse(later)-1},merged).papers[0].visitCount,2);
  const shared='https://journal.example/article/a';
  const ambiguous=api.mergeDav(doc([paper(key),paper('url:'+shared)]),doc([paper('doi:10.5555/b',{sourceUrls:[shared]})]));
  assert.equal(ambiguous.papers.length,3);
});

test('sync is opt-in and the scheduled job uses the saved ETag when unchanged', async () => {
  const timers=new Map();const document={hidden:false};
  const {api,store,calls}=client(()=>({status:304}),{document,setTimeout:(fn,ms)=>{timers.set(ms,fn);return ms;},clearTimeout:ms=>timers.delete(ms)});
  const config=store.get(api.DAV_KEY);
  store.delete(api.DAV_KEY);api.scheduleDav();await api.runDav();assert.equal(timers.size,0);
  store.set(api.DAV_KEY,config);document.hidden=true;await api.runDav();assert.equal(calls.length,0);
  document.hidden=false;store.set(api.DAV_STATUS,{id:config.id,stamp:'',revision:null,etag:'"rev1"'});
  await api.runDav(false);assert.equal(calls[0].headers['If-None-Match'],'"rev1"');
  assert.ok(timers.has(300000));api.markDavChange({preference:api.THEME_KEY});
  assert.ok(timers.has(2500));assert.ok(store.get(api.DAV_META).clocks[api.THEME_KEY]);
  assert.equal(calls.length,1);
});

test('disconnecting during a GET prevents all writes; offline edits survive recovery', async () => {
  const stopped=client((_req,_n,store,api)=>{store.delete(api.DAV_KEY);return {status:404};});
  assert.equal((await stopped.api.runDav()).error,'cancelled');assert.equal(stopped.calls.length,1);
  let body;
  const {api,store,calls}=client((req,n)=>{
    if(n===1)return null;
    if(n===2)return {status:404};
    if(n===3){body=req.data;return {status:201};}
    return {status:200,responseText:body};
  });
  assert.equal((await api.runDav()).error,'network');
  store.set(api.STORAGE_KEY,[...store.get(api.STORAGE_KEY),paper('doi:10.5555/added')]);
  api.markDavChange({edited:['doi:10.5555/added']});
  assert.ok((await api.runDav()).last);assert.equal(calls.length,4);
  assert.equal(JSON.parse(body).papers.length,2);
});

test('a selection stages deletion before writing history and finalizes per-paper markers, never a global clear', async () => {
  const writes=[];
  const {api,store,calls}=client(()=>null,{
    GM_setValue(key,value){ writes.push(key); store.set(key,structuredClone(value)); },
  });
  const [a,b,c]=['a','b','c'].map(key=>paper(`doi:10.5555/${key}`));
  store.set(api.STORAGE_KEY,[a,b,c]);
  await api.removePapers(new Set());
  assert.deepEqual(writes,[]);
  await api.removePapers(new Set([a.key,c.key,'missing']));
  assert.deepEqual(writes,[api.DAV_META,api.STORAGE_KEY,api.REVISION_KEY,api.DAV_META]);
  assert.equal(store.get(api.DAV_META).pending,undefined);
  assert.deepEqual(store.get(api.STORAGE_KEY),[b]);
  const meta=store.get(api.DAV_META);
  assert.equal(meta.cleared,0);
  assert.ok(meta.deleted[a.key] && meta.deleted[a.key]===meta.deleted[c.key]);
  assert.ok(meta.deleted['alias:url:'+a.sourceUrls[0]]);
  assert.equal(meta.deleted[b.key],undefined);
  await api.removePapers(new Set([b.key]));
  assert.equal(store.get(api.DAV_META).cleared,0);
  assert.ok(store.get(api.DAV_META).deleted[b.key]);
  assert.deepEqual(calls,[]);
});

test('a failed batch write leaves history and remote deletion markers untouched', async () => {
  const {api,store}=client(()=>null,{GM_setValue(){throw Error('storage full');}});
  const rows=[paper('doi:10.5555/a'),paper('doi:10.5555/b')];
  store.set(api.STORAGE_KEY,rows);
  await assert.rejects(api.removePapers(new Set(rows.map(row=>row.key))),/storage full/);
  assert.equal(store.get(api.STORAGE_KEY),rows);
  assert.equal(store.has(api.DAV_META),false);
});

test('deleting a DOI never deletes a different DOI with the same source URL', async () => {
  const {api,store}=client(()=>null,{Date:class extends Date {
    static now() { return Date.parse('2026-12-28T12:00:00.000Z'); }
  }});
  const a=paper('doi:10.5555/first');
  const b=paper('doi:10.5555/second',{sourceUrls:a.sourceUrls});
  store.set(api.STORAGE_KEY,[a,b]);
  await api.removePapers(a.key);
  const local=api.davSnapshot(store.get(api.DAV_META));
  const result=api.mergeDav(local,doc([a,b]));
  assert.doesNotThrow(()=>api.parseDavDocument(JSON.stringify(result)));
  assert.deepEqual(Array.from(result.papers,r=>r.key),[b.key]);
  const later=api.mergeDav(result,doc([b]));
  assert.deepEqual(Array.from(later.papers,r=>r.key),[b.key]);
  const oldUrl=paper('url:'+a.sourceUrls[0]);
  assert.deepEqual(Array.from(api.mergeDav(local,doc([oldUrl])).papers,r=>r.key),[b.key]);
  assert.equal(api.mergeDav({...local,papers:[]},doc([oldUrl])).papers.length,0);
});

test('a local edit during PUT triggers a fresh merge before touching history', async () => {
  let body;
  const {api,store,calls}=client((req,n,values,ctx)=>{
    if(n===1) return {status:404};
    if(req.method==='PUT') {
      body=req.data;
      if(n===2) {
        values.set(ctx.STORAGE_KEY,[paper('doi:10.5555/local'),paper('doi:10.5555/new')]);
        values.set(ctx.REVISION_KEY,'concurrent');
      }
      return {status:n===2?201:204};
    }
    return {status:200,responseText:body};
  });
  assert.ok((await api.runDav()).last);
  assert.equal(calls.filter(c=>c.method==='PUT').length,2);
  assert.equal(store.get(api.STORAGE_KEY).length,2);
  assert.deepEqual(JSON.parse(body).papers,store.get(api.STORAGE_KEY));
});

test('failed intent, main write, or final marker cannot resurrect or delete the wrong paper', async () => {
  for (const failure of ['intent','history','finalize']) {
    let metaWrites=0;
    const {api,store}=client(()=>null,{
      GM_setValue(key,value) {
        if (key===api.DAV_META && ++metaWrites===(failure==='intent'?1:failure==='finalize'?2:3)) throw Error('quota');
        if (key===api.STORAGE_KEY && failure==='history') throw Error('quota');
        store.set(key,structuredClone(value));
      },
    });
    const saved=paper('doi:10.5555/a');
    store.set(api.STORAGE_KEY,[saved]);
    if (failure==='finalize') await api.removePapers(saved.key);
    else await assert.rejects(api.removePapers(saved.key),/quota/);
    const restarted=sandbox(store);
    const n=failure==='finalize'?0:1;
    assert.equal(store.get(api.STORAGE_KEY).length,n);
    const view=restarted.davSnapshot(restarted.davMeta(store.get(api.DAV_KEY)));
    assert.equal(restarted.mergeDav(view,doc([saved])).papers.length,n);
    assert.equal(Boolean(view.deleted[saved.key]),n===0);
  }
});
