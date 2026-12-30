// Offline browser-like fixtures. jsdom is a development dependency only; no publisher scripts run.
const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const source = readFileSync('paperTrail.user.js', 'utf8');
const doi = '10.5555/example';
const names = ['Alex Example', 'Robin Sample'];
const ids = ['0000-0000-0000-001X', '0000-0000-0000-0028'];
const address = ['alex', 'example.invalid'].join('@');
const mail = `<a href="mailto:${address}">Email</a>`;
const link = i => `<a href="https://orcid.org/${ids[i]}"><svg></svg>ORCID</a>`;
const citation = names.map(n => `<meta name="citation_author" content="${n}">`).join('');
const ul = `<ul class="loa">${names.map((n,i)=>`<li class="loa__author"><span class="author-name">${n}</span>
  ${i ? '' : '<span class="icon-envelope"></span>'}<div class="author-info"><p class="author-name">${n}</p>
  <p class="author-affiliations">Department of Earth Sciences, ${i ? 'University of Minnesota, Minneapolis, MN, USA' : 'University of Colorado Boulder, Boulder, CO, USA'}</p>
  ${link(i)}${i ? '' : mail}</div></li>`).join('')}</ul>`;
function fixture(t, html, host = 'journal.example', meta = citation, path = `/doi/${doi}`) {
  const w = new JSDOM(`<!DOCTYPE html><title>Study</title><meta name="citation_title" content="Study"><meta name="citation_doi" content="${doi}">${meta}<body>${html}`, {
    url:`https://${host}${path}`, runScripts:'outside-only', pretendToBeVisual:true,
  }).window;
  t.after(()=>w.close());
  const store = new Map();
  Object.assign(w,{GM_getValue:(key,d)=>structuredClone(store.get(key)??d),GM_setValue:(k,v)=>store.set(k,structuredClone(v)),GM_getTab:f=>f({}),GM_saveTab(){}});
  const api = w.eval(source.replace('init().catch(() => {});', `widget = {refreshIfOpen(){}, showToast(){}};
    return {extractPaper, academicPage, authorUnits, trackCurrentPage, installMutationObserver, listenForHistory, followAuthorControl, STORAGE_KEY};`));
  return {w, store, api, read:()=>structuredClone(api.extractPaper()), saved:()=>store.get(api.STORAGE_KEY)?.[0]};
}

test('Wiley-style byline mirrors do not multiply authors or exchange role, email, ORCID and school', t=>{
  for(const copies of [1,2,4,7]) {
    const {read,api}=fixture(t,ul.repeat(copies)+`<div class="references">${ul}</div>`,'agupubs.onlinelibrary.wiley.com');
    const {authors,authorDetails:people}=read();
    assert.deepEqual(authors,names);assert.deepEqual(people.map(p=>p.orcid),ids);
    assert.deepEqual(people.map(p=>p.emails),[[address],[]]);assert.deepEqual(people.map(p=>p.isCorrespondingAuthor),[true,false]);
    assert.deepEqual(people.map(p=>api.authorUnits(p)[0].locality),['Boulder','Minneapolis']);
  }
});

test('a genuine revisit repairs the stored mirrors with exactly one new visit', async t=>{
  const {api,store,read,saved}=fixture(t,ul.repeat(4),'onlinelibrary.wiley.com');
  const original=read(), stamp='2025-04-01T03:04:05.000Z';
  const old={...original, key:'doi:'+doi, authorDetails:Array.from({length:4},()=>original.authorDetails).flat(),
    authors:Array.from({length:4},()=>names).flat(),firstSeenAt:stamp,lastSeenAt:stamp,visitCount:1,openTimes:[stamp],sourceUrls:[original.link]};
  store.set(api.STORAGE_KEY,[structuredClone(old)]);
  await api.trackCurrentPage();const r=saved();assert.deepEqual(r.authors,names);assert.equal(r.firstSeenAt,stamp);
  assert.equal(r.openTimes.length,2);await api.trackCurrentPage();assert.deepEqual(saved(),r);
});

test('a manually opened card can arrive outside the byline and enrich an existing visit',async t=>{
  const {w,api,saved}=fixture(t,`<div class="loa"><span class="author-name">${names[0]}</span><button type="button" aria-controls="details" class="icon-envelope"></button><span class="author-name">${names[1]}</span></div>`,'agupubs.onlinelibrary.wiley.com');
  const b=w.document.querySelector('button'); b.setAttribute('aria-expanded','true');
  api.listenForHistory();api.installMutationObserver();await api.trackCurrentPage();const before=saved();
  api.followAuthorControl({isTrusted:true,composedPath:()=>[b]});
  w.document.body.insertAdjacentHTML('beforeend',`<div id="details" role="tooltip"><p>Corresponding author</p>${mail}<button aria-label="Close"></button></div>`);
  const card=w.document.querySelector('#details');let closed=false;card.querySelector('button').onclick=()=>closed=true;
  await api.trackCurrentPage();card.insertAdjacentHTML('beforeend',`${link(0)}<p>ETH Zürich, Zürich, Switzerland</p>`);
  await api.trackCurrentPage();const r=saved();assert.deepEqual(r.authors,names);assert.equal(r.authorDetails[0].orcid,ids[0]);
  assert.equal(r.authorDetails[0].isCorrespondingAuthor,true);assert.equal(r.authorDetails[0].emails[0],address);
  assert.equal(r.authorDetails[0].affiliations.length,1);assert.equal(r.authorDetails[1].orcid,'');assert.ok(!closed);
  assert.deepEqual(r.openTimes,before.openTimes);assert.equal(r.lastSeenAt,before.lastSeenAt);
});

test('Springer Nature-style named affiliation lists attach the organization only to listed authors',t=>{
  const {read}=fixture(t,`<ul class="c-article-author-list">${names.map(n=>`<li><a data-test="author-name">${n}</a></li>`).join('')}</ul>
    <div class="c-article-author-affiliation"><p class="c-article-author-affiliation__address">River University, London, UK</p>
    <p class="c-article-author-affiliation__authors-list">${names.join(' &amp; ')}</p></div>
    <p id="corresponding-author">Correspondence to ${names[1]}.</p>`,'www.nature.com','');
  const r=read();assert.deepEqual(r.authors,names);assert.deepEqual(r.authorDetails.map(a=>a.isCorrespondingAuthor),[false,true]);
  assert.deepEqual(r.authorDetails.map(a=>a.affiliations),[['River University, London, UK'],['River University, London, UK']]);
});

test('PMC-style author footnotes and shared superscripts do not leak addresses to the next author',t=>{
  const {read}=fixture(t,`<div class="contrib-group">${names.map((n,i)=>`<div class="contrib"><span class="contrib-name">${n}</span><sup><a href="#aff${i}">${i}</a></sup></div>`).join('')}</div>
    <div id="aff0" class="aff"><sup>0</sup>River University, London, UK</div><div id="aff1" class="aff"><sup>1</sup>Ice University, Paris, France</div>`,'pmc.ncbi.nlm.nih.gov','');
  const r=read();assert.deepEqual(r.authors,names);assert.deepEqual(r.authorDetails.map(a=>a.affiliations),[['River University, London, UK'],['Ice University, Paris, France']]);
});

test('ScienceDirect controls and anonymous shared portals distinguish single and ambiguous owners',t=>{
  for (const shared of [true,false]) {
    const {read}=fixture(t,`<div id="author-group">${names.map((n,i)=>`<button name="bau${i+1}" ${!i||shared?'aria-controls="shared"':''}><span class="given-name">${n.split(' ')[0]}</span> <span class="surname">${n.split(' ')[1]}</span></button>`).join('')}</div>
      <aside id="shared" class="author-panel">${mail}${link(0)}</aside>`,'www.sciencedirect.com',citation,'/science/article/pii/DEMO');
    assert.deepEqual(read().authorDetails.map(a=>a.orcid),shared?['','']:[ids[0],'']);
  }
});

test('matching a card by label never transfers credentials across a contradictory control, editor or reference',t=>{
  const {read}=fixture(t,`<div class="author"><span class="author-name" aria-controls="other">${names[0]}</span></div>
    <div class="author-card" id="other"><h3>${names[1]}</h3>${link(0)}${mail}</div><div class="editors">${ul}</div>
    <div class="ref-list">${ul}</div>`);
  assert.ok(read().authorDetails.every(a=>!a.orcid&&!a.emails.length));
});

test('Atypon, Taylor & Francis and semantic HTML share a single scoped identity and address extractor', t=>{
  for(const [host,html] of [
    ['pubs.acs.org',`<li class="loa__item"><a class="loa__author-name">${names[0]}</a><span class="icon-envelope"></span>${link(0)}<div class="author-affiliation">Ice University, Toronto, ON, Canada</div></li>`],
    ['www.tandfonline.com',`<span class="entryAuthor"><span class="author">${names[0]}</span><span class="author-info"><b class="name">${names[0]}</b>${link(0)}<span class="affil">Ice University, Toronto, ON, Canada</span></span></span>`],
    ['ieeexplore.ieee.org',`<span itemprop="author"><span itemprop="name">${names[0]}</span><meta itemprop="identifier" content="${ids[0]}"><span itemprop="affiliation">Ice University, Toronto, ON, Canada</span></span>`],
  ]) {
    const {read,api}=fixture(t,html,host,'');
    const r=read();assert.deepEqual(r.authors,[names[0]],host);
    const [a]=r.authorDetails;assert.equal(a.orcid,ids[0],host);
    const [unit]=api.authorUnits(a);assert.equal(unit.locality,'Toronto',host);assert.equal(unit.locations.at(-1).code,'CA',host);
  }
});

test('DOM updates alone attach a delayed card; ambiguous or unrelated controls never dispatch mail',async t=>{
  const {w,api,saved}=fixture(t,`<span class="author-name" aria-describedby="p1">${names[0]}</span><a href="mailto:${address}">Email</a>
    <form><button>Send email</button></form><span class="author-name">${names[1]}</span>`);
  let clicks=0; w.document.addEventListener('click',()=>clicks++);
  api.listenForHistory();api.installMutationObserver();await api.trackCurrentPage();const before=saved();
  w.document.body.insertAdjacentHTML('beforeend',`<aside id="p1" role="tooltip"><a href="https://orcid.org/${ids[0]}?from=demo">ORCID</a></aside>`);
  await new Promise(resolve=>w.setTimeout(resolve,240));
  assert.deepEqual(saved().authorDetails.map(a=>a.orcid),[ids[0],'']);assert.equal(clicks,0);
  assert.deepEqual(saved().openTimes,before.openTimes);
});

test('unnamed inline cards stay scoped and independent of their visual order',t=>{
  for(const order of [[0,1],[1,0]]) {
    const html=order.map(i=>`<li class="loa__item"><span class="author-name">${names[i]}</span><div class="author-info" hidden>
      ${link(i)}<p>Department of Sciences, ${i?'Ice':'River'} University, London, UK</p></div></li>`).join('');
    const {read}=fixture(t,`<ul class="loa">${html}</ul>`,'onlinelibrary.wiley.com');
    const r=read();assert.deepEqual(r.authors,names);
    assert.deepEqual(r.authorDetails.map(a=>a.orcid),ids);
    assert.deepEqual(r.authorDetails.map(a=>a.affiliationDetails[0].name),['River University','Ice University']);
  }
});

test('structured author data selects the current DOI and ignores recommendations, even when listed first', t=>{
  const other={doi:'10.5555/other',author:[{name:names[0],orcid:ids[1]}]};
  const current={doi,author:[{name:names[0],orcid:ids[0],affiliation:'River University, London, UK'}]};
  for (const host of ['journals.plos.org','www.mdpi.com','ieeexplore.ieee.org','link.springer.com']) {
    const graph=[other,current].map(row=>({'@type':'ScholarlyArticle',identifier:row.doi,...row}));
    const state={props:{pageProps:{article:{doi,authors:[{fullName:names[1],orcidId:ids[1]},{name:names[0],orcidId:ids[0]}]},recommendations:[other]}}};
    const {read}=fixture(t,`<script type="application/ld+json">${JSON.stringify(graph)}</script>
      <script type="application/json">${JSON.stringify(state)}</script>`,host);
    const result=read();assert.deepEqual(result.authors,names,host);
    assert.deepEqual(result.authorDetails.map(p=>p.orcid),ids,host);
    assert.equal(result.authorDetails[0].affiliations.length,1,host);
  }
});

test('two homonyms on one paper require a matching ORCID before attaching contact details', t=>{
  const meta=ids.map(id=>`<meta name="citation_author" content="${names[0]}"><meta name="citation_author_orcid" content="${id}">`).join('');
  for(const i of [-1,0,1]) {
    const {read}=fixture(t,`<div class="author-info"><h3>${names[0]}</h3>${i===-1?'':link(i)}${mail}</div>`,'journal.example',meta);
    const r=read();assert.deepEqual(r.authorDetails.map(a=>a.orcid),ids);
    assert.deepEqual(r.authorDetails.map(a=>a.emails),ids.map((_,j)=>j===i?[address]:[]));
  }
});

test('masked contacts and loading fields never persist, and later unmasked data still attaches', async t => {
  for (const token of ['{{contact.email}}', 'a***z', 'a••z', 'a…z']) {
    const masked = [token, 'example.invalid'].join('@');
    const { w, api, saved } = fixture(t, `<div class="loa"><a class="author-name" aria-controls="item">${names[0]}<i class="icon-mail_outline"></i></a>
      <div id="item" class="author-info"><a href="mailto:${masked}">${masked}</a>
      <a itemprop="url" href="https://orcid.org/{{author.orcid}}">ORCID</a><p class="affiliation">Loading…</p></div>
      <span class="author-name">{{author.displayName}}</span></div>`, 'agupubs.onlinelibrary.wiley.com');
    await api.trackCurrentPage();
    const before = saved(), [author] = before.authorDetails;
    assert.deepEqual(before.authors, names);
    assert.equal(author.orcid, '');
    assert.deepEqual([author.emails, author.links, author.affiliations, author.affiliationDetails], [[], [], [], []]);
    assert.equal(author.isCorrespondingAuthor, true);
    w.document.querySelector('#item').innerHTML = mail + link(0);
    await api.trackCurrentPage();
    assert.deepEqual(saved().authorDetails[0].emails, [address]);
    assert.equal(saved().authorDetails[0].orcid, ids[0]);
    assert.deepEqual(saved().openTimes, before.openTimes);
  }
});

test('a shared anonymous portal cannot claim a contact even after a trusted author click', async t => {
  for (const index of [0, 1]) for (const icon of [true, false]) {
    const rows = names.map(n => `<li class="author"><span class="author-name">${n}</span>
      <button type="button" aria-controls="shared" aria-expanded="true"><i class="icon-envelope"></i>Show email</button></li>`).join('');
    const { w, api, saved } = fixture(t, `<ul class="authors">${rows}</ul>`);
    await api.trackCurrentPage();
    const b = w.document.querySelectorAll('button')[index];
    api.followAuthorControl({isTrusted:true, composedPath:() => icon ? [b.firstElementChild, b] : [b]});
    w.document.body.insertAdjacentHTML('beforeend', `<aside id="shared" class="author-panel">${mail}${link(index)}</aside>`);
    await api.trackCurrentPage();
    assert.ok(saved().authorDetails.every(a => !a.orcid && !a.emails.length));
    w.document.querySelector('#shared').setAttribute('data-author-name', names[index]);
    await api.trackCurrentPage();
    assert.deepEqual(saved().authorDetails.map(a => a.orcid), ids.map((id, i) => i === index ? id : ''));
  }
});

// Science journals expose an RDFa roster and a separate, usually collapsed,
// contributor section. Both corresponding authors can have the same printed '*'.
const scienceNames = [...names, 'Kim Demo'];
const scienceMail = [address, '', ['kim', 'example.invalid'].join('@')];
const scienceNamesHtml = i => scienceNames[i].split(' ').map((s, j) =>
  `<span property="${j ? 'familyName' : 'givenName'}">${s}</span>`).join(' ');
const scienceHeader = `<div class="contributors"><span class="authors"><span role="list">${scienceNames.map((_, i) =>
  `<span property="author" typeof="Person" role="listitem"><a href="#con${i}">${scienceNamesHtml(i)}</a>
    ${i === 1 ? '' : link(i / 2)}</span>`).join(', ')}</span></span></div>`;
const scienceJson = `<script type="application/ld+json">${JSON.stringify({ '@type':'Article', name:'Study',
  author:scienceNames.map(name => ({'@type':'Person', name})) })}</script>`;
const scienceNotes = `<section class="core-authors-notes">${[2,0].map(i => `<div role="doc-footnote"><div class="label">*</div>
  <div id="cor${i}" role="paragraph">Corresponding author. Email: <a href="mailto:${scienceMail[i]}">Contact</a></div></div>`).join('')}</section>`;
const scienceUnits = [
  ['Department One, River University, University Park, USA.', 'Department Two, River University, University Park, USA.'],
  ['Geological Survey, Utrecht, Netherlands.'],
  ['Dipartimento di Fisica, Università di Esempio, Roma, Italy.', 'River University, University Park, USA.'],
];
function scienceCard(i, directMail = false) {
  return `<div id="con${i}" property="author" typeof="Person" data-expandable="item">
    <div class="heading" aria-controls="con${i}_content" role="button" aria-expanded="false"><h5>${scienceNamesHtml(i)}
      <sup class="xref"><a href="#${scienceMail[i] ? 'cor' : 'fn'}${i}" role="doc-noteref">*</a></sup>
      ${i === 1 ? '' : link(i / 2)}${directMail && scienceMail[i] ? `<a property="email" href="mailto:${scienceMail[i]}">Email</a>` : ''}
    </h5></div><div id="con${i}_content" class="content" role="region" style="display:none">
      <div class="affiliations">${scienceUnits[i].map(s => `<div property="affiliation" typeof="Organization"><span property="name">${s}</span></div>`).join('')}</div>
      <div class="core-credits"><span class="heading">Roles</span>: Investigation ${i}.</div>
      <div class="core-author-link"><a href="/authored-by/Sample/${i}">View all articles</a></div></div></div>`;
}

test('Science RDFa: linked author details survive card order, repeated bylines and identical note symbols', t => {
  for (const order of [[0,1,2], [2,0,1]]) for (const direct of [false, true]) {
    const html = scienceHeader.repeat(2) + `<section class="core-authors">${order.map(i=>scienceCard(i, direct)).join('')}</section>` +
      scienceNotes + `<div class="references">${scienceHeader}<section class="core-authors">${scienceCard(1).replace('Geological Survey','Unrelated')}</section></div>`;
    const {read, api} = fixture(t, html, 'www.science.org', scienceJson);
    const {authors, authorDetails:people} = read();
    assert.deepEqual(authors, scienceNames);
    assert.deepEqual(people.map(a=>a.isCorrespondingAuthor), [true,false,true]);
    assert.deepEqual(people.map(a=>a.orcid), [ids[0],'',ids[1]]);
    assert.deepEqual(people.map(a=>a.emails), [[scienceMail[0]],[],[scienceMail[2]]]);
    assert.deepEqual(people.map(a=>a.affiliations), scienceUnits);
    people.forEach((a,i) => {
      assert.ok(a.links.includes(`https://www.science.org/authored-by/Sample/${i}`));
      assert.equal(a.contribution, `Investigation ${i}.`);
      assert.deepEqual(a.roles, []);
    });
    const units = people.map(a => structuredClone(api.authorUnits(a)));
    assert.deepEqual(units.map(us => us.map(u => u.name)), [['River University'],['Geological Survey'],['Università di Esempio','River University']]);
    assert.deepEqual(units.map(us => us[0].locations.map(p => p.code || p.name)), [['US'], ['Utrecht','NL'], ['Roma','IT']]);
    assert.equal(units[0][0].addressNote,'University Park');
    assert.match(units[0][0].description, /Department One/);
    assert.match(units[0][0].description, /Department Two/);
  }
});

test('Science: late collapsed panels enrich the saved visit, with no clicks or speculative contact', async t => {
  const {w, api, saved} = fixture(t, scienceHeader, 'www.science.org', scienceJson);
  let clicks = 0;
  w.document.addEventListener('click', () => clicks++);
  api.listenForHistory(); api.installMutationObserver(); await api.trackCurrentPage();
  const first = saved();
  assert.deepEqual(first.authorDetails.map(a => a.orcid), [ids[0],'',ids[1]]);
  assert.ok(first.authorDetails.every(a => !a.isCorrespondingAuthor));
  w.document.body.insertAdjacentHTML('beforeend', `<section class="core-authors">${scienceCard(1)}${scienceCard(2)}</section>${scienceNotes}`);
  await new Promise(resolve => w.setTimeout(resolve, 240));
  const next = saved();
  assert.deepEqual(next.authorDetails.map(a=>a.isCorrespondingAuthor), [false,false,true]);
  assert.deepEqual(next.authorDetails[1].affiliations, scienceUnits[1]);
  assert.deepEqual(next.authorDetails[2].emails, [scienceMail[2]]);
  assert.deepEqual(next.openTimes, first.openTimes);
  assert.equal(next.lastSeenAt, first.lastSeenAt);
  assert.equal(clicks, 0);
});

test('Science: a footnote link takes precedence over a reused star and conflicting card targets', t => {
  const single = scienceNotes.replace('Corresponding author. Email:', 'Present address:');
  const html = scienceHeader + `<section class="core-authors">${scienceCard(0)}${scienceCard(1)}
    ${scienceCard(2).replace('id="con2"','id="con1"')}</section>` + single.replace('id="cor2"','id="fn2"');
  const {read} = fixture(t, html, 'www.science.org', scienceJson);
  const {authorDetails:people} = read();
  assert.deepEqual(people.map(p=>p.isCorrespondingAuthor), [true,false,false]);
  assert.deepEqual(people.map(p=>p.emails), [[address],[],[]]);
  assert.deepEqual(people[2].affiliations, []);
  assert.deepEqual(people[1].affiliations, scienceUnits[1]);
});

test('Science: explicit contributor targets separate homonyms and reject unlinked same-name panels', t => {
  for (const count of [1, 2]) for (const order of [[0,1], [1,0]]) {
    const people = [0,1].slice(0, count);
    const json = `<script type="application/ld+json">${JSON.stringify({ '@type': 'Article', name:'Study',
      author:people.map(() => ({'@type':'Person', name:names[0]})) })}</script>`;
    const roster = people.map(i => `<span property="author"><a href="#con${i}">${scienceNamesHtml(0)}</a>${link(i)}</span>`);
    const cards = order.map(i => `<div property="author" id="con${i}"><h5>${scienceNamesHtml(0)}</h5>
      <span property="affiliation">University ${i}, Utrecht, Netherlands.</span><a href="mailto:${scienceMail[i*2]}">Email</a></div>`);
    const {read} = fixture(t, `<div class="contributors">${roster.join('')}</div>
      <section class="core-authors">${cards.join('')}</section>`, 'www.science.org', json);
    const result = read().authorDetails;
    assert.deepEqual(result.map(a=>a.orcid), ids.slice(0, count));
    assert.deepEqual(result.map(a=>a.emails), people.map(i=>[scienceMail[i*2]]));
    assert.deepEqual(result.map(a=>a.affiliations), people.map(i=>[`University ${i}, Utrecht, Netherlands.`]));
  }
});

test('parallel title blocks select one roster and keep author references local to its language', t=>{
  const roster = ['李明','王宁'];
  const block = (lang, people) => `<div class="article${lang}"><ul class="article-author">${people.map((name,i)=>
    `<li><a data-authorid="p${i}">${name}</a><sup class="authorTag"><span class="com-num">${i ? '2' : '1, 2'}</span></sup></li>`).join('')}</ul>
    <ul class="addresswrap"><li class="article-author-address" data-afftagid="aff2"><span>2.</span><p>${lang} University, Paris, France</p></li>
    <li class="article-author-address" data-afftagid="aff1"><span>1.</span><p>中国云南大理 671000 测试研究中心</p></li></ul>
    <div class="com-author-info"><b>Corresponding author:</b><p class="author-info-txzz" id="p1">${lang==='Cn'?'王宁':'R. S.'}${mail}</p></div></div>`;
  for(const lang of ['Cn','En']) {
    const people=lang==='Cn'?roster:names;
    const {read,api}=fixture(t,block('En',names)+block('Cn',roster),'journal.example',people.map(n=>`<meta name="citation_author" content="${n}">`).join(''));
    const r=read();assert.deepEqual(r.authors,people);
    assert.deepEqual(r.authorDetails.map(a=>a.affiliations.length),[2,1]);
    assert.deepEqual(r.authorDetails.map(a=>a.emails),[[],[address]]);
    assert.deepEqual(r.authorDetails.map(a=>a.isCorrespondingAuthor),[false,true]);
    const units=api.authorUnits(r.authorDetails[0]);assert.equal(units[0].name,'测试研究中心');
    assert.equal(units[0].locality,'大理');assert.equal(units[0].locations[0].name,'云南');
    assert.equal(units[0].postal,'671000');assert.equal(units[1].name,lang+' University');
  }
});

test('numbered Chinese bylines preserve repeated school departments and do not turn a star into correspondence', t=>{
  const line='李 明1，2*，王宁1，3，赵 平1，2';
  const html=`<table><tr><td class="J_author_cn">${line}</td></tr><tr><td class="J_author_dizhi">（1. 示例大学 实验室，四川 成都 610000；2. 示例大学 甲学院，四川 成都 610000；3. 示例大学 乙学院，四川 成都 610000）</td></tr></table>`;
  const {read,api}=fixture(t,html,'journal.example',`<meta name="citation_authors" content="${line}"><meta name="citation_authors" content="LI Ming, WANG Ning, ZHAO Ping">`);
  const r=read();assert.deepEqual(r.authors,['李明','王宁','赵平']);
  assert.ok(r.authorDetails.every(a=>!a.isCorrespondingAuthor&&a.affiliations.length===2));
  const dept=api.authorUnits(r.authorDetails[1]);assert.equal(dept.length,1);assert.equal(dept[0].name,'示例大学');
  assert.match(dept[0].description,/实验室.*乙学院/);assert.equal(dept[0].locality,'成都');assert.equal(dept[0].locations[0].name,'四川');
  const single=fixture(t,'<table><tr><td class="J_author_cn">李 明*，王宁</td></tr><tr><td class="J_author_dizhi">（示例大学，成都 610000）</td></tr></table>','journal.example','').read();
  assert.deepEqual(single.authorDetails.map(a=>a.affiliations),[['示例大学，成都 610000'],['示例大学，成都 610000']]);
});

test('collapsible panels separate biographies, explicit correspondence, numbered lines and revision dates', t=>{
  const {read}=fixture(t,`<h3 class="abs-tit">Study</h3><p><span>李明<sup>1)</sup>(${mail}), 王宁<sup>2)</sup><sup>*</sup></span></p>
    <div id="divPanel"><address><li><sup class="mag-xml-aff-label-sup">1)</sup><institution-wrap>甲大学</institution-wrap>, 北京 100000<br><sup class="mag-xml-aff-label-sup">2)</sup>乙大学, 成都 610000</li></address>
    <ul class="code-style"><li><span><code>收稿日期:</code>2024-03-01</span><span><code>修回日期:</code>2024-04-05</span></li>
    <li><code>通讯作者:</code> 王宁</li><li><code>作者简介:</code><div class="mag-xml-author-note">李明, ${mail}</div></li></ul></div>`,
    'journal.example','<meta name="citation_authors" content="李明, 王宁"><meta name="citation_authors" content="LI Ming, WANG Ning">');
  const r=read();assert.deepEqual(r.authors,['李明','王宁']);assert.deepEqual(r.authorDetails.map(a=>a.isCorrespondingAuthor),[false,true]);
  assert.deepEqual(r.authorDetails.map(a=>a.emails),[[address],[]]);assert.deepEqual(r.authorDetails.map(a=>a.affiliations),[['甲大学, 北京 100000'],['乙大学, 成都 610000']]);
  assert.deepEqual([r.receivedDate,r.revisedDate],['2024-03-01','2024-04-05']);
});

test('bilingual archive: allow the article path, not the whole domain, and use the primary name list', t=>{
  const host='html.rhhz.net', path='/dqwlxb/2020-01-1.htm';
  const eligible=url=>[...source.matchAll(/@include\s+\/(.+)\/$/gm)].some(m=>new RegExp(m[1]).test(url));
  assert.equal(eligible(`https://${host}${path}`),true);assert.equal(eligible(`https://${host}/other/anything.htm`),false);
  const meta=['李明','LI Ming','王宁','WANG Ning'].map(n=>`<meta name="dc.creator" content="${n}">`).join('')+'<meta name="dc.publisher" content="示例学报">';
  const {api,read}=fixture(t,`<div class="article"><div class="author_name_list">李明<sup>1</sup>, 王宁<sup>2</sup><sup><img title="通讯作者">${mail}</sup></div>
    <div class="layout_arrows_content"><div class="affiliation_list"><div>1. 甲大学, 北京 100000;<br>2. 乙大学, 成都 610000</div></div></div></div>
    <div class="article"><div class="author_name_list">LI Ming, WANG Ning</div></div>`,host,meta,path);
  assert.ok(api.academicPage());const r=read();assert.equal(r.journal,'示例学报');assert.deepEqual(r.authors,['李明','王宁']);
  assert.deepEqual(r.authorDetails.map(a=>a.isCorrespondingAuthor),[false,true]);assert.deepEqual(r.authorDetails.map(a=>a.emails),[[],[address]]);
  assert.deepEqual(r.authorDetails.map(a=>a.affiliations),[['甲大学, 北京 100000'],['乙大学, 成都 610000']]);
});

test('class-target author modals require a unique control and matching name, not just a mail link', t=>{
  const meta='<meta name="citation_author" content="Example, Alex"><meta name="citation_author" content="Sample, Robin">';
  for(const mode of ['own','wrong','shared','duplicate']) {
    const modal=`<div class="modal author42"><h3 class="modal-title">${mode==='wrong'?names[1]:names[0]}</h3>CORRESPONDING AUTHOR ${mail}${link(0)}</div>`;
    const {read}=fixture(t,`<div class="authors-with-affiliations"><span data-target=".author42">${names[0]}</span><span data-target=".author${mode==='shared'?42:43}">${names[1]}</span></div>${modal.repeat(mode==='duplicate'?2:1)}`,'journal.example',meta);
    const r=read();assert.deepEqual(r.authorDetails.map(a=>a.isCorrespondingAuthor),[mode==='own',false]);
    assert.deepEqual(r.authorDetails.map(a=>a.emails),[mode==='own'?[address]:[],[]]);
    assert.deepEqual(r.authorDetails.map(a=>a.orcid),[mode==='own'?ids[0]:'','']);
  }
});

test('shared affiliation email and equal contribution are not personal correspondence',t=>{
  const meta=names.map(n=>`<meta name="citation_author" content="${n}"><meta name="citation_author_institution" content="1Department of Testing; Department of Methods, Demo University, Paris, France; email: ${address}">`).join('');
  const {api,read}=fixture(t,`<a class="item-meta-data__journal-title-link" href="/journal/demo">Demo Journal</a>
    <span class="meta-value authors">${names.map(n=>`<a class="nonDisambigAuthorLink" href="/search">${n}</a><sup>1,*</sup>`).join('')}</span>
    <div class="authornote-details"><div class="authorNote"><span class="note_number">*</span>These authors contributed equally</div></div>`,'journal.example',meta);
  const r=read();assert.equal(r.journal,'Demo Journal');assert.ok(r.authorDetails.every(a=>!a.emails.length&&!a.isCorrespondingAuthor&&a.isCoFirstAuthor));
  for(const a of r.authorDetails){assert.doesNotMatch(a.affiliations.join(' '),/@|^1Department/);const u=api.authorUnits(a);assert.equal(u.length,1);assert.match(u[0].description,/Testing.*Methods/);assert.equal(u[0].locations[0].name,'Paris');}
});

test('ScienceDirect: implicit address is group-local, never guessed for multiple or conflicting references',t=>{
  const part=(tag,text,id)=>({'#name':tag,_:text,$:{id}});
  const author=(name,ref)=>({'#name':'author',fullName:name,$$:[{'#name':'cross-ref',$:{refid:ref}},part('contributor-role','Software'),part('contributor-role','Data curation')]});
  const group=(...nodes)=>({'#name':'author-group',$$:nodes});
  const one=part('affiliation','First University, Paris, France','aff1'),two=part('affiliation','Second University, Berlin, Germany','aff2');
  for(const mode of ['sole','multiple','explicit','unknown']) {
    const state={authors:{content:[group(author(names[0],'cr1'),one,part('correspondence','Corresponding author','cr1')),
      group(author(names[1],mode==='explicit'?'aff1':mode==='unknown'?'aff9':'fn1'),two,part('footnote','Short note','fn1'),...(mode==='multiple'?[part('affiliation','Extra University','aff3')]:[]))]}};
    const {read}=fixture(t,`<script>window.__PRELOADED_STATE__=${JSON.stringify(state)};</script>`,'www.sciencedirect.com',citation,'/science/article/pii/DEMO');
    const people=read().authorDetails;assert.deepEqual(people.map(a=>a.affiliations),[[one._],mode==='sole'?[two._]:mode==='explicit'?[one._]:[]]);
    assert.deepEqual(people.map(a=>a.isCorrespondingAuthor),[true,false]);assert.equal(people[0].contribution,'Software; Data curation');
  }
});

test('printed numbers outrank list order, duplicate or conflicting addresses remain unresolved', t=>{
  for (const [refs,lines,expected] of [
    ['2', [['1','1','First'],['2','2','Second']], ['Second']],
    ['1', [['1','1','First'],['1','1','Other']], []],
    ['1', [['1','2','Wrong']], []], ['', [['1','2','Wrong']], []],
    ['', [['1','','Shared']], ['Shared']], ['', [['1','1','First'],['2','2','Second']], []],
  ]) {
    const {read}=fixture(t,`<div class="articleEn"><ul class="article-author"><li><a data-authorid="id1">${names[0]}</a><sup><span class="com-num">${refs}</span></sup></li></ul>
      ${lines.map(([id,n,org])=>`<li class="article-author-address" data-afftagid="aff${id}"><span>${n}</span><p>${org}<span class="sowise-org-label"> 机构 </span></p></li>`).join('')}</div>`,'journal.example','');
    assert.deepEqual(read().authorDetails[0].affiliations,expected);
  }
});

test('plural bylines parse one language, including multi-digit addresses, without splitting family names', t=>{
  for(const [line,expected] of [['李 明1，12*，王宁2，3，',['李明','王宁']],['Example, Alex; Sample, Robin',['Example, Alex','Sample, Robin']],['Alex Example, Robin Sample',names]]) {
    const {read}=fixture(t,'','journal.example',`<meta name="citation_authors" content="${line}"><meta name="citation_authors" content="Different roster">`);
    const r=read();assert.deepEqual(r.authors,expected);assert.ok(r.authorDetails.every(a=>!a.isCorrespondingAuthor));
  }
});

test('journal flyouts require matching visible and card names, not a shared address or list position', t=>{
  const units=['Institute of Testing, Paris, France','Field Research Station, Lyon, France'];
  const meta=names.map((name,i)=>`<meta name="citation_author" content="${name.split(' ').reverse().join(', ')}">`+
    units.slice(0,i+1).map(u=>`<meta name="citation_author_institution" content="${u}">`).join('')).join('');
  const ld=`<script type="application/ld+json">${JSON.stringify({'@type':'ScholarlyArticle',name:'Study',author:names.map((name,i)=>({name,affiliation:units.slice(0,i+1).join(' ').replaceAll(',', ' , ')}))})}</script>`;
  const row=(i,wrong)=>`<div class="al-author-name"><a class="linked-name">${names[i]}&#8288;${i?'<span class="contributor-corresponding" title="Corresponding author"></span>':''}</a>
    <span class="al-author-info-wrap"><div class="info-card-author"><div class="info-card-name">${names[wrong?0:i]}<span class="info-card-footnote">1</span></div>
    <div class="info-card-affilitation">${units.slice(0,i+1).map((u,j)=>`<div class="aff"><span class="label">${j+1}</span><span class="institution">${u.split(',')[0]}</span>, ${u.split(', ').slice(1).join(', ')}</div>`).join('')}</div>
    ${i?`<div class="info-author-correspondence">Corresponding author: ${mail}</div><div class="info-card-location">${link(i)}</div>`:''}</div></span></div>`;
  for(const wrong of [true,false]) {
    const {read,api}=fixture(t,`<div class="al-authors-list">${row(0,false)}${row(1,wrong)}</div>`,'journal.example',meta+ld);
    const a=read().authorDetails;assert.equal(a.length,2);assert.deepEqual(a.map(p=>p.affiliations),[[units[0]],units]);
    assert.deepEqual(a.map(p=>api.authorUnits(p).length),[1,2]);assert.deepEqual(a.map(p=>p.orcid),['',wrong?'':ids[1]]);
    assert.deepEqual(a.map(p=>p.isCorrespondingAuthor),[false,!wrong]);assert.deepEqual(a.map(p=>p.emails),[[],wrong?[]:[address]]);
  }
});

test('flattened metadata copies do not create a third address or erase the second lab at the same university',t=>{
  const units=['Laboratory One, Demo University, Paris, France','Laboratory Two, Demo University, Paris, France'];
  const meta=`<meta name="citation_author" content="${names[0]}">`+units.map(x=>`<meta name="citation_author_institution" content="${x.replaceAll(',','')}">`).join('');
  const {read,api}=fixture(t,`<div class="author-info"><p class="author-name">${names[0]}</p>${units.map(u=>`<p>${u}</p>`).join('')}</div>`, 'journal.example',meta);
  const [a]=read().authorDetails;assert.deepEqual(a.affiliations,units);
  const parsed=api.authorUnits(a);assert.equal(parsed.length,1);assert.equal(parsed[0].locations[0].name,'Paris');
  assert.match(parsed[0].description,/Laboratory One.*Laboratory Two/);
});

test('publisher issue, online and revision dates stay distinct even when dc.date occurs first',t=>{
  const meta='<meta name="dc.date" content="2025-12-10"><meta name="citation_online_date" content="2025-12-10"><meta name="citation_publication_date" content="2026-01-05">';
  const r=fixture(t,`<div class="core-history"><div>Published online: December 10, 2025</div><div>Published in issue: January 5, 2026</div></div>`,'journal.example',citation+meta).read();
  assert.deepEqual([r.availableOnlineDate,r.publishedDate],['2025-12-10','2026-01-05']);
  const journal=fixture(t,'<div class="metadata-pubhistory"><div class="pubhistory-entry">Revision Received: 01 Dec 2025</div><div class="pubhistory-entry">First Online: 23 Dec 2025</div></div>',
    'journal.example',citation+'<meta name="publish_date" content="2026-01-12">').read();
  assert.deepEqual([journal.revisedDate,journal.availableOnlineDate,journal.publishedDate],['2025-12-01','2025-12-23','2026-01-12']);
});

test('a second dialog view of a flyout cannot add every nested department as a new institution', t=>{
  const raw='Example University, Physics Laboratory, Paris, France';
  const html=`<div class="al-authors-list"><div class="al-author-name"><a class="linked-name">${names[0]}</a>
    <div class="al-author-info-wrap" role="dialog"><div class="info-card-author"><div class="info-card-name">${names[0]}</div>
    <div class="info-card-affilitation"><div class="aff"><div class="institution">Example University</div>, <div class="institution">Physics Laboratory</div>, <span class="city">Paris</span>, <div class="country">France</div></div></div>
    </div></div></div></div><div class="article-top-widget"><span class="article-date">December 24, 2026</span></div>`;
  const {read,api}=fixture(t,html,'journal.example',`<meta name="citation_author" content="${names[0]}"><meta name="citation_author_institution" content="${raw}">`);
  const r=read();assert.equal(r.publishedDate,'2026-12-24');assert.deepEqual(r.authorDetails[0].affiliations,[raw]);assert.equal(api.authorUnits(r.authorDetails[0]).length,1);
});

test('Wiley-style partially flattened copies prefer the complete punctuation and keep article-only credit',t=>{
  const raw='Test Laboratory, Field Institute, Example University, Qingdao, China';
  const meta=`<meta name="citation_author" content="${names[0]}"><meta name="citation_author_institution" content="Test Laboratory Field Institute, Example University Qingdao China">`;
  const html=`<div class="author-info"><p class="author-name">${names[0]}</p><p>${raw}</p><p>Contribution: Software, Investigation</p></div>`;
  const {read,api}=fixture(t,html.repeat(2),'journal.example',meta);const [p]=read().authorDetails;
  assert.deepEqual(p.affiliations,[raw]);assert.equal(api.authorUnits(p)[0].locations[0].name,'Qingdao');assert.equal(p.contribution,'Software, Investigation');assert.deepEqual(p.roles,[]);
});

test('RDFa nested author footnotes use their target even if another note reuses the symbol',t=>{
  const header=names.map((n,i)=>`<span property="author"><a href="#p${i}">${n}</a></span>`).join('');
  const cards=names.map((n,i)=>`<div property="author" id="p${i}"><h5>${n}<sup><a href="#afn1">†</a></sup></h5></div>`).join('');
  const html=`<div class="contributors">${header}</div><div class="core-authors">${cards}</div>
    <div role="doc-footnote"><div class="label">†</div><div id="afn1">These authors contributed equally.</div></div>
    <div role="doc-footnote"><div class="label">†</div><div id="cor1">Corresponding author.</div></div>`;
  const r=fixture(t,html).read();assert.deepEqual(r.authorDetails.map(p=>p.isCoFirstAuthor),[true,true]);assert.ok(r.authorDetails.every(p=>!p.isCorrespondingAuthor));
});

test('repeated joint correspondence paragraphs never transfer a coauthor’s email',t=>{
  const contacts=[address,['second','example.invalid'].join('@')];
  const joint=contacts.map(s=>`<a class="corr-email" href="mailto:${s}">${s}</a>`).join('; ');
  for(const own of [true,false]) for(const order of [[0,1],[1,0]]) {
    const cards=order.map(i=>`<div class="author-info"><p>Corresponding Author</p><p class="author-name">${names[i]}</p>
      ${own?`<a class="sm-account__link" href="mailto:${contacts[i]}">Email</a>`:''}<p>Correspondence to: both authors</p><p>${joint}</p></div>`);
    const r=fixture(t,cards.join('').repeat(2)).read();assert.deepEqual(r.authors,names);
    assert.deepEqual(r.authorDetails.map(p=>p.emails),contacts.map(s=>own?[s]:[]));
    assert.ok(r.authorDetails.every(a=>a.isCorrespondingAuthor));
  }
});

test('linked correspondence icons work without printed labels, but conflicting flyout IDs reject the card',t=>{
  for(const target of ['p1','wrong']) {
    const html=`<div class="al-authors-list"><div class="al-author-name"><a class="linked-name" aria-controls="${target}">${names[0]}<i class="icon-corresponding_author"></i></a>
      <div class="al-author-info-wrap" id="p1" role="dialog"><div class="info-card-author"><div class="info-card-name">${names[0]}</div>
      <div class="info-author-correspondence">${mail}</div></div></div></div></div>`;
    const [a]=fixture(t,html,'journal.example',`<meta name="citation_author" content="${names[0]}">`).read().authorDetails;
    assert.equal(a.isCorrespondingAuthor,target==='p1');assert.deepEqual(a.emails,target==='p1'?[address]:[]);
  }
});

test('a Wiley email control without a correspondence label is a contact only',t=>{
  for(const explicit of [false,true]) {
    const html=`<div class="loa"><a class="author-name accordion-tabbed__control" aria-controls="detail">${names[0]}<i class="icon-mail_outline"></i></a>
      <div class="author-info" id="detail">${explicit?'<p class="author-type">Corresponding Author</p>':''}<p class="author-name">${names[0]}</p>
      <a class="sm-account__link" href="mailto:${address}">Email</a></div></div>`;
    const [p]=fixture(t,html).read().authorDetails;
    assert.deepEqual(p.emails,[address]);assert.equal(p.isCorrespondingAuthor,explicit);
  }
});

test('Wiley first publication, manuscript acceptance, issue and record dates are independent',t=>{
  const meta=citation+'<meta name="citation_online_date" content="2025/03/15"><meta name="citation_publication_date" content="2025/03/01">';
  const header='<div class="epub-sections"><div class="epub-section"><span class="epub-state">First published: </span><span class="epub-date">23 February 2025</span></div></div>';
  const history='<ul><li>Issue Online: 15 March 2025</li><li>Version of Record online: 15 March 2025</li><li>Accepted manuscript online: 23 February 2025</li><li>Manuscript accepted: 17 February 2025</li></ul>';
  for(const html of [header,history,header+history]) {
    const r=fixture(t,html,'journal.example',meta).read();
    assert.equal(r.availableOnlineDate,'2025-02-23');assert.equal(r.publishedDate,'2025-03-01');
    assert.equal(r.acceptedDate,html.includes(history)?'2025-02-17':'');
    assert.equal(r.versionOfRecordDate,html.includes(history)?'2025-03-15':'');
  }
});

test('a unique article header refines partial publication metadata without changing a conflicting month or issue day',t=>{
  const header=day=>`<div class="core-date-published"><span property="datePublished">${day}</span></div>`;
  const july=header('31 Jul 2019');
  for(const [partial,html,expected] of [
    ['2019-07',july,'2019-07-31'],['2019',july.repeat(2),'2019-07-31'],
    ['2019-07-01',july,'2019-07-01'],['2019-06',july,'2019'],
    ['2019-07',july+header('30 Jul 2019'),'2019'],
    ['2019-07',`<div class="related-articles">${july}</div>`,'2019'],
    ['2019-02',header('31 Feb 2019'),'2019'],
  ]) {
    const meta=`${citation}<meta name="dc.Date" content="${partial}">`;
    assert.equal(fixture(t,html,'journal.example',meta).read().publishedDate,expected);
  }
});

test('a late publication header refines a visit rather than recording another one',async t=>{
  const {w,api,saved}=fixture(t,'','journal.example',citation+'<meta name="dc.Date" content="2019-07">');
  api.listenForHistory();api.installMutationObserver();await api.trackCurrentPage();
  const before=saved();assert.equal(before.publishedDate,'2019');
  w.document.body.insertAdjacentHTML('beforeend','<div class="core-date-published"><span property="datePublished">31 Jul 2019</span></div>');
  await Promise.resolve();await api.trackCurrentPage();
  assert.equal(saved().publishedDate,'2019-07-31');assert.deepEqual(saved().openTimes,before.openTimes);
  assert.equal(saved().visitCount,before.visitCount);assert.equal(saved().lastSeenAt,before.lastSeenAt);
});
