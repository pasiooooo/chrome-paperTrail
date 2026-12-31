import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import test from 'node:test';

const code = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const profilesKey = code.match(/const PROFILES_KEY = '([^']+)'/)[1];
const script = new Script(code.replace('init().catch(() => {});', `
  widget = { refreshIfOpen() {}, showToast() {} };
  return {person, validOrcid, identityKeys, authorIndex, profileId, trackCurrentPage, removePapers,
    orderedPapers, groupedPapers, paperHref, recordPaper, visitTimes, mergeByline, syncAuthorProfile};
`));
const primary = '0000-0000-0000-001X';
const other = '0000-0000-0000-0028';
const email = ['alex', 'demo.example'].join('@');
const scholar = 'https://scholar.google.com/citations?user=example01&hl=en';
const campus = 'https://faculty.example.edu/people/alex';
const network = 'https://www.researchgate.net/profile/Alex-Example';

function session(store = {}, url = 'https://journal.example/article', meta = [], json = []) {
  const document = {
    title: 'Example', body: { innerText: '' }, querySelector: () => null,
    querySelectorAll(selector) {
      if (selector === 'meta') return meta.map(([name, content]) => ({ getAttribute: key => ({name, content})[key] }));
      if (selector.includes('application/ld+json')) return json.map(item => ({ textContent: JSON.stringify(item) }));
      return [];
    },
  };
  const sandbox = {
    document, URL, location: new URL(url), performance: { getEntriesByType: () => [{type:'navigate'}] },
    GM_getValue: (key, fallback) => structuredClone((key === profilesKey ? store.profiles : store.rows) ?? fallback),
    GM_setValue: (key, data) => {
      if (key === profilesKey) { store.profiles = structuredClone(data); return; }
      store.rows = structuredClone(data); store.writes = (store.writes || 0) + 1;
    },
    GM_getTab: cb => cb(structuredClone(store.tab || {})), GM_saveTab: tab => {store.tab = structuredClone(tab);},
  };
  return script.runInNewContext(sandbox);
}
const api = session();
const {person, authorIndex, groupedPapers, orderedPapers, paperHref} = api;
const row = (key, ...authors) => ({key, title: key, authors: authors.map(a => a.name), authorDetails: authors, visitCount:1});
const ids = rows => Array.from(rows, r => r.key);

test('repeated citation fields stay with the right author and survive a reload', async () => {
  const store = {};
  const meta = [['citation_title','Test'], ['citation_doi','10.5555/DEMO'], ['citation_author','Alex Example'],
    ['citation_author_email',email], ['citation_author_orcid',primary], ['citation_author_url',scholar],
    ['citation_author_institution','River Lab'], ['citation_author','M. Sample'], ['citation_author_institution','Ice Lab'],
    ['citation_journal_title','Journal A'], ['citation_publisher','Press B']];
  const view = () => session(store, undefined, meta).trackCurrentPage();
  await view(); await view();
  const [paper] = store.rows;
  assert.equal(paper.journal, 'Journal A'); assert.equal(paper.publisher,'Press B');
  assert.equal(paper.openTimes.length, 1); assert.equal(paper.openTimes[0],paper.lastSeenAt);
  assert.deepEqual(paper.authorDetails[0].emails,[email]); assert.equal(paper.authorDetails[0].orcid,primary);
  assert.deepEqual(paper.authorDetails[1].emails,[]); assert.deepEqual(paper.authorDetails[1].affiliations,['Ice Lab']);
  assert.equal(paper.authorDetails[0].links[0],scholar.split('&')[0]);
  store.tab = {}; await view(); assert.equal(store.rows[0].openTimes.length,2);
});

test('linked JSON-LD person, publication issue and publisher resolve within the graph', async () => {
  const store = {};
  const graph = [
    {'@type':'ScholarlyArticle',headline:'Study', author:{'@id':'#person'},isPartOf:{'@id':'#issue'}},
    {'@id':'#person','@type':'Person', givenName:'Alex',familyName:'Example',email,affiliation:{name:'Ice Lab'},sameAs:[network,`https://orcid.org/${primary}`]},
    {'@id':'#issue','@type':'PublicationIssue',name:'Issue 1',isPartOf:{'@type':'Periodical',name:'Journal Z',publisher:{name:'Test Press'}}},
  ];
  await session(store, undefined, [], [{'@graph':graph}]).trackCurrentPage();
  const [article] = store.rows;
  assert.equal(article.journal,'Journal Z');assert.equal(article.publisher,'Test Press');
  assert.deepEqual(article.authors,['Alex Example']);assert.equal(article.authorDetails[0].orcid,primary);
  assert.deepEqual(article.authorDetails[0].affiliations,['Ice Lab']);
});

test('sorting does not mutate storage; publication years never fall back to the year opened', () => {
  const rows = [
    {key:'a',journal:'Z',publisher:'Press',publishedDate:'2023',visitCount:10,lastSeenAt:'2025-02-11'},
    {key:'b',journal:'A',publisher:'Press',publishedDate:'2024-12',visitCount:2,lastSeenAt:'2025-02-12'},
    {key:'c',visitCount:1,lastSeenAt:'2025-03-01'},
  ];
  assert.deepEqual(ids(orderedPapers(rows)),['c','b','a']);
  assert.deepEqual(ids(orderedPapers(rows,'recent','asc')),['a','b','c']);
  assert.deepEqual(ids(orderedPapers(rows,'count')),['a','b','c']);
  assert.deepEqual(ids(orderedPapers(rows,'journal','asc')),['b','a','c']);
  assert.deepEqual(ids(orderedPapers(rows,'journal','desc')),['a','b','c']);
  assert.deepEqual(ids(rows),['a','b','c']);assert.equal(groupedPapers(rows).length,1);
  assert.deepEqual(Array.from(groupedPapers(rows,'year'), g=>g.label),['2024','2023','']);
  assert.equal(groupedPapers(rows,'publisher')[0].rows.length,2);
  assert.equal(groupedPapers(rows,'journal').length,3);
});

test('homonyms and initials stay separate; same ORCID joins different scripts and bylines', () => {
  const rows = [row('a',person('Alex Example',{orcid:primary}),person('Co Author')),row('b',person('艾示例',{orcid:primary})),
    row('c',person('A. Example',{orcid:primary})),row('d',person('Alex Example',{orcid:other})),row('e',person('Alex Example')),row('f',person('Alex Example'))];
  const index = authorIndex(rows);
  assert.equal(index.groups.length,5);assert.equal(index.byPaper.get('a')[0].group.refs.length,3);
  assert.notEqual(index.byPaper.get('e')[0].group,index.byPaper.get('f')[0].group);
  assert.equal(groupedPapers(rows,'author').flatMap(g=>g.rows).filter(p=>p.key==='a').length,2);
  assert.equal(api.validOrcid(primary.slice(0,-1)+'0'),'');
});

test('shared generic links, conflicting IDs and mailbox aliases cannot bridge authors', async () => {
  const same = {links:[scholar],emails:[email]};
  const store = {rows:[row('a',person('Alex Example',{...same,orcid:primary})),row('b',person('Alex Example',{...same,orcid:other}))]};
  assert.equal(authorIndex(store.rows).groups.length,2);
  await session(store,scholar,[],[{'@type':'Person',name:'Alex Example',jobTitle:'Professor'}]).trackCurrentPage();
  assert.equal(store.writes,undefined);
  for(const url of ['https://example.edu/', 'https://journal.example/search?q=a', 'javascript:alert(1)',scholar+'&view_op=view_citation']) assert.equal(api.profileId(url),'');
  assert.equal(api.identityKeys(person('A. Example',{emails:[email]})).length,0);
  assert.equal(api.identityKeys(person('Alex Example',{emails:[['lab','example.edu'].join('@')]})).length,0);
});

test('linked profile visits enrich only one identity across Scholar, ORCID, ResearchGate and faculty pages', async () => {
  const store = {rows:[row('a',person('Alex Example',{links:[scholar]})),row('b',person('Alex Example'))]};
  for(const [url,links] of [[scholar,[network]],[network,[campus]],[campus,[`https://orcid.org/${primary}`]],[`https://orcid.org/${primary}`,[]]]) {
    const json=[{'@type':'ProfilePage',mainEntity:{'@type':'Person',name:'艾示例',sameAs:links,jobTitle:'Professor',affiliation:{name:'River Lab'}}}];
    await session(store,url,[],json).trackCurrentPage();
  }
  assert.equal(store.rows.length,2);assert.equal(store.rows[0].visitCount,1);
  const [a,b] = store.rows.map(r=>r.authorDetails[0]);
  assert.equal(a.sources.length,4);assert.equal(a.orcid,primary);assert.deepEqual(a.aliases,['艾示例']);
  assert.deepEqual(a.profileAffiliations,['River Lab']);assert.deepEqual(a.affiliations,[]);
  assert.deepEqual(b.roles,[]);assert.deepEqual(b.links,[]);assert.equal(b.profileAffiliations,undefined);
});

test('name alone cannot attach a profile; email plus full name can; a conflicting ORCID blocks it', async () => {
  const store={rows:[row('a',person('Alex Example',{emails:[email],orcid:primary}))]};
  for(const details of [{}, {email, sameAs:`https://orcid.org/${other}`}, {email, name:'A. Example'}]) {
    await session(store,campus,[],[{'@type':'Person',name:'Alex Example',...details}]).trackCurrentPage();
  }
  assert.equal(store.writes,undefined);
  await session(store,campus,[],[{'@type':'Person',name:'Alex Example',email}]).trackCurrentPage();
  assert.deepEqual(store.rows[0].authorDetails[0].sources,[campus]);
});
test('explicit cross-links reconcile two saved profiles; conflicting IDs cannot take over either one', async () => {
  const store = { rows: [] };
  const visit = (url, sameAs) => session(store,url,[],[{'@type':'Person', name:'Alex Example',sameAs,jobTitle:'Professor'}]).trackCurrentPage();
  await visit(scholar,[]); await visit(network,[]);
  assert.equal(store.profiles.length,2);
  await visit(scholar,[network]);
  assert.equal(store.profiles.length,1);
  assert.equal(store.profiles[0].author.links.length,2);
  const before = structuredClone(store.profiles);
  await visit(scholar,['https://www.researchgate.net/profile/Other-Example']);
  assert.deepEqual(store.profiles,before);
  assert.deepEqual(store.rows,[]);
});


test('one deletion preserves a concurrent record and prevents immediate re-addition in this document', async () => {
  const store={}; const current=session(store, undefined, [['citation_title','Article A'],['citation_doi','10.5555/A']]);
  await current.trackCurrentPage();const key=store.rows[0].key;
  store.rows.push(row('later',person('Co Author')));
  await current.removePapers(key);await current.trackCurrentPage();
  assert.deepEqual(ids(store.rows),['later']);
});

test('legacy records gain details on revisit; title links prefer DOI and reject unsafe URLs', () => {
  const before={authors:['Alex Example'],firstSeenAt:'2022-01-01',lastSeenAt:'2024-05-06'};
  const merged=api.mergeByline(before,row('a',person('Alex Example',{orcid:primary})));
  assert.equal(merged.length,1);assert.equal(merged[0].orcid,primary);assert.equal(api.visitTimes(before).length,2);
  assert.equal(paperHref({doi:'10.5555/T',link:campus}),'https://doi.org/10.5555/t');
  assert.equal(paperHref({link:campus}),campus);assert.equal(paperHref({link:'javascript:alert(1)'}),'');
});

test('faculty directory endpoints never become a shared identity after query cleanup', () => {
  for (const path of ['people/all', 'faculty/view.php', 'staff/profile', 'staff/person.aspx']) {
    const rows = ['Alice', 'Bob'].map(name => row(name, person(name, {
      links: [`https://example.edu/${path}?name=${name}`],
    })));
    assert.equal(authorIndex(rows).groups.length, 2, path);
  }
});

test('ResearchGate reads a linked organization in a Person graph without changing paper affiliations',async()=>{
  const graph=[{'@graph':[{'@type':'Person',name:'Alex Example',url:network,affiliation:{'@id':'#org'}},
    {'@id':'#org','@type':'Organization',name:'Example University'}]}];
  const store={rows:[row('p',person('Alex Example',{links:[network],affiliations:['Original University']}))]};
  await session(store,network,[],graph).trackCurrentPage();
  assert.deepEqual(store.profiles[0].author.profileAffiliations,['Example University']);
  assert.deepEqual(store.rows[0].authorDetails[0].affiliations,['Original University']);
  assert.equal(store.rows[0].visitCount,1);
});

test('a citation on Scholar is not an author profile, even after URL normalization', () => {
  const link = scholar + '&citation_for_view=other';
  assert.equal(api.identityKeys(person('Alex Example', { links: [link] })).length, 0);
});

test('independent profiles deduplicate stable links across visits and never join on name alone',async()=>{
  const store={};
  const visit=(url,details={})=>session(store,url,[],[{'@type':'ProfilePage',mainEntity:{'@type':'Person',name:'Alex Example',...details}}]).trackCurrentPage();
  await visit(scholar);await visit(scholar+'&oi=sra');
  assert.equal(store.profiles.length,1);assert.equal(store.profiles[0].key,'scholar:example01');
  await visit(network);assert.equal(store.profiles.length,2);
  await visit(network+'/research',{sameAs:`https://orcid.org/${primary}`});
  await visit(`https://orcid.org/${primary}`,{jobTitle:'Researcher'});
  assert.equal(store.profiles.length,2);assert.equal(store.profiles[0].author.orcid,primary);
  assert.ok(store.profiles[0].author.links.includes(network));assert.equal(store.rows,undefined);
  assert.equal(api.profileId(scholar+'&user=another'),'');assert.equal(api.profileId(network+'/publication/123'),'');
});
