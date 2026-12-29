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
    return {extractPaper, authorUnits, trackCurrentPage, installMutationObserver, listenForHistory, followAuthorControl, STORAGE_KEY};`));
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
    assert.deepEqual(units.map(us => us[0].locations.map(p => p.code || p.name)), [['University Park','US'], ['Utrecht','NL'], ['Roma','IT']]);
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
