import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const script = new Script(source.replace('init().catch(() => {});', `return {
  readTheme, resolveTheme, THEME_KEY, LOGOS_KEY, CREST_CACHE, institutionIcon, institutionDomain, displayName, pennStateIcon
};`));
function session(values = new Map(), request) {
  return script.runInNewContext({
    URL, setTimeout, clearTimeout, btoa,
    GM_getValue: (k, backup) => structuredClone(values.get(k) ?? backup),
    GM_setValue: (k, value) => values.set(k, structuredClone(value)),
    GM_xmlhttpRequest: request,
  });
}

test('appearance follows browser preference by default, with independent persistent overrides', () => {
  const values = new Map([['paperTrail.language','zh']]);
  const api = session(values);
  assert.equal(api.readTheme(),'auto');
  assert.equal(api.resolveTheme(api.readTheme(),true),'dark');
  assert.equal(api.resolveTheme(api.readTheme(),false),'light');
  for (const mode of ['light','dark']) {
    values.set(api.THEME_KEY,mode);
    assert.equal(api.resolveTheme(session(values).readTheme(),mode !== 'dark'),mode);
  }
  assert.equal(values.get('paperTrail.language'),'zh');
  assert.doesNotMatch(source,/class="language"/);
  assert.match(source,/prefers-color-scheme: dark/);
});

const institution = {name:'Example University',locations:[{kind:'country',code:'US'}]};
const entry = {
  names:[{value:institution.name,types:['ror_display']}], status:'active', types:['education'],
  links:[{type:'website',value:'https://www.example.edu/about'}],locations:[{geonames_details:{country_code:'US'}}],
};

test('icons require a unique exact match and a matching country', () => {
  const {institutionDomain} = session();
  const lookup = (...items) => institutionDomain({items},institution.name,'US');
  assert.equal(lookup(entry),'www.example.edu');
  assert.equal(lookup({...entry,names:[{value:'Another Example University'}]}),'');
  assert.equal(lookup({...entry,locations:[]}), '');
  assert.equal(lookup({...entry,status:'inactive'}), '');
  assert.equal(lookup(entry,{...entry,links:[{type:'website',value:'https://other.example.edu'}]}),'');
  assert.equal(lookup(entry,{...entry,id:'second'}),'');
});

test('coalesced requests, durable image and miss cache, opt-out and expiry', async () => {
  const values = new Map(), calls = [];
  const request = options => {
    calls.push(options);
    const response = options.responseType === 'json' ? {items:[entry]} : Buffer.from(api.pennStateIcon.split(',')[1],'base64');
    options.onload({status:200,response});
  };
  const api = session(values,request);
  const [one,two] = await Promise.all([api.institutionIcon(institution),api.institutionIcon(institution)]);
  assert.equal(one,api.pennStateIcon); assert.equal(one,two); assert.equal(calls.length,2);
  assert.equal(new URL(calls[0].url).searchParams.get('query'),institution.name);
  assert.equal(new URL(calls[1].url).searchParams.get('url'),'https://www.example.edu');
  assert.ok(calls.every(c=>c.anonymous && c.redirect==='error'));
  const restarted = session(values,request);
  assert.equal(await restarted.institutionIcon(institution),one); assert.equal(calls.length,2);
  const miss = {name:'Other University'};
  assert.equal(await restarted.institutionIcon(miss),''); assert.equal(await api.institutionIcon(miss),''); assert.equal(calls.length,3);
  values.set(api.LOGOS_KEY,false);
  assert.equal(await restarted.institutionIcon({name:'New University'}),''); assert.equal(calls.length,3);
  assert.equal(await restarted.institutionIcon(institution),one);
  values.set(api.LOGOS_KEY,true);
  for (const row of values.get(api.CREST_CACHE)) row.expires=0;
  await api.institutionIcon(institution); assert.equal(calls.length,5);
  await api.institutionIcon({name:'Example University, Department, City'}); assert.equal(calls.length,5);
});

test('an existing registry response supplies labels even without an icon; no translation request', async () => {
  const values = new Map(), calls = [];
  const localized = {...entry, names:[
    {lang:'en',types:['ror_display'],value:institution.name},
    {lang:'zh',types:['acronym'],value:'例大'},
    {lang:'zh',types:['label'],value:'示例大学'},
  ]};
  const api = session(values, options => {
    calls.push(new URL(options.url).hostname);
    options.onload(options.responseType === 'json' ? {status:200,response:{items:[localized]}} : {status:404});
  });
  assert.equal(await api.institutionIcon(institution),'');
  const [cached] = values.get(api.CREST_CACHE);
  assert.deepEqual(cached.labels,{en:institution.name,zh:'示例大学'});
  const restarted = session(values, () => { calls.push('unexpected'); });
  assert.equal(await restarted.institutionIcon(institution),'');
  assert.equal(restarted.displayName('institution',institution.name,'zh',cached),'示例大学');
  assert.equal(restarted.displayName('institution',institution.name,'zh',{icon:''}),institution.name);
  assert.deepEqual(calls,['api.ror.org','t2.gstatic.com']);
  const labels = {};
  assert.equal(api.institutionDomain({items:[localized]},institution.name,'CN',labels),'');
  assert.deepEqual(labels,{});
});

test('a legacy hit can gain its ROR website without fetching the icon again; opt-out prevents lookups', async () => {
  const values=new Map(), urls=[];
  const api=session(values,options=>{
    urls.push(options.url);
    options.onload({status:200,response:{items:[entry]}});
  });
  values.set(api.CREST_CACHE,[{key:'example university|US',icon:api.pennStateIcon,expires:Date.now()+60000}]);
  values.set(api.LOGOS_KEY,false);
  assert.equal(await api.institutionIcon(institution,true),api.pennStateIcon);
  assert.equal(urls.length,0);
  values.set(api.LOGOS_KEY,true);
  assert.equal(await api.institutionIcon(institution,true),api.pennStateIcon);
  assert.equal(values.get(api.CREST_CACHE)[0].website,'https://www.example.edu/about');
  assert.equal(await api.institutionIcon(institution,true),api.pennStateIcon);
  assert.deepEqual(urls.map(url=>new URL(url).hostname),['api.ror.org']);
  for(const value of ['javascript:bad()', ['https://name','www.example.edu/'].join('@'),'file:///unknown']) {
    const detail={};
    assert.equal(api.institutionDomain({items:[{...entry,links:[{type:'website',value}]}]},institution.name,'US',{},detail),'');
    assert.equal(detail.website,undefined);
  }
});
