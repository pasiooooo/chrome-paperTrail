import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const source=readFileSync(new URL('../paperTrail.user.js',import.meta.url),'utf8');
const api=new Script(source.replace('init().catch(() => {});', `return {
  collapseByline, reconcileByline, mergeByline, person, validOrcid, resolveCredits, authorIndex,
  affiliationView, authorUnits, directoryPlaces, displayName, bylineKey, metaByline, authorSummary, libraryDirectory,
  use(rows) { syncRecords(rows,true); }, addMeta(values) { metaSnapshot=values; },
};`)).runInNewContext({URL,location:new URL('https://journal.example/article/a')});
const ids=['0000-0000-0000-001X','0000-0000-0000-0028'];
const names=['Alex Example','Robin Sample','李示例','Renée Muster','Chris Demo'];
const author=(name,i)=>api.person(name,{orcid:ids[i]});
const roster=(list)=>Array.from(list,p=>p.name);
const repeat=(list,n)=>Array.from({length:n},()=>structuredClone(list)).flat();
const identity = ({name,orcid,isFirstAuthor,isCorrespondingAuthor})=>[name,orcid,!!isFirstAuthor,!!isCorrespondingAuthor];

test('mirror multiplicity and nesting cannot change byline order, owner or visit history',()=>{
  for(let width=2;width<=names.length;width++) for(let copies=1;copies<=8;copies++) for(let owner=0;owner<width;owner++) {
    const base=names.slice(0,width).map(author);
    for(const mirrors of [repeat(base,copies),base.flatMap(p=>repeat([p],copies))]) {
      mirrors.findLast(a=>a.name===names[owner]).isCorrespondingAuthor=true;
      const restored=api.collapseByline(mirrors);
      const authors=api.reconcileByline(base,[restored],new Map());
      const expected=base.map((p,i)=>[p.name,p.orcid,!i,i===owner]);
      assert.deepEqual(Array.from(authors,identity),expected);
      const old={authorDetails:mirrors,visitCount:7,lastSeenAt:'2024-02-29'}, snapshot=structuredClone(old);
      const repaired=api.mergeByline(old,{authorDetails:authors});
      assert.deepEqual(Array.from(repaired,identity),expected);
      assert.deepEqual(Array.from(api.mergeByline({authorDetails:repaired},{authorDetails:authors}),identity),expected);
      assert.deepEqual(old,snapshot);
    }
  }
});

test('a conflicting identity, an anonymous homonym or an ambiguous role note is never a unique owner',()=>{
  for(const name of names) for(const reverse of [false,true]) {
    const pair=[author(name,0),author(name,1)]; if(reverse) pair.reverse();
    assert.equal(api.collapseByline(pair).length,2);
    assert.equal(api.collapseByline([api.person(name),api.person(name)]).length,2);
    const note=new Map([['cor',{content:`Correspondence to ${name}`,corresponding:true}]]);
    const out=api.reconcileByline(pair,[[{...api.person(name),isCorrespondingAuthor:true}]],note);
    assert.ok(out.every(a=>!a.isCorrespondingAuthor));
    const bad=api.reconcileByline([pair[0]],[[{...pair[1],isCorrespondingAuthor:true}]],new Map());
    assert.equal(bad[0].orcid,pair[0].orcid);assert.ok(!bad[0].isCorrespondingAuthor);
  }
});

test('single-digit ORCID corruption fails verification and parallel metadata never guesses a missing owner',()=>{
  for(const id of ids) {
    const bare=id.replaceAll('-','');
    for(let i=0;i<16;i++) for(const c of '0123456789X') if(c!==bare[i]) {
      assert.equal(api.validOrcid(bare.slice(0,i)+c+bare.slice(i+1)),'');
    }
    assert.equal(api.validOrcid('https://orcid.org/'+id+'?ref=fixture'),id);
  }
  for(let n=2;n<=5;n++) for(let m=0;m<=n;m++) {
    const values=names.slice(0,n).map(n=>['citation_author',n]);
    for(let i=0;i<m;i++) values.push(['citation_author_email',['person'+i,'example.invalid'].join('@')]);
    api.addMeta(values);const authors=api.metaByline();assert.deepEqual(roster(authors),names.slice(0,n));
    authors.forEach((a,i)=>assert.deepEqual(Array.from(a.emails),m===n?[['person'+i,'example.invalid'].join('@')]:[]));
  }
});

test('replayed source fields stay stable; first and corresponding credit are local to each byline',()=>{
  for(const name of names) for(const bit of [false,true]) for(const shared of [false,true]) {
    const first=api.person('Other Contributor');const a={...author(name,0),isCorrespondingAuthor:bit,isCoFirstAuthor:shared};
    const record={authorDetails:[first,a]};const later={authorDetails:[first,author(name,0)]};
    const out=api.mergeByline(record,later);assert.equal(out[1].isFirstAuthor,shared);assert.equal(out[1].isCorrespondingAuthor,bit);
    const index=api.authorIndex([{key:'a',...record},{key:'b',...later}]);
    const group=index.byPaper.get('a')[1].group;assert.equal(group.refs.length,2);
    assert.ok(!index.byPaper.get('b')[1].author.isCorrespondingAuthor);
  }
});

test('the cache follows live history generations, and different campuses and countries keep distinct addresses',()=>{
  const sites=[['Toronto ON M5S 1A1, Canada','Toronto','CA'],['London, UK','London','GB'],['Perth WA 6000, Australia','Perth','AU'],['Boulder CO, USA','Boulder','US'],['Minneapolis MN, USA','Minneapolis','US']];
  const author={name:names[0],affiliations:sites.map(([place])=>'Example University, '+place)};
  const rows=[{key:'a',authorDetails:[author]}];api.use(rows);
  author.affiliations.push('Example University, Crawley WA 6009, Australia');
  assert.equal(api.authorUnits(author).length,sites.length+1);
  assert.equal(api.affiliationView(rows,'location','Crawley','all',{kind:'city',country:'AU'}).rows.length,0);
  for(const [,name,country] of sites) {
    const context={kind:'city',country};
    const view=api.affiliationView(rows,'location',name,'all',context);
    assert.equal(view.rows.length,1,name);assert.equal(view,api.affiliationView(rows,'location',name,'all',context));
    assert.equal(api.affiliationView(rows,'location',name,'all',{...context,country:'FR'}).rows.length,0);
  }
  const before=api.authorIndex(rows);assert.equal(api.authorIndex(rows),before);
  const empty=[];api.use(empty);assert.equal(api.authorIndex(empty).groups.length,0);
  assert.equal(api.affiliationView(empty,'institution','Example University').rows.length,0);
  api.use(rows);assert.notEqual(api.authorIndex(rows),before);
});

test('mixed repeats collapse only when every position follows the same run and period',()=>{
  for(let width=2;width<=5;width++) for(let run=1;run<=4;run++) for(let block=1;block<=4;block++) {
    const expected=names.slice(0,width);
    const list=repeat(expected.flatMap(name=>repeat([api.person(name)],run)),block);
    assert.deepEqual(roster(api.collapseByline(list)),expected);
    if (run*block>1) {
      const incomplete=list.slice(1);
      assert.deepEqual(roster(api.collapseByline(incomplete)),roster(incomplete));
    }
  }
});

test('flattened copies are redundant; unknown localities survive as text, not cities', () => {
  for (const city of ['Zurich', 'Fictional Borough']) for (const group of ['Water Group', 'Field Research Team']) {
    const org = 'Department of Geology';
    const raw = `${org}, ${group}, ${city}, Switzerland`;
    const shorter = raw.replaceAll(',', '');
    const hospital = `${org} Hospital`;
    for (const list of [[raw, shorter, hospital], [hospital, shorter, raw]]) {
      const units = api.authorUnits({ affiliations: repeat(list, 3) });
      assert.deepEqual(roster(units).sort(), [org, hospital]);
      const unit = units.find(u => u.name === org);
      assert.equal(unit.description, group);
      assert.deepEqual(Array.from(unit.locations, p => p.name), city === 'Zurich' ? [city, 'Switzerland'] : ['Switzerland']);
      if (city !== 'Zurich') assert.equal(unit.addressNote, city);
    }
  }
});

test('repeated homonyms retain a separate position, contact and credit for each verified identity', () => {
  for (const name of names) for (const copies of [1, 2, 4]) for (const reverse of [false, true]) {
    const pair = ids.map((orcid, i) => api.person(name, { orcid, emails: [[`person${i}`, 'example.invalid'].join('@')] }));
    if (reverse) pair.reverse();
    const list = repeat(pair, copies);
    list.at(-1).isCorrespondingAuthor = true;
    const reduced = api.collapseByline(list);
    assert.deepEqual(Array.from(reduced, a => [a.orcid, ...a.emails, !!a.isCorrespondingAuthor]),
      pair.map((a, i) => [a.orcid, ...a.emails, i === 1]));
    assert.deepEqual(api.collapseByline(reduced), reduced);
  }
});

test('an article contribution survives replays without becoming a shared profile position', () => {
  for (const name of names) for (const contribution of ['Supervision.', 'Data curation.', '写作与审阅']) {
    const person = author(name, 0);
    const row = { key: 'one', authorDetails: [{...person, contribution}] };
    const peer = { key: 'two', authorDetails: [person] };
    const merged = api.mergeByline(row, peer);
    assert.equal(merged[0].contribution, contribution);
    const index = api.authorIndex([{...row, authorDetails: merged}, peer]);
    assert.equal(index.groups.length, 1);
    assert.equal(index.byPaper.get('two')[0].author.contribution, undefined);
    assert.deepEqual(Array.from(merged[0].roles), []);
    const update = { authorDetails: [{...person, contribution: 'Revised credit.'}] };
    assert.equal(api.mergeByline(row, update)[0].contribution, 'Revised credit.');
  }
});

test('upgrading a names-only roster never appends verified homonyms as extra positions', () => {
  for (const name of names) for (const reverse of [true, false]) {
    const pair = [author(name, 0), author(name, 1)];
    if (reverse) pair.reverse();
    const old = { authors: [name, name] };
    const current = { authorDetails: pair };
    const repaired = api.mergeByline(old, current);
    assert.deepEqual(Array.from(repaired, a => a.orcid), pair.map(a => a.orcid));
    assert.deepEqual(api.mergeByline({authorDetails: repaired}, current), repaired);
  }
});

test('company suffixes and university names cannot become a campus or locality on their own', () => {
  const rows = [
    ['Test Plant, Example Power Co., Ltd., Sampletown, China', 'Example Power Co., Ltd.', 'Sampletown'],
    ['Faculty of Engineering, Universitas Contoh, Jl. Demo 5, District, Kota Contoh 12345, Indonesia', 'Universitas Contoh', 'Kota Contoh'],
    ['Example Field Laboratory, Ministry of Science, Example City, China', 'Ministry of Science', 'Example City'],
  ];
  for (const [raw, name, city] of rows) {
    const [unit] = api.authorUnits({ affiliations:[raw] });
    assert.equal(unit.name, name); assert.equal(unit.raw, raw); assert.equal(unit.addressNote, city);
    assert.deepEqual(Array.from(api.directoryPlaces(unit), p => p.kind), ['country']);
  }
});

test('verified bilingual aliases repair only the complete bare alternating list, not a partial or identified roster', () => {
  const incoming = ['李明','王宁'].map((name,i)=>api.person(name,{aliases:[names[i]]}));
  const old = incoming.flatMap(p=>[api.person(p.name),api.person(p.aliases[0])]);
  const merge = authorDetails => api.mergeByline({authorDetails},{authorDetails:incoming});
  assert.deepEqual(roster(merge(old)),roster(incoming));
  assert.equal(merge(old.slice(0,3)).length,3);
  assert.equal(merge(old.map((p,i)=>i===1?author(p.name,0):p)).length,4);
});

const sourceRow=(key,person)=>({key,title:'Paper '+key,visitCount:1,lastSeenAt:'2025-01-0'+key,authorDetails:[person]});
test('profile projection is independent of visit order and preserves original addresses and article roles',()=>{
  const one=sourceRow('1',{...api.person('A. Example',{orcid:ids[0],affiliations:['River University']}),isCorrespondingAuthor:true});
  const two=sourceRow('2',{...api.person(names[0],{orcid:ids[0],affiliations:['Department of Earth Sciences, River University, London, UK']}),contribution:'Writing'});
  const three=sourceRow('3',api.person(names[0],{orcid:ids[0],affiliations:['Water Laboratory, River University, London, UK']}));
  const saved=structuredClone([one,two,three]);let expected;
  for(const rows of [[one,two,three],[three,two,one],[two,one,three]]) {
    const index=api.authorIndex(rows);assert.equal(index.groups.length,1);
    const {info,units}=api.authorSummary(index.groups[0]);
    assert.equal(info.name,names[0]);assert.equal(info.contribution,undefined);assert.equal(info.isCorrespondingAuthor,undefined);
    assert.equal(units.length,1);assert.equal(units[0].unit.name,'River University');
    assert.equal(units[0].unit.locations[0].name,'London');assert.match(units[0].unit.description,/Earth Sciences.*Water Laboratory/);
    assert.equal(units[0].evidence.length,3);
    const view=JSON.stringify([info,units.map(e=>e.unit)]);expected??=view;assert.equal(view,expected);
    const [entry]=api.libraryDirectory(rows,'author','en');assert.equal(entry.label,names[0]);assert.equal(entry.lastSeenAt,three.lastSeenAt);
  }
  assert.deepEqual(structuredClone([one,two,three]),saved);
});

test('an incomplete school label cannot choose between two campuses or two different people',()=>{
  const rows=['River University','River University, London, UK','River University, Toronto, Canada'].map((aff,i)=>
    sourceRow(String(i+1),api.person(names[0],{orcid:ids[0],affiliations:[aff]})));
  const other=sourceRow('4',api.person(names[0],{affiliations:['River University, London, UK']}));
  const index=api.authorIndex([...rows,other]);assert.equal(index.groups.length,2);
  const {units}=api.authorSummary(index.byPaper.get('1')[0].group);
  assert.equal(units.length,3);assert.ok(units.every(e=>e.evidence.length===1));
});

test('two competing email bridges are rejected together regardless of paper and email order',()=>{
  const emails=['a','b'].map(s=>[s,'example.invalid'].join('@'));
  const one=sourceRow('1',api.person(names[0],{orcid:ids[0],emails:[emails[0]]}));
  const two=sourceRow('2',api.person(names[0],{orcid:ids[1],emails:[emails[1]]}));
  for(const list of [emails,[...emails].reverse()]) {
    const weak=sourceRow('3',api.person(names[0],{emails:list}));
    for(const order of [[one,weak,two],[two,one,weak],[weak,two,one]])assert.equal(api.authorIndex(order).groups.length,3);
  }
});

test('replaying a partial byline never downgrades a full name or reorders previously saved evidence',()=>{
  const a=api.person(names[0],{orcid:ids[0],affiliations:['River University, London, UK','Ice Institute, Bern, Switzerland']});
  const b=api.person('A. Example',{orcid:ids[0],affiliations:['Ice Institute, Bern, Switzerland']});
  const merge=(list,x)=>api.mergeByline({authorDetails:list},{authorDetails:[x]});
  const once=merge([a],b);assert.equal(once[0].name,a.name);
  assert.deepEqual(merge(merge(once,a),b),once);
});
