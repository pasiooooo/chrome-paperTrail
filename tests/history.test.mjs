import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import test from 'node:test';

const code = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const script = new Script(code.replace('init().catch(() => {});', `
  widget = { refreshIfOpen() { changed(); }, showToast(message) { notify(message); } };
  return { trackCurrentPage, listenForHistory, loadRecords, historyDates, dateUpdates, historySections,
    resolveCredits, creditNote,
    venuePapers, venueLink, affiliationView, authorUnits, revealMetadata,
    countryInfo, regionPairs, profileLinks, profileId, isEmailDisclosure, get selected() { return matchedProfile; },
    authorIndex, combinePeople, mergeByline, hasRole, person, applyNotes, addNote, extractPaper, syncAuthorProfile,
    get rows() { return records; }, get current() { return trackedRecord?.key; } };
`));
const doi = '10.5555/example';
const email = ['test', 'example.org'].join('@');
const name = 'Test Example';
const orcid = '0000-0000-0000-001X';
const history = 'Received 13 September 2024, Revised 26 November 2024, Accepted 27 November 2024, Available online 7 December 2024, Version of Record 16 January 2025.';
const dates = {receivedDate: '2024-09-13', revisedDate: '2024-11-26', acceptedDate: '2024-11-27',
  availableOnlineDate: '2024-12-07', versionOfRecordDate: '2025-01-16'};

function open({ meta = {}, states = [], graph = [], store = {}, url = 'https://www.sciencedirect.com/science/article/pii/EXAMPLE' } = {}) {
  const events = {};
  const listen = (type, callback) => { events[type] = callback; };
  const scripts = (data) => data.map(entry => ({textContent: typeof entry === 'string' ? entry : JSON.stringify(entry)}));
  const document = {
    title:'Sample', body:{innerText:''}, addEventListener:listen, querySelector:() => null,
    querySelectorAll(selector) {
      if (selector === 'meta') return Object.entries(meta).map(([name,content]) => ({getAttribute: key => ({name,content})[key]}));
      if (selector.includes('application/ld+json')) return scripts(graph);
      if (selector.includes('application/json')) return scripts(states);
      return [];
    },
  };
  const api = script.runInNewContext({
    setTimeout(fn, ms) { events['timer'+ms] = fn; return ms; }, clearTimeout(ms) { delete events['timer'+ms]; },
    URL, location:new URL(url), document, window:{addEventListener:listen},
    GM_getValue:() => structuredClone(store.rows || []), GM_setValue:(_, rows) => {
      store.rows = structuredClone(rows); store.writes = (store.writes || 0) + 1;
    },
    GM_getTab:cb => cb({}), GM_saveTab() {}, GM_addValueChangeListener:(_, fn) => listen('value', fn),
    changed() { store.refreshes = (store.refreshes || 0) + 1; },
    notify(message) { (store.notices ??= []).push(message); },
  });
  api.loadRecords(); api.listenForHistory();
  return {api, events, store, document};
}
const {api} = open();

test('a shared history line has five independent dates, not a generic publication date', () => {
  assert.deepEqual({...api.historyDates(history)}, dates);
  assert.deepEqual({...api.historyDates('Received in revised form 4 Nov. 2024; Revised: 5 November 2024')}, {revisedDate:'2024-11-05'});
  assert.deepEqual({...api.historyDates('修回日期：2024年11月26日，接受日期：2024年11月27日')}, {revisedDate:dates.revisedDate, acceptedDate:dates.acceptedDate});
  const old = {...dates, acceptedDate:dates.receivedDate, publishedDate:dates.receivedDate};
  assert.deepEqual({...api.dateUpdates(old, {...dates, publishedDate:'2025-01-01'})}, {acceptedDate:dates.acceptedDate, publishedDate:'2025-01-01'});
  assert.deepEqual({...api.dateUpdates(dates, {acceptedDate:'2024', revisedDate:'2024-11-08'})}, {});
});

test('collapsed article state is scoped by DOI and PII, maps cross-references and never guesses a button URL', async () => {
  const meta = {citation_title:'Study', citation_doi:doi, citation_publication_date:'2025/01/01'};
  const tag = (key, text, attrs, children) => ({'#name':key, _:text, $:attrs, $$:children});
  const profile = '/author/23/sample';
  const groups = [tag('author-group', null, {}, [
    tag('author', null, {orcid}, [tag('given-name','Test'), tag('surname','Example'), tag('cross-ref',null,{refid:'aff1 aff2 cor1'}), tag('e-address',email)]),
    tag('author', null, {}, [tag('given-name','Example'), tag('surname','Two'), tag('profile-url',profile), tag('cross-ref',null,{refid:'aff2'})]),
    tag('affiliation',null,{id:'aff1'},[tag('label','a'), tag('textfn','River Lab')]),
    tag('affiliation',null,{id:'aff2'},[tag('label','b'), tag('textfn','Ice Lab')]),
    tag('correspondence','Corresponding author',{id:'cor1'}),
  ])];
  const wrong = {authors:[{name:'Wrong Person'}], history:'Received 1 March 2019'};
  const states = ['not valid JSON', {article:{...wrong,pii:'OTHER'}}, {article:{...wrong,doi:'10.5555/wrong'}},
    {article:{doi, pii:'EXAMPLE', authors:{content:groups}, articleHistory:history, references:[wrong]}, related:wrong}];
  const {api,store} = open({meta,states});
  await api.trackCurrentPage(); await api.trackCurrentPage();
  const [paper] = store.rows;
  assert.equal(paper.publishedDate,'2025-01-01');
  for (const [key,date] of Object.entries(dates)) assert.equal(paper[key],date);
  assert.deepEqual(paper.authors,[name,'Example Two']);
  const [a,b] = paper.authorDetails;
  assert.deepEqual(a.affiliations,['River Lab','Ice Lab']); assert.deepEqual(b.affiliations,['Ice Lab']);
  assert.deepEqual(a.emails,[email]); assert.deepEqual(b.emails,[]);
  assert.ok(a.isFirstAuthor && a.isCorrespondingAuthor); assert.ok(!b.isFirstAuthor && !b.isCorrespondingAuthor);
  assert.deepEqual(a.links,[]); assert.deepEqual(b.links,['https://www.sciencedirect.com'+profile]);
  assert.equal(store.writes,1);
});

test('late structured dates, links and roles enrich without updating counted times', async () => {
  const states = [];
  const {api, store} = open({meta:{citation_title:'Study',citation_author:name,citation_doi:doi},states});
  await api.trackCurrentPage(); const first = store.rows[0];
  states.push({article:{dates:[{type:'received',date:'2024-09-13'}, {type:'accepted',year:2024,month:11,day:27}],
    authors:[{name,profileUrl:'/author/14/sample',isCorrespondingAuthor:true}, {name:'Another Example',email,profileUrl:'javascript:void(0)'}]}});
  await api.trackCurrentPage(); await api.trackCurrentPage();
  const [paper] = store.rows;
  assert.equal(store.writes,2); assert.equal(paper.visitCount,1); assert.equal(paper.lastSeenAt,first.lastSeenAt);
  assert.equal(paper.receivedDate,dates.receivedDate); assert.equal(paper.acceptedDate,dates.acceptedDate);
  assert.equal(paper.authorDetails[0].links.length,1); assert.deepEqual(paper.authorDetails[1].links,[]);
  assert.equal(paper.authorDetails[0].isCorrespondingAuthor,true); assert.equal(paper.authorDetails[1].isCorrespondingAuthor,false);
});

test('ambiguous affiliation symbols do not assign two institutions or imply correspondence', () => {
  const notes = new Map(), data = {affiliations:[],emails:[]};
  api.addNote(notes,['1','aff1'],{affiliation:'First Lab'}); api.addNote(notes,['1','aff2'],{affiliation:'Second Lab'});
  api.applyNotes(data,notes,['1','*']); assert.deepEqual(data.affiliations,[]); assert.ok(!data.isCorrespondingAuthor);
  api.applyNotes(data,notes,['#aff2']); assert.deepEqual(data.affiliations,['Second Lab']);
});

test('same identity, different byline roles: late first author and profile visits never copy credit', async () => {
  const earlier = {authors:[name]};
  const authorDetails = api.mergeByline(earlier,{authorDetails:[api.person('First Example'),api.person(name,{orcid})]});
  const other = {...api.person(name,{orcid}),isFirstAuthor:true,isCorrespondingAuthor:true};
  const rows = [{key:'a',authorDetails},{key:'b',authorDetails:[other]}];
  const {api:tab,store} = open({store:{rows}});
  assert.equal(await tab.syncAuthorProfile({...api.person(name,{orcid,roles:['Professor']}),isCorrespondingAuthor:true},0),true);
  const refs = tab.authorIndex(store.rows).byPaper.get('a')[1].group.refs;
  assert.equal(refs.length,2); assert.equal(refs.filter(r=>tab.hasRole(r.author,r.index,'both')).length,1);
  assert.equal(store.rows[0].authorDetails[1].isFirstAuthor,false); assert.equal(store.rows[0].authorDetails[1].isCorrespondingAuthor,false);
  assert.equal(tab.combinePeople(refs.map(r=>r.author)).isCorrespondingAuthor,undefined);
});

test('pin belongs to a tab, not the stored sort or group, and a role filter can exclude it', () => {
  const rows = [1,2,3].map(i=>({key:String(i),visitCount:i,journal:'Journal',authorDetails:[{name,isCorrespondingAuthor:i!==1}]}));
  const sections = api.historySections(rows,'1','count','desc','journal');
  assert.equal(sections[0].pinned,true); assert.deepEqual(Array.from(sections.flatMap(s=>s.rows),r=>r.key),['1','3','2']);
  const filtered = api.historySections(rows,'1','count','asc','author','both');
  assert.ok(filtered.every(s=>!s.pinned)); assert.equal(filtered.flatMap(s=>s.rows).length,2);
  assert.deepEqual(rows.map(r=>r.key),['1','2','3']);
});

test('remote edits, clearing, and focus catch-up render only new snapshots and never write back', async () => {
  const {api, store, events} = open({meta:{citation_title:'Study',citation_doi:doi}});
  await api.trackCurrentPage(); assert.equal(api.current,'doi:'+doi);
  const first = store.rows[0]; store.rows = [{...first,journal:'New Journal'}];
  events.value('',null,structuredClone(store.rows),false); assert.notEqual(api.rows[0].journal,'New Journal');
  events.value('',null,structuredClone(store.rows),true); assert.equal(api.rows[0].journal,'New Journal');
  const renders = store.refreshes; events.pageshow(); events.focus(); assert.equal(store.refreshes,renders);
  store.rows = [first,{key:'other'}]; events.visibilitychange(); assert.equal(api.rows.length,2);
  store.rows = []; events.value('',null,[],true); await api.trackCurrentPage();
  assert.equal(api.current,undefined); assert.equal(api.rows.length,0); assert.equal(store.writes,1);
  store.rows = [first]; events.value('',null,[first],true); assert.equal(api.current,first.key); assert.equal(store.writes,1);
});

test('journal and publisher links stay separate and are enriched without counting', async () => {
  const meta = {citation_title:'Study',citation_doi:doi,citation_journal_title:'Journal A',citation_publisher:'Press'};
  const graph = [{'@type':'ScholarlyArticle', isPartOf:{'@type':'PublicationIssue', url:'/issue/42',
    isPartOf:{'@type':'Periodical',name:'journal a', url:'/journal/a?utm_source=test',publisher:{'@id':'#press'}}}},
    {'@type':'Organization','@id':'#press',name:'Other Press',url:'https://other.example/'}];
  const {api,store} = open({meta,graph,url:'https://journal.example/paper'});
  await api.trackCurrentPage();
  const [row] = store.rows;
  assert.equal(row.journalUrl,'https://journal.example/journal/a'); assert.ok(!row.publisherUrl);
  meta.citation_publisher_url = 'https://press.example/';
  await api.trackCurrentPage(); await api.trackCurrentPage();
  assert.equal(store.rows[0].publisherUrl,meta.citation_publisher_url);
  assert.equal(store.rows[0].lastSeenAt,row.lastSeenAt); assert.equal(store.writes,2);
  for (const invalid of ['javascript:void(0)', 'data:,bad', '#press', 'Press', '/paper#journal']) assert.equal(api.venueLink(invalid),'');
  const list = [row, {journal:'  JOURNAL    A '}, {publisher:'Journal A'}, {journal:'Journal A Letters'}];
  assert.equal(api.venuePapers(list,'journal','Journal A').length,2);
  assert.deepEqual(api.venuePapers(list,'publisher','Journal A'),[list[2]]);
});

test('a delayed DOI replaces the URL key in place and preserves this tab’s pin and visit', async () => {
  const meta = {citation_title:'Study'};
  const {api,store} = open({meta});
  await api.trackCurrentPage(); const original = store.rows[0]; assert.match(api.current,/^url:/);
  meta.citation_doi = doi;
  await api.trackCurrentPage(); assert.equal(store.rows.length,1); assert.equal(store.rows[0].visitCount,1);
  assert.equal(store.rows[0].lastSeenAt,original.lastSeenAt); assert.equal(api.current,'doi:'+doi);
});

test('chapter front matter wins over editors, related records and unrelated article data', async () => {
  const url = 'https://www.sciencedirect.com/science/chapter/referencework/abs/pii/B0000001?via%3Dihub';
  const states = [{chapter:{pii:'OTHER',authors:[{name:'Other Work'}]}}, {chapter:{pii:'B0000001',
    authors:[{name:'Example First'},{givenName:'Sample',familyName:'Second',profile:{url:'/author/22/demo'},emailAddress:email}],
    editors:[{name:'Not A Contributor'}],references:[{authors:[{name:'Other Work'}]}]}}];
  const {api,store} = open({url,states,meta:{citation_title:'Reference chapter'}});
  await api.trackCurrentPage();
  const [row] = store.rows;
  assert.deepEqual(row.authors,['Example First','Sample Second']);
  assert.deepEqual(row.authorDetails[0].links,[]); assert.deepEqual(row.authorDetails[1].links,['https://www.sciencedirect.com/author/22/demo']);
  assert.deepEqual(row.authorDetails[1].emails,[email]);
  const graph = [{'@type':'Book',author:{name:'Book Author'}},{'@type':'Chapter',name:'Chapter title',creator:{name:'Chapter Author'}}];
  const chapter = open({url,graph}).api.extractPaper();
  assert.equal(chapter.title,'Chapter title'); assert.deepEqual(Array.from(chapter.authors),['Chapter Author']);
});

test('organization and place pages combine structured and legacy data without cross-author role matches', () => {
  const graph = [{'@type':'Chapter', name:'Study', author:{name, affiliation:{'@id':'#unit'}}},
    {'@type':'Organization','@id':'#unit',name:'River University',url:'https://river.example/',address:{'@id':'#address'}},
    {'@type':'PostalAddress','@id':'#address',addressLocality:{name:'London',url:'https://city.example/'},addressCountry:'UK'}];
  const {api} = open({graph});
  const first = api.extractPaper();
  const other = {authorDetails:[{name:'Co Author', affiliations:['Ice Lab, London, UK'],isCorrespondingAuthor:true},
    {name:'Another Author',affiliations:['River University, London, UK']}]};
  const records = [first,other];
  const uni = api.affiliationView(records,'institution','river university');
  assert.equal(uni.rows.length,2); assert.deepEqual(Array.from(uni.related,p=>p.label),['London','United Kingdom']);
  assert.deepEqual(Array.from(uni.related,p=>[p.kind, p.country]),[['city','GB'],['country','GB']]);
  assert.deepEqual(Array.from(uni.sites),['https://river.example/']);
  const city = api.affiliationView(records,'location','London');
  assert.equal(city.rows.length,2); assert.deepEqual(Array.from(city.related,p=>p.label),['River University','Ice Lab']);
  assert.deepEqual(Array.from(city.sites),['https://city.example/']);
  assert.equal(api.affiliationView(records,'institution','River University','corresponding').rows.length,0);
  assert.equal(api.affiliationView(records,'location','London','corresponding').rows.length,1);
  const [legacy] = api.authorUnits({affiliations:['示例大学，北京市 100000，中国']});
  assert.deepEqual(Array.from(legacy.locations,p=>p.name),['北京市','China']);
  assert.equal(api.authorUnits({affiliations:['Department of Engineering, Example University']})[0].locations.length,0);
});

test('only a visible, scoped metadata disclosure opens, once; passive dates and form buttons skip it', () => {
  const {api, document} = open();
  let clicks = 0;
  const button = {textContent:'Show more',querySelector:()=>null, getAttribute:()=>null, matches:()=>false,
    closest:selector => selector.includes('.article-history') ? {} : null, click:()=>{ clicks++; }};
  document.querySelectorAll = () => [button];
  api.revealMetadata({...dates,authors:[name]},0); assert.equal(clicks,0);
  document.hidden = true; api.revealMetadata({},0); assert.equal(clicks,0);
  document.hidden = false; button.form = {}; api.revealMetadata({},0); assert.equal(clicks,0);
  button.form = null; const scoped = button.closest; button.closest = () => null;
  api.revealMetadata({},0); assert.equal(clicks,0);
  button.closest = scoped; api.revealMetadata({},0); api.revealMetadata({},0); assert.equal(clicks,1);
});

test('tab activation reads remote history and revisits late local fields without a reload or recount', async () => {
  const meta = {citation_title:'Study',citation_doi:doi,citation_author:name};
  const {api,document,store,events} = open({meta});
  await api.trackCurrentPage();
  const original = store.rows[0];
  const flush = async () => { events.timer0(); await new Promise(resolve=>setImmediate(resolve)); };
  document.hidden = true; events.visibilitychange(); assert.equal(events.timer0,undefined);
  meta.citation_accepted_date = '2025-01-02'; store.rows.push({key:'other',title:'Added elsewhere'});
  document.hidden = false; events.visibilitychange(); events.focus(); assert.equal(api.rows.length,2);
  await flush();
  meta.citation_author_email = 'mailto:' + encodeURIComponent(email);
  events.timer550(); await flush(); events.pageshow(); await flush();
  const current = store.rows.find(row=>row.key===original.key);
  assert.equal(current.acceptedDate,'2025-01-02'); assert.deepEqual(current.authorDetails[0].emails,[email]);
  assert.equal(current.visitCount,1); assert.equal(current.lastSeenAt,original.lastSeenAt); assert.equal(store.writes,3);
  store.rows = []; events.focus(); await flush(); assert.equal(store.rows.length,0); assert.equal(store.writes,3);
});

test('activation corrects complete but stale metadata in place, without losing visits on a partial page', async () => {
  const meta = {citation_title:'Earlier title',citation_doi:doi,citation_author:name,citation_author_email:email,
    citation_journal_title:'Old journal',citation_journal_url:'https://old.example/',citation_publisher:'Old press',
    citation_received:'2024-08-09',citation_accepted:'2024-12-01',citation_revised:'2024-12-01',citation_date:'2024-12-05'};
  const {api,events,store,document} = open({meta});
  await api.trackCurrentPage();
  const visits = row => [row.key,row.firstSeenAt,row.lastSeenAt,row.openTimes,row.visitCount];
  const before = visits(store.rows[0]);
  const flush = async () => { events.timer0(); await new Promise(resolve=>setImmediate(resolve)); };
  document.hidden = true; events.visibilitychange();
  Object.assign(meta,{citation_title:'Corrected title',citation_received:dates.receivedDate,citation_accepted:dates.acceptedDate,
    citation_revised:dates.revisedDate,citation_date:'2025-01-01',citation_journal_title:'New journal',
    citation_publisher:'New press',citation_publisher_url:'https://press.example/'});
  delete meta.citation_journal_url; delete meta.citation_author_email;
  document.hidden = false; events.visibilitychange(); await flush();
  const [row] = store.rows;
  assert.deepEqual([row.title,row.receivedDate,row.acceptedDate,row.revisedDate,row.publishedDate],
    ['Corrected title',dates.receivedDate,dates.acceptedDate,dates.revisedDate,'2025-01-01']);
  assert.deepEqual([row.journal,row.publisher,row.publisherUrl],['New journal','New press','https://press.example/']);
  assert.ok(!row.journalUrl); assert.deepEqual(row.authorDetails[0].emails,[email]);
  delete meta.citation_title; delete meta.citation_publisher; delete meta.citation_author;
  Object.assign(meta,{citation_received:'2024',citation_accepted:'2024-02-31'});
  events.timer550(); await flush(); events.focus(); await flush();
  assert.equal(store.writes,2); assert.equal(store.rows.length,1);
  assert.deepEqual(store.rows[0],row); assert.deepEqual(visits(store.rows[0]),before);
});

test('duplicate publisher address formats collapse to a parent, one region and a full country name', () => {
  const line = 'Materials Science, River Institute and G 3 Center, Example State University, University Park, PA, 16802, USA';
  const raw = [line,line.replaceAll(',',''),line.replace('G 3','G3')].join(' ');
  const author = { affiliations:[raw,line.replace('G 3','G')],affiliationDetails:[{raw,name:raw,locations:[{name:'University Park'},{name:'PA'},{name:'USA'}]}] };
  const units = api.authorUnits(author);
  assert.equal(units.length,1); const [u] = units;
  assert.equal(u.name,'Example State University'); assert.equal(u.locality,''); assert.equal(u.postal,'16802');
  assert.equal(u.addressNote,'University Park');
  assert.equal(api.affiliationView([{authorDetails:[author]}],'location','University Park').rows.length,0);
  assert.equal(u.description,'Materials Science, River Institute and G 3 Center');
  assert.deepEqual(Array.from(u.locations,p=>p.name),['PA','United States']);
  assert.equal(api.affiliationView([{authorDetails:[author]}],'location','USA').rows.length,1);
  assert.equal(api.affiliationView([{authorDetails:[author]}],'location','Panama').rows.length,0);
  const multiple = api.authorUnits({affiliations:['Department One, River University, London, UK; College of Science, Mountain University, Beijing, CHN']});
  assert.deepEqual(Array.from(multiple,v=>v.name),['River University','Mountain University']);
});

test('affiliation groups stay descriptions and exact incomplete duplicates do not erase distinct units', () => {
  const units = api.authorUnits({affiliations:[
    'Department of Earth Sciences, Geothermal Energy and Geofluids Group, Zurich, Switzerland',
    'Department of Earth and Environmental Sciences, University of Minnesota, Minneapolis, MN, USA',
  ]});
  assert.deepEqual(Array.from(units,p=>p.name),['Department of Earth Sciences','University of Minnesota']);
  assert.equal(units[0].description,'Geothermal Energy and Geofluids Group');
  assert.deepEqual(Array.from(units[0].locations, p => [p.kind, p.name]), [['city','Zurich'], ['country','Switzerland']]);
  const duplicate = api.authorUnits({affiliations:['University of Minnesota','University of Minnesota, Minneapolis, MN, USA']});
  assert.equal(duplicate.length,1);
  const distinct = api.authorUnits({affiliations:['University of Minnesota Hospital','University of Minnesota, Minneapolis, MN, USA']});
  assert.equal(distinct.length,2);
});

test('ISO region pairs and country aliases give the same long English display name', () => {
  const codes = api.regionPairs.split(/\s+/); assert.equal(new Set(codes).size,249);
  for (const code of codes) {
    const two = api.countryInfo(code.slice(0,2)), three = api.countryInfo(code.slice(2));
    assert.equal(two.code,code.slice(0,2)); assert.equal(two.name,three.name);
    assert.equal(api.countryInfo(two.name).code,two.code);
  }
  for (const label of ['U.S.A.','US','USA','United States of America','美国']) assert.equal(api.countryInfo(label).name,'United States');
  assert.equal(api.countryInfo('P.R. China').name,'China'); assert.equal(api.countryInfo('UK').name,'United Kingdom');
  assert.equal(api.countryInfo('Unknown territory'),null);
});

test('the exact ScienceDirect ID links the Scopus profile once, not a homonym or search result', async () => {
  const sd='https://www.sciencedirect.com/author/1234567890/example';
  const url='https://www.scopus.com/authid/detail.uri?authorId=1234567890&origin=ref';
  assert.equal(api.profileId(sd),api.profileId(url));
  assert.equal(api.profileId('https://www.scopus.com/pages/author/1234567890'),'scopus:1234567890');
  for (const href of ['https://www.scopus.com/search?authorId=1234567890',url+'&authorId=999','https://unrelated.example/pages/author/1234567890']) assert.equal(api.profileId(href),'');
  const rows = [{key:'a',visitCount:4,authorDetails:[api.person(name,{links:[sd],orcid})]}, {key:'b',authors:[name]}];
  const graph = [{'@type':'ProfilePage',mainEntity:{'@type':'Person',name,jobTitle:'Professor',sameAs:'https://orcid.org/'+orcid}}];
  const {api:tab,store} = open({url,graph,store:{rows:structuredClone(rows)}});
  await tab.trackCurrentPage(); await tab.trackCurrentPage();
  assert.equal(store.notices.length,1); assert.equal(store.writes,1); assert.equal(tab.selected.name,name);
  assert.equal(store.rows.length,2); assert.equal(store.rows[0].visitCount,4); assert.deepEqual(store.rows[1],rows[1]);
  const icons = tab.profileLinks(store.rows[0].authorDetails[0]);
  assert.equal(icons.length,2); assert.equal(icons.find(p=>p.type==='orcid').identifier,orcid);
  const scopus=icons.find(p=>p.type==='scopus'); assert.equal(scopus.identifier,'1234567890'); assert.equal(scopus.href,url.split('&')[0]);
  graph[0].mainEntity.sameAs='https://orcid.org/0000-0000-0000-0028';
  const conflict=open({url,graph,store:{rows}}); await conflict.api.trackCurrentPage();
  assert.equal(conflict.store.writes,undefined); assert.equal(conflict.api.selected,null);
});

test('email automation accepts an in-page reveal control, never compose, submit or a mail link', () => {
  const button = {textContent:'Show email', querySelector:()=>null, matches:s=>s==='button', closest:()=>null, getAttribute:()=>'',hasAttribute:()=>false};
  assert.equal(api.isEmailDisclosure(button),true);
  for (const textContent of ['Send email','Compose message','Share via email','Subscribe to email alerts','Show more']) {
    assert.equal(api.isEmailDisclosure({...button,textContent}),false);
  }
  assert.equal(api.isEmailDisclosure({...button,form:{}}),false);
  assert.equal(api.isEmailDisclosure({...button,matches:()=>false}),false);
  assert.equal(api.isEmailDisclosure({...button,disabled:true}),false);
});

test('two first and two corresponding authors survive matching, later refresh and profile enrichment', async () => {
  const states = [];
  const { api,store } = open({meta:{citation_title:'Shared byline',citation_doi:doi},states});
  const tag = (key, text, attrs, parts) => ({'#name':key, _:text, $:attrs, $$:parts});
  const contributor = (name,ids) => tag('author',null,{},[tag('given-name',name),tag('surname','Sample'),tag('cross-ref',null,{refid:ids})]);
  const content = [contributor('A','fn1'),contributor('B','fn1 cor1'),contributor('C','cor1'),contributor('D','fn2'),
    tag('footnote','These authors contributed equally to this work.',{id:'fn1'}),
    tag('footnote','Current address',{id:'fn2'}),tag('correspondence',`Corresponding authors: ${email}`,{id:'cor1'})];
  content[1].$.orcid = orcid;
  states.push({article:{authors:{content}}});
  await api.trackCurrentPage(); await api.trackCurrentPage();
  assert.equal(store.writes,1);
  const selected = role => store.rows[0].authorDetails.filter((a,i)=>api.hasRole(a,i,role)).map(a=>a.name);
  assert.deepEqual(selected('first'),['A Sample','B Sample']);
  assert.deepEqual(selected('corresponding'),['B Sample','C Sample']);
  assert.deepEqual(selected('both'),['B Sample']);
  assert.ok(store.rows[0].authorDetails.every(p=>!p.roleNotes && !p.emails.length));
  await api.syncAuthorProfile(api.person('B Sample',{orcid,roles:['Professor']}),0);
  assert.deepEqual(selected('both'),['B Sample']);
  assert.equal(store.rows[0].visitCount,1);
});

test('equal senior contributors and bare marks do not imply first or corresponding credit', () => {
  const graph=[{'@type':'ScholarlyArticle',name:'Test',author:[{name:'A Sample'},
    {name:'B Sample',contributedEqually:true},{name:'C Sample',contributedEqually:true}]}];
  const {api} = open({graph});
  const authors=()=>Array.from(api.extractPaper().authorDetails,p=>[p.isFirstAuthor,p.isCorrespondingAuthor]);
  assert.deepEqual(authors(),[[true,false],[false,false],[false,false]]);
  graph[0].author[0].contributedEqually=true;
  graph[0].author[1].isCorrespondingAuthor=true;
  graph[0].author[2].isCoCorrespondingAuthor=true;
  assert.deepEqual(authors(),[[true,false],[true,true],[true,true]]);
  const data={emails:[],affiliations:[]};
  api.applyNotes(data,new Map(),['†','*']);
  assert.deepEqual(data,{emails:[],affiliations:[]});
});

test('institution and location directories count matching bylines, not unrelated coauthors or name-only merges', () => {
  const place='River University, London, UK';
  const member=(id,aff=place)=>({name:'Example Scholar',orcid:id,affiliations:[aff]});
  const rows=[{key:'one',authorDetails:[member(orcid),{name:'Unrelated',affiliations:['Outside Lab, Paris, France']}]},
    {key:'two',authorDetails:[member(orcid),member('', 'Ice Academy, London, UK')]},
    {key:'three',authorDetails:[{...member(''),isCorrespondingAuthor:true}]}];
  const unit=api.affiliationView(rows,'institution','River University');
  assert.equal(unit.addresses.length,1); assert.equal(unit.scholars.length,2);
  assert.deepEqual(Array.from(unit.scholars,p=>[p.row.key,p.count]),[['one',2],['three',1]]);
  const city=api.affiliationView(rows,'location','London');
  assert.equal(city.parent.label,'United Kingdom'); assert.equal(city.scholars.length,3);
  assert.deepEqual(Array.from(city.related,p=>[p.label,p.count]),[['River University',3],['Ice Academy',1]]);
  const filtered=api.affiliationView(rows,'location','London','corresponding');
  assert.deepEqual(Array.from(filtered.scholars,p=>p.row.key),['three']);
  assert.deepEqual(Array.from(filtered.related,p=>p.label),['River University']);
});

test('corrected bylines move roles without erasing other roles on an incomplete refresh', () => {
  const a={name:'A Sample',isCorrespondingAuthor:true};
  const b={name:'B Sample'};
  const old={authorDetails:[a,b]};
  const corrected=api.mergeByline(old,{authorDetails:[{...b,isCorrespondingAuthor:true},{...a,isCorrespondingAuthor:false}]});
  assert.deepEqual(Array.from(corrected,p=>[p.name,p.isFirstAuthor,p.isCorrespondingAuthor]),[['B Sample',true,true],['A Sample',false,false]]);
  const partial=api.mergeByline({authorDetails:corrected},{authorDetails:[b]});
  assert.equal(partial.length,2); assert.equal(partial[0].isCorrespondingAuthor,true);
});

test('publisher notes support named and ordinal groups, without name-only guesses for homonyms', () => {
  const read=(names,phrase,corresponding=false)=>{
    const authors=names.map((name,i)=>({...api.person(name),isFirstAuthor:i===0}));
    const notes=new Map([['fn1',api.creditNote(phrase,corresponding)]]);
    return api.resolveCredits(authors,notes).filter(p=>corresponding?p.isCorrespondingAuthor:p.isFirstAuthor).map(p=>p.name);
  };
  const names=['甲甲','乙乙','丙丙'];
  assert.deepEqual(read(names,'甲甲、乙乙为共同第一作者'),names.slice(0,2));
  assert.deepEqual(read(names,'前两位作者贡献相同'),names.slice(0,2));
  assert.deepEqual(read(names,'通讯作者：乙乙和丙丙',true),names.slice(1));
  const authors=['A Sample','B Example','C Example'];
  assert.deepEqual(read(authors,'The first two authors contributed equally.'),authors.slice(0,2));
  assert.deepEqual(read(authors,'B Example and C Example contributed equally.'),authors.slice(0,1));
  assert.deepEqual(read(['A Sample','B Example','B Example'],'A Sample and B Example are co-first authors.'),['A Sample']);
});
