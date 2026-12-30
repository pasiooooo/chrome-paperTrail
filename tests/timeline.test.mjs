import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const api = runInNewContext(source.replace('init().catch(() => {});', `return {
  processingDays, timelineEntries, orderedPapers, historySections, visitTimeline, localIsoTime,
  displayName, affiliationView, authorUnits, placeLabel, affiliationTarget,
  csv(rows, locale) {
    records = rows; text = messages[locale]; let data;
    downloadFile = (_, content) => { data = content; };
    exportCsv(); return data;
  },
};`), { URL, location:new URL('https://journal.example/paper') });
const sample = {key:'sample',receivedDate:'2024-09-13',revisedDate:'2024-11-26',acceptedDate:'2024-11-27',
  availableOnlineDate:'2024-12-07',publishedDate:'2025-01-01',versionOfRecordDate:'2025-01-16'};

test('receipt to acceptance is distinct from revision and generic publication dates', () => {
  assert.equal(api.processingDays(sample),75);
  const entries = api.timelineEntries(sample);
  assert.deepEqual(Array.from(entries,e=>e.gap),[null,74,1,10,40]);
  assert.deepEqual(Array.from(entries,e=>e.field),['receivedDate','revisedDate','acceptedDate','availableOnlineDate','versionOfRecordDate']);
  assert.equal(api.timelineEntries({...sample,revisedDate:''})[1].gap,75);
  assert.equal(api.timelineEntries({...sample,revisedDate:'2024'})[2].gap,null);
  assert.equal(api.timelineEntries({publishedDate:'2025'})[0].date,'2025');
});

test('day counts are calendar differences across leap days, time zones and DST', () => {
  const days = (receivedDate,acceptedDate) => api.processingDays({receivedDate,acceptedDate});
  assert.equal(days('2024-02-28','2024-03-01'),2);
  assert.equal(days('2024-03-09','2024-03-11'),2);
  assert.equal(days('2024-11-02','2024-11-04'),2);
  assert.equal(days('2025-02-03','2025-02-03'),0);
  for (const date of ['2024','2024-12','2023-02-29','2024-02-31','2025-01-02','bad','',undefined]) {
    assert.equal(days(date,'2025-01-01'),null);
  }
  assert.equal(days('2025-01-01',undefined),null);
});

test('duration sort keeps unknowns last in either direction without disturbing pin or groups', () => {
  const rows = [sample,{key:'unknown'}, {key:'zero',receivedDate:'2025-01-01',acceptedDate:'2025-01-01'},
    {key:'reversed',receivedDate:'2025-01-02',acceptedDate:'2025-01-01'}];
  for (const order of ['asc','desc']) {
    const sorted = api.orderedPapers(rows,'processing',order);
    assert.deepEqual(Array.from(sorted,r=>r.key),[...(order==='asc'?['zero','sample']:['sample','zero']),'unknown','reversed']);
    const sections = api.historySections(rows,'unknown','processing',order,'journal');
    assert.equal(sections[0].pinned,true); assert.equal(sections[0].rows[0],rows[1]);
    assert.equal(sections[1].rows[0],sorted[0]);
    assert.equal(sections.flatMap(g=>g.rows).length,4);
  }
  assert.equal(rows[0],sample);
});

test('visit timeline orders exact instants newest first, preserving legacy endpoints and counted duplicates', () => {
  const firstSeenAt='2025-06-30T23:00:00.000Z',lastSeenAt='2025-07-02T02:30:20.789Z';
  const t='2025-07-01T02:00:00.000Z';
  const row={firstSeenAt,lastSeenAt,visitCount:5,openTimes:[t,'bad',null,t]};
  assert.deepEqual(Array.from(api.visitTimeline(row)),[lastSeenAt,t,t,firstSeenAt]);
  assert.deepEqual(Array.from(api.visitTimeline({...row,openTimes:[]})),[lastSeenAt,firstSeenAt]);
  assert.deepEqual(Array.from(api.visitTimeline({firstSeenAt,lastSeenAt:firstSeenAt})),[firstSeenAt]);
  assert.deepEqual(row.openTimes,[t,'bad',null,t]);
  const date=new Date(lastSeenAt);
  const pad=n=>String(n).padStart(2,'0');
  assert.equal(api.localIsoTime(lastSeenAt),`${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:20`);
  assert.equal(api.localIsoTime(null),'');
});

test('legacy date precision is preserved; malformed visit times do not become invented instants', () => {
  const firstSeenAt='2025-02-01',lastSeenAt='2025-02-17';
  const openTimes=['2025','2025-02','2025-02-29','2025-02-29T12:00:00Z','2025-02-01T24:00:00Z',true,1,null];
  assert.deepEqual(Array.from(api.visitTimeline({firstSeenAt,lastSeenAt,openTimes})),[lastSeenAt,firstSeenAt]);
  assert.equal(api.localIsoTime(firstSeenAt),firstSeenAt);
  const offset='2025-02-01T10:20:00+05:30';
  assert.deepEqual(Array.from(api.visitTimeline({firstSeenAt:offset,lastSeenAt:'2025-02-01T04:50:00Z'})),['2025-02-01T04:50:00.000Z']);
});

test('CSV keeps elapsed days in column 18 before author and affiliation details, including zero and unknown', () => {
  for(const lang of ['en','zh']) {
    const rows=api.csv([{...sample,journal:'A',publisher:'B'}, {...sample,acceptedDate:sample.receivedDate}, {}],lang).split('\r\n');
    const cells=rows.map(row=>row.replace(/^\uFEFF?"|^"|"$/g,'').split('","'));
    assert.ok(cells.every(row=>row.length===42));
    assert.deepEqual(cells[1].slice(9,11),['A','B']);
    assert.deepEqual(cells.slice(1).map(row=>row[17]),['75','0','']);
  }
});

test('bilingual full names share the detail view but never replace original bylines', () => {
  const a={affiliations:['Pennsylvania State University, University Park, PA, 16802, USA']};
  const b={affiliations:['宾夕法尼亚州立大学，大学帕克，宾夕法尼亚州，美国']};
  const rows=[a,b].map((author,i)=>({key:String(i),authorDetails:[author]}));
  const before=structuredClone(rows);
  const [unit]=api.authorUnits(a);
  const labels=lang=>[api.displayName('institution',unit.name,lang), ...unit.locations.map(p=>api.displayName('location',api.placeLabel(p,unit),lang))];
  assert.deepEqual(labels('en'),['Pennsylvania State University','Pennsylvania','United States']);
  assert.deepEqual(labels('zh'),['宾夕法尼亚州立大学','宾夕法尼亚州','美国']);
  for (const label of ['PA','Pennsylvania','宾夕法尼亚州','美国','United States']) assert.equal(api.affiliationView(rows,'location',label).rows.length,2,label);
  assert.equal(api.affiliationView(rows,'institution','Penn State').rows.length,2);
  assert.equal(api.affiliationView(rows,'institution','University of Pennsylvania').rows.length,0);
  assert.equal(api.displayName('location','NYC','en'),'New York City');
  assert.equal(api.displayName('location','北京市','en'),'Beijing');
  assert.equal(api.displayName('institution','清华大学','en'),'Tsinghua University');
  assert.equal(api.displayName('institution','Unknown University','zh'),'Unknown University');
  assert.deepEqual(rows,before);
});

test('a country, a state and namesake schools retain separate detail targets', () => {
  const us='University of Georgia, Athens, GA, USA';
  const ge='University of Georgia, Tbilisi, Georgia';
  const author = (name) => ({name:'Example',affiliations:[name]});
  const rows=[us,ge].map((raw,i)=>({key:String(i),authorDetails:[author(raw)]}));
  const units=api.authorUnits({affiliations:[us,ge]});
  assert.equal(units.length,2);
  const state=api.affiliationTarget(units[0],units[0].locations[0]);
  const nation=api.affiliationTarget(units[1],units[1].locations[1]);
  assert.equal(state.label,nation.label);
  for (const [index,target,zh] of [[0,state,'佐治亚州'], [1,nation,'格鲁吉亚']]) {
    assert.equal(api.displayName('location',target.label,'zh',target),zh);
    const view=api.affiliationView(rows,'location',target.label,'all',target);
    assert.deepEqual(Array.from(view.rows),[rows[index]]);
    const [school]=view.related;
    const back=api.affiliationView(rows,'institution',school.label,'all',school);
    assert.deepEqual(Array.from(back.rows),[rows[index]]);
    assert.ok(back.related.some(p=>p.kind===target.kind && p.country===target.country && p.label===target.label));
  }
  assert.deepEqual(Array.from(api.affiliationView(rows,'location','Georgia').rows),[rows[1]]);
  assert.deepEqual(Array.from(api.affiliationView(rows,'location','GA').rows),[rows[0]]);
});

test('city shorthand and region codes use position, explicit kind and country', () => {
  const [foreign]=api.authorUnits({affiliations:['Example University, BJ, France']});
  assert.equal(foreign.addressNote,'BJ');
  assert.deepEqual(Array.from(foreign.locations,p=>p.kind),['country']);
  for (const [address,locality,en,zh] of [
    ['University Park, PA, USA','','Pennsylvania','宾夕法尼亚州'],
    ['New York, NY, USA','New York','New York State','纽约州'],
    ['LA, USA','','Los Angeles','洛杉矶'],['Baton Rouge, LA, USA','Baton Rouge','Louisiana','路易斯安那州'],
    ['Seattle, WA, USA','Seattle','Washington State','华盛顿州'], ['Perth, WA, Australia','Perth','Western Australia','西澳大利亚州'],
    ['Victoria, BC, Canada','Victoria','British Columbia','不列颠哥伦比亚省'],['BJ, China','','Beijing','北京'],
    ['北京市, 中国','','Beijing','北京'],
  ]) {
    const [unit]=api.authorUnits({affiliations:[`Example University, ${address}`]});
    assert.equal(unit.locality,locality,address);
    assert.equal(unit.locations.length,2,address);
    const target=api.affiliationTarget(unit,unit.locations[0]);
    assert.equal(api.displayName('location',target.label,'en',target),en,address);
    assert.equal(api.displayName('location',target.label,'zh',target),zh,address);
  }
});

test('known school aliases take precedence over departments and share a country-specific identity', () => {
  for (const [address,zh,en] of [
    ['MIT, Cambridge, MA, USA','麻省理工学院','Massachusetts Institute of Technology'],
    ['UCLA, LA, CA, USA','加利福尼亚大学洛杉矶分校','University of California, Los Angeles'],
    ['ETH Zurich, Zurich, Switzerland','苏黎世联邦理工学院','ETH Zurich'],
    ['University of Georgia, Athens, GA, USA','佐治亚大学','University of Georgia'],
    ['University of Georgia, Tbilisi, Georgia','格鲁吉亚大学','University of Georgia'],
  ]) {
    const author={affiliations:[`Department of Engineering, ${address}`]};
    const [unit]=api.authorUnits(author), target=api.affiliationTarget(unit);
    assert.equal(unit.description,'Department of Engineering');
    assert.equal(api.displayName('institution',unit.name,'zh',target),zh);
    assert.equal(api.displayName('institution',zh,'en',target),en);
    assert.equal(api.affiliationView([{authorDetails:[author]}],'institution',zh,'all',target).rows.length,1);
  }
  assert.equal(api.displayName('institution','MIT','zh',{country:'IN'}),'MIT');
});
