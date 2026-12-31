import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const script = new Script(source.replace('init().catch(() => {});', `return {
  STORAGE_KEY, REVISION_KEY, LIBRARY_URL, libraryMode, academicPage, init, trackCurrentPage,
  listenForHistory, loadRecords, saveRecords, catchUp, get rows() { return records; },
  affiliationView, authorUnits, displayName, libraryDirectory, bundledSchools, institutionDomain,
  locationTree,
};`));
function tab(url, options = {}) {
  return script.runInNewContext({ URL, location: new URL(url), document: {}, ...options });
}
const api = tab('https://journal.example/article/1');
const rules = (name) => Array.from(source.matchAll(new RegExp(`^// @${name} +/(.*)/$`, 'gm')), m => new RegExp(m[1]));
const include = rules('include'), exclude = rules('exclude');
const admitted = (url) => include.some(r => r.test(url)) && !exclude.some(r => r.test(url));

test('academic route gate accepts article, chapter, repository, citation and supported researcher URLs', () => {
  for (const url of [
    'https://www.sciencedirect.com/science/article/pii/TEST',
    'https://www.sciencedirect.com/science/chapter/referencework/abs/pii/TEST',
    'https://www.nature.com/articles/example', 'https://link.springer.com/chapter/10.5555/demo',
    'https://agupubs.onlinelibrary.wiley.com/doi/10.5555/example',
    'https://pubmed.ncbi.nlm.nih.gov/12345678/', 'https://arxiv.org/abs/2501.12345',
    'https://ieeexplore.ieee.org/document/12345678', 'https://kns.cnki.net/kcms2/article/abstract?filename=EXAMPLE',
    'https://www.scopus.com/authid/detail.uri?authorId=1234567890', 'https://scholar.google.com/citations?user=example01',
    'https://orcid.org/0000-0000-0000-001X', 'https://faculty.example.edu/people/test',
    'https://repository.example.edu/handle/123/4', 'https://independent.example/doi/10.5555/demo',
  ]) {
    assert.ok(admitted(url), `metadata: ${url}`);
    assert.ok(tab(url).academicPage(), `runtime: ${url}`);
  }
  const uncommon = 'https://example.edu/paper/1';
  assert.ok(admitted(uncommon));
  assert.ok(tab(uncommon, {document:{head:{children:[{localName:'meta',name:'citation_title',content:'Example'}]}}}).academicPage());
  assert.ok(tab(uncommon, {document:{scripts:[{type:'application/ld+json',textContent:'{"@type":"ScholarlyArticle"}'}]}}).academicPage());
});

test('unrelated pages never initialize storage, DOM collection or controls', async () => {
  for (const url of ['https://x.com/a/article/10.5555/demo','https://mail.example/inbox','https://shop.example/checkout']) assert.ok(!admitted(url));
  for (const url of ['https://news.example/article/1','https://www.example.edu/','https://shop.example/cart', 'https://github.com/robots.txt']) {
    const page = tab(url, {GM_getValue:assert.fail,GM_setValue:assert.fail,GM_addValueChangeListener:assert.fail});
    assert.ok(!page.libraryMode); assert.ok(!page.academicPage()); await page.init();
  }
  assert.equal(tab('https://www.sciencedirect.com/search?query=soil').academicPage(),false);
  const library = tab(api.LIBRARY_URL, {GM_getTab:assert.fail,GM_setValue:assert.fail});
  assert.ok(library.libraryMode); await library.trackCurrentPage();
});

test('unchanged revisions skip whole-history reads; actual, missed and legacy events reach the reader', async () => {
  const storage = new Map([[api.STORAGE_KEY,[{key:'a',title:'Original'}]]]);
  const events = new Map(); let reads=0, writes=0;
  const reader=tab('https://journal.example/article/1',{
    document:{addEventListener(){}},window:{addEventListener(){}},
    GM_getValue(key, fallback) { if (key===api.STORAGE_KEY) reads++; return structuredClone(storage.get(key) ?? fallback); },
    GM_setValue(key, value) { if (key===api.STORAGE_KEY) writes++; storage.set(key,structuredClone(value)); },
    GM_addValueChangeListener(key, fn) { events.set(key,fn); },
  });
  reader.listenForHistory(); reader.loadRecords(); await reader.saveRecords();
  assert.equal(typeof storage.get(api.REVISION_KEY),'string');
  const before=reads;
  for (let i=0;i<100;i++) reader.catchUp();
  assert.equal(reads,before);
  const next=[{key:'a',title:'Corrected'}]; storage.set(api.STORAGE_KEY,next);
  events.get(api.STORAGE_KEY)(api.STORAGE_KEY,null,structuredClone(next),true);
  assert.equal(reader.rows[0].title,'Corrected');
  storage.set(api.REVISION_KEY,'changed'); reader.catchUp();
  storage.set(api.STORAGE_KEY,[{key:'a',title:'Missed signal'}]); storage.set(api.REVISION_KEY,'changed-again');
  reader.catchUp(); assert.equal(reader.rows[0].title,'Missed signal');
  storage.delete(api.REVISION_KEY); storage.set(api.STORAGE_KEY,[]); reader.catchUp();
  assert.equal(reader.rows.length,0); assert.equal(writes,1);
});

const byline = (raw) => ({name:'Example Person',affiliations:[raw]});
test('local campuses distinguish exact identities in both languages, without rewriting saved addresses', () => {
  const rows=['China University of Mining and Technology (Beijing), Beijing, China',
    '中国矿业大学（北京），北京，中国','China University of Mining and Technology, Xuzhou, China'].map((raw,i)=>({key:String(i),authorDetails:[byline(raw)]}));
  const before=structuredClone(rows);
  const campuses=api.libraryDirectory(rows,'institution','zh');
  assert.deepEqual(Array.from(campuses,c=>[c.shown,c.count]),[['中国矿业大学（北京）',2],['中国矿业大学',1]]);
  assert.equal(api.affiliationView(rows,'institution','CUMTB').rows.length,2);
  assert.equal(api.displayName('institution','China University of Mining & Technology - Beijing','zh'),'中国矿业大学（北京）');
  assert.equal(api.displayName('institution','中国地质大学（武汉）','en'),'China University of Geosciences (Wuhan)');
  assert.equal(api.displayName('institution','China University of Petroleum (East China)','zh'),'中国石油大学（华东）');
  assert.deepEqual(rows,before);
  const campusesUS=['Berkeley','Davis','Irvine','Los Angeles','Merced','Riverside','San Diego','San Francisco','Santa Barbara','Santa Cruz'];
  const translations=new Set();
  for (const city of campusesUS) {
    const full=`University of California, ${city}`;
    const [unit]=api.authorUnits(byline(`Department of Science, ${full}, CA, USA`));
    assert.equal(unit.name,full);
    const zh=api.displayName('institution',`UC ${city}`,'zh');
    assert.match(zh,/加利福尼亚大学.+分校/); translations.add(zh);
    assert.equal(api.displayName('institution',zh,'en'),full);
  }
  assert.equal(translations.size,10);
  assert.equal(api.displayName('institution','UCD','zh',{country:'IE'}),'UCD');
});

test('suburbs and campus postal labels stay readable without entering the city directory', () => {
  for(const suffix of ['Crawley WA 6009, Australia','Crawley, WA 6009 Australia','Crawley, W.A. 6009, AUS','Crawley, WA 6009, AU, Australia','Crawley, WA 6009, Australia (AU)']) {
    const [unit]=api.authorUnits(byline('University of Western Australia, '+suffix));
    assert.equal(unit.locality,''); assert.equal(unit.addressNote,'Crawley'); assert.equal(unit.postal,'6009');
    const target={kind:'region',country:'AU'};
    assert.equal(api.displayName('location',unit.locations[0].name,'zh',target),'西澳大利亚州');
    assert.equal(unit.locations[1].code,'AU');
  }
  assert.equal(api.displayName('location','Crawley','zh'),'克劳利');
  const [psu]=api.authorUnits(byline('Pennsylvania State University, University Park PA 16802, USA'));
  assert.equal(psu.name,'Pennsylvania State University'); assert.equal(psu.locality,'');
  assert.equal(psu.addressNote,'University Park');
  const rows=[{key:'1',authorDetails:[byline(psu.raw),byline('University of Western Australia, Crawley WA 6009, Australia')]}];
  assert.deepEqual(Array.from(api.libraryDirectory(rows,'location','en'),r=>r.kind),['region','country','region','country']);
  const [canada]=api.authorUnits(byline('University of Toronto, Toronto ON M5S 1A1, Canada'));
  assert.equal(canada.locality,'Toronto'); assert.equal(canada.postal,'M5S 1A1');
});

test('local school icons are genuine PNGs and HK registry codes stay institution-specific', () => {
  for(const name of ['Hong Kong Polytechnic University','Tongji University']) {
    const {icon,website}=api.bundledSchools.get(name);
    const png=Buffer.from(icon.split(',')[1],'base64');
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a'); assert.equal(png.readUInt32BE(16),32);
    assert.ok(website.startsWith('https://www.'));
  }
  const name='Hong Kong Polytechnic University';
  const payload={items:[{status:'active',types:['education'],names:[{value:name}],locations:[{geonames_details:{country_code:'HK'}}],links:[{type:'website',value:'https://www.polyu.edu.hk/'}]}]};
  assert.equal(api.institutionDomain(payload,name,'CN'),'www.polyu.edu.hk');
  assert.equal(api.institutionDomain(payload,name,'US'),'');
  assert.equal(api.institutionDomain(payload,'Tongji University','CN'),'');
});

test('library index counts papers once and never joins a bare author name across papers', () => {
  const rows=[1,2].map(i=>({key:String(i),title:'Study '+i,journal:'Journal',publisher:'Press',authorDetails:[byline('Tongji University, Shanghai, China'),byline('同济大学，上海，中国')]}));
  for(const type of ['journal','publisher','institution']) assert.deepEqual(Array.from(api.libraryDirectory(rows,type,'en'),r=>r.count),[2]);
  assert.equal(api.libraryDirectory(rows,'author','en').length,4);
  assert.equal(api.libraryDirectory(rows,'location','zh').length,2);
  assert.ok(api.libraryDirectory(rows,'institution','en')[0].searchKey.includes('同济大学'));
});

test('membership comes from individual bylines, not a primary site or a bare name', () => {
  const river = 'River University, Toronto, ON, Canada';
  const hill = 'Hill University, Toronto, Canada';
  const west = 'River University, Vancouver, BC, Canada';
  const name = 'Demo Author';
  const identified = (...affiliations) => ({name, orcid:'0000-0000-0000-001X', affiliations});
  const rows = [
    {key:'a', lastSeenAt:'2026-01-01', authorDetails:[identified(river, hill, west), {name, affiliations:[river]}]},
    {key:'b', lastSeenAt:'2026-01-02', authorDetails:[identified(west), {name, affiliations:[hill]}]},
    {key:'c', lastSeenAt:'2026-01-03', authorDetails:[identified(), {name, affiliations:['Field University']}]},
  ];
  const before = structuredClone(rows);
  for (const locale of ['en', 'zh']) {
    const grouped = (type, mode) => Array.from(api.libraryDirectory(rows, type, locale, mode));
    const scholars = grouped('author', 'institution');
    assert.equal(new Set(scholars.map(e=>e.id)).size, 4);
    assert.equal(scholars.filter(e=>e.section.label==='River University').length, 2);
    const linked = scholars.find(e=>e.count===2);
    assert.equal(linked.section.label,'River University');
    assert.equal(linked.lastSeenAt,'2026-01-02');
    assert.equal(scholars.filter(e=>e.id===linked.id).length, 3);
    assert.equal(scholars.filter(e=>!e.section.key).length, 1);
    const city = grouped('author', 'city');
    assert.equal(city.filter(e=>e.section.label==='Toronto').length,3);
    assert.equal(city.find(e=>e.section.label==='Vancouver').count,2);
    assert.equal(city.filter(e=>!e.section.key).length,2);
    assert.ok(city.filter(e=>e.section.label==='Toronto').every(e=>e.count===1));
    const schools = grouped('institution','city').filter(e=>e.label==='River University');
    assert.deepEqual(schools.map(e=>[e.section.label,e.count]),[['Toronto',1],['Vancouver',2]]);
    assert.equal(new Set(schools.map(e=>e.id)).size,1);
    assert.equal(grouped('institution','country').find(e=>e.label==='River University').count,2);
    assert.equal(grouped('institution','region').filter(e=>!e.section.key).length,1);
  }
  assert.deepEqual(rows,before);
});

test('scholar roles filter individual bylines before counting, grouping and sorting', () => {
  const identity = { name:'Alex Example', orcid:'0000-0000-0000-001X' };
  const place = city => [`Example University, ${city}, Canada`];
  const rows = [
    {key:'a',lastSeenAt:'2026-01-01',authorDetails:[{...identity,affiliations:place('Toronto')},
      {name:'Co First',isCoFirstAuthor:true},{name:'Contact A',isCorrespondingAuthor:true}]},
    {key:'b',lastSeenAt:'2026-01-02',authorDetails:[{name:'Dual Role',isCorrespondingAuthor:true},
      {...identity,name:'A. Example',isCorrespondingAuthor:true,affiliations:place('Vancouver')}]},
    {key:'c',lastSeenAt:'2026-01-03',authorDetails:[{name:'Lead'},
      {...identity,affiliations:['Other University, Dublin, Ireland']},{name:'Middle'}]},
    {key:'d',lastSeenAt:'2026-01-04',authors:['Legacy First','Legacy Middle']},
  ];
  const before=structuredClone(rows);
  const directory=(role,mode='none')=>Array.from(api.libraryDirectory(rows,'author','en',mode,role));
  const names=role=>directory(role).map(e=>e.label).sort();
  assert.deepEqual(names('first'),['Alex Example','Co First','Dual Role','Lead','Legacy First']);
  assert.deepEqual(names('corresponding'),['Alex Example','Contact A','Dual Role']);
  assert.deepEqual(names('both'),['Dual Role']);
  assert.deepEqual(names('either'),['Alex Example','Co First','Contact A','Dual Role','Lead','Legacy First']);
  const alex=(role,mode)=>directory(role,mode).filter(e=>e.label===identity.name);
  assert.deepEqual(alex('either').map(e=>[e.count,e.lastSeenAt]),[[2,'2026-01-02']]);
  assert.equal(alex('corresponding')[0].row.key,'b');
  assert.equal(alex('all')[0].count,3);
  assert.deepEqual(alex('first','city').map(e=>e.section.label),['Toronto']);
  assert.deepEqual(alex('corresponding','city').map(e=>e.section.label),['Vancouver']);
  assert.deepEqual(alex('either','institution').map(e=>[e.section.label,e.count]),[['Example University',2]]);
  assert.equal(alex('both','country').length,0);
  assert.deepEqual(rows,before);
});

test('location paths keep verified parents, peer order and distinct papers, without inventing cities', () => {
  const rows = [['Toronto, Canada','Ottawa, ON, Canada'],['Toronto, Ontario, Canada'],['Canada'],
    ['Springfield, MA, USA'],['Springfield, IL, USA'],['University Park, PA 16802, USA'],['Shanghai, China'],
    ['Jilin, Jilin, China']].map((sites,i) => ({key:String(i),authorDetails:sites.map(s=>byline('Field University, '+s))}));
  const before = structuredClone(rows);
  for (const locale of ['en','zh']) {
    const entries = api.libraryDirectory(rows, 'location', locale);
    const labels = (...terms) => {
      const tree = api.locationTree(entries, terms, (a,b)=>a.label.localeCompare(b.label));
      const walk = nodes => Array.from(nodes,n=>[n.entry.label,n.entry.count,walk(n.children)]);
      return walk(tree);
    };
    assert.deepEqual(labels('canada'),[['Canada',3,[['Ontario',2,[['Ottawa',1,[]],['Toronto',2,[]]]]]]]);
    assert.deepEqual(labels('多伦多'),[['Canada',3,[['Ontario',2,[['Toronto',2,[]]]]]]]);
    assert.deepEqual(labels('springfield','illinois'),[['United States',3,[['Illinois',1,[['Springfield',1,[]]]]]]]);
    assert.equal(labels('springfield')[0][2].length,2);
    assert.deepEqual(labels('university','park'),[]);
    assert.deepEqual(labels('shanghai'),[['China',2,[['Shanghai',1,[]]]]]);
    assert.deepEqual(labels('jilin'),[['China',2,[['Jilin',1,[['Jilin',1,[]]]]]]]);
    const groups = api.libraryDirectory(rows,'institution',locale,'region');
    assert.ok(groups.some(e=>e.section.label==='Shanghai'));
    for (const e of entries) assert.equal(api.affiliationView(rows,'location',e.label,'all',e).rows.length,e.count,e.label);
  }
  assert.deepEqual(rows,before);
});
