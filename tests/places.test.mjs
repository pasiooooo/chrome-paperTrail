import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const code = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const api = new Script(code.replace('init().catch(() => {});', `return {
  normalizeAffiliation, placeLabel, directoryPlaces, placeBook, regionMatch, cityMatch,
  libraryDirectory, affiliationView, exportRecords, exportTables
};`)).runInNewContext({ URL, location:new URL('https://journal.example/'), GM_xmlhttpRequest:assert.fail });
const parse = line => api.normalizeAffiliation('Example University, ' + line);
const places = unit => Object.fromEntries(api.directoryPlaces(unit).map(p => [p.kind, api.placeLabel(p,unit)]));
const row = (key, raw) => ({key, title:key, visitCount:1, openTimes:['2026-09-10T10:00:00Z'],
  authorDetails:[{name:'Test Author',affiliations:[raw]}]});

test('Penn State postal label is neither a city nor a reason to infer State College', () => {
  for (const suffix of ['University Park, PA 16802, USA','University Park PA 16802-1000',
    'University Park Pennsylvania 16802, USA',
    'University Park, Pennsylvania 16802',
    'University Park, Pennsylvania, United States of America', 'University Park, PA', '大学帕克，宾夕法尼亚州，美国']) {
    const raw = 'Pennsylvania State University, ' + suffix;
    const unit = api.normalizeAffiliation(raw);
    assert.deepEqual(places(unit), {region:'Pennsylvania',country:'United States'}, suffix);
    assert.equal(unit.locality,''); assert.equal(unit.raw,raw);
    assert.match(unit.addressNote,/University Park|大学帕克/);
    assert.deepEqual(places(api.normalizeAffiliation(unit)),places(unit));
  }
  const explicit = parse('University Park, State College, PA 16802, USA');
  assert.equal(explicit.addressNote,'University Park'); assert.equal(places(explicit).city,'State College');
  for (const suffix of ['TX 75205', 'MD 20782','IL 60484','IA 52595']) {
    assert.equal(places(parse(`University Park, ${suffix}, USA`)).city, 'University Park',suffix);
  }
  assert.equal(places(parse('College Park, MD, USA')).city,'College Park');
  assert.equal(places(parse('College Station, TX, USA')).city,'College Station');
});

test('explicit city tags and previously parsed locations are hints, not authority', () => {
  const name='Pennsylvania State University', raw=name+', University Park PA 16802, USA';
  const placesUS=[{kind:'region',name:'PA'},{kind:'country',name:'United States',code:'US'}];
  for (const input of [
    {name,address:{addressCountry:'US',addressRegion:'PA',addressLocality:'University Park',postalCode:'16802'}},
    {name,raw,locations:[{name:'University Park',kind:'city'}, ...placesUS]},
    {name,raw,locality:'University Park',locations:placesUS},
    {name,raw,locations:[{kind:'city',name:'University Park'},placesUS[1]]},
    {name,raw,locations:[{name:'University Park PA'},{name:'USA'}]},
  ]) {
    const before=structuredClone(input), unit=api.normalizeAffiliation(input);
    assert.deepEqual(places(unit),{region:'Pennsylvania',country:'United States'});
    assert.equal(unit.addressNote,'University Park'); assert.equal(unit.postal,'16802');
    assert.deepEqual(input,before);
  }
  for (const [city,region] of [['Cambridge','Unknown State'],['Imaginary City','Atlantis'],['Boston','Texas']]) {
    const unit=api.normalizeAffiliation({name,address:{addressCountry:'USA',addressLocality:city,addressRegion:region}});
    assert.equal(places(unit).city,undefined);
    assert.equal(places(unit).region,region==='Texas'?'Texas':undefined);
  }
});

test('no name fragment, nearby campus, foreign code, conflict or miss becomes a city', () => {
  for (const line of ['North Campus, PA, USA','University Park, USA','Old Boston Campus, MA, USA',
    'University Park, TX 16802, USA','Springfield, USA','Cambridge, MA, Canada','Boston, TX, USA',
    'Wuhan, Guangdong, China', 'Suzhou, China','Suzhou, Anhui 215000, China', '仙林校区，江苏省，中国',
    'Crawley WA 6009, Australia','North Campus, Unknown Region, USA','Paris, London, UK, France',
    'Springfield, IL, MA, USA','Unlisted Village, Switzerland','Research Campus, USA']) {
    assert.equal(places(parse(line)).city,undefined,line);
  }
  assert.equal(places(parse('Crawley, England, UK')).city,'Crawley');
  assert.equal(places(parse('London, Ontario, Canada')).city,'London');
  assert.equal(places(parse('Roma, Queensland, Australia')).city,'Roma');
  assert.equal(places(parse('Roma, Italy')).city,'Rome');
  assert.equal(places(parse('CH-8092 Zürich, Switzerland')).city,'Zurich');
  assert.equal(places(parse('D-37077 Göttingen, Germany')).city,'Göttingen');
  assert.equal(places(parse('Amsterdam, 1098 XH, Netherlands')).city,'Amsterdam');
  for (const name of ['Gossendorf','Gössendorf']) assert.equal(api.cityMatch(name,'AT','06')?.en,name);
});

test('full names, abbreviations, scripts and accents must agree with the geographic hierarchy', () => {
  for (const [suffix,city,region] of [
    ['Seattle WA 98195, USA','Seattle','Washington State'],['Washington, DC 20001, USA','Washington','District of Columbia'],
    ['New York, NY, USA','New York City','New York State'],['Athens, GA, USA','Athens','Georgia'],
    ['Perth WA 6000 Australia','Perth','Western Australia'],['Toronto ON M5S 1A1, Canada','Toronto','Ontario'],
    ['Victoria, BC, Canada','Victoria','British Columbia'], ['München, Bayern, Germany','Munich','Bavaria'],
    ['Oxford OX1 3AN, England, UK','Oxford','England'], ['Paris, Ile-de-France, France','Paris','Île-de-France'],
    ['Tsukuba, Ibaraki Prefecture, Japan','Tsukuba','Ibaraki'], ['Dharwad, Karnataka, India','Dharwad','Karnataka'],
    ['São Paulo, SP, Brazil','São Paulo','São Paulo'], ['Zürich, ZH, Switzerland','Zurich','Zurich'],
    ['Amsterdam, Noord-Holland, The Netherlands','Amsterdam','North Holland'],
    ['Center Point, AL, USA','Center Point','Alabama'],['Pike Road, AL, USA','Pike Road','Alabama'],
    ['University Heights, IA, USA','University Heights','Iowa'],['Port Washington, WI, USA','Port Washington','Wisconsin'],
    ['University Heights OH 44118, USA','University Heights','Ohio'],
    ['Center Point AL 35215, USA','Center Point','Alabama'],
    ['Orléans, Centre-Val de Loire, France','Orléans','Centre-Val de Loire'],
    ['Misato, Saitama, Saitama, Japan','Misato, Saitama','Saitama'],
    ['广东省深圳市南山区，中国','Shenzhen','Guangdong'], ['湖北省武汉市 430000，中国','Wuhan','Hubei'],
    ['山西太原 030000','Taiyuan','Shanxi'], ['Xi’an, Shaanxi 710000, China',"Xi'an",'Shaanxi'],
    ['广西壮族自治区南宁市，中国','Nanning','Guangxi'], ['呼和浩特市，内蒙古自治区，中国','Hohhot','Inner Mongolia'],
    ['吉林省吉林市，中国','Jilin','Jilin'], ['Wuhan, Hubei Province, PRC','Wuhan','Hubei'],
  ]) {
    const unit=parse(suffix), result=places(unit);
    assert.equal(result.city,city,suffix); assert.equal(result.region,region,suffix);
    assert.deepEqual(places(api.normalizeAffiliation(unit)),result,suffix);
  }
});

test('all US and mainland Chinese province codes resolve in the correct country; a state is not an out-of-state town', () => {
  for (const country of ['US','CA','AU','CN','DE','BR','JP','IN']) {
    const book=api.placeBook(country);
    for (const zone of book.zones.values()) {
      if (zone.code === '-') continue;
      assert.equal(api.regionMatch(zone.en,country)?.code,zone.code,zone.en);
      if(country==='CN') assert.equal(api.regionMatch(zone.zh,country)?.code,zone.code);
      if(country==='US') {
        assert.equal(api.regionMatch(zone.code,country)?.code,zone.code);
        assert.equal(places(parse(`${zone.en}, USA`)).region,zone.en,zone.en);
      }
    }
  }
  assert.equal(api.placeBook('US').zones.size,51);
  assert.equal(api.placeBook('CN').zones.size,33);
  assert.equal(api.regionMatch('PA','CA'),undefined);
});

test('same-name cities have separate search, link and count scopes, including pinyin and postal prefixes', () => {
  const rows=['Springfield, IL, USA','Springfield, Massachusetts, USA','Springfield, USA',
    'Suzhou, Anhui, China','Suzhou, Jiangsu, China','苏州，中国','Suzhou 234000, China','Suzhou 215000, China']
    .map((addr,i)=>row(String(i),'Example University, '+addr));
  const before=structuredClone(rows);
  for (const locale of ['en','zh']) {
    const cities=api.libraryDirectory(rows,'location',locale).filter(e=>e.kind==='city');
    assert.equal(cities.length,4);
    const expected={IL:['0'],MA:['1'],'01':['3','6'],'04':['4','5','7']};
    for (const e of cities) {
      assert.equal(e.count,expected[e.admin].length); assert.ok(e.caption.includes(' · '));
      const view=api.affiliationView(rows,'location',e.label,'all',e);
      assert.deepEqual(Array.from(view.rows,r=>r.key),expected[e.admin]);
      if(locale==='zh' && e.country==='CN') assert.equal(e.shown,e.admin==='01'?'宿州':'苏州');
    }
  }
  assert.deepEqual(rows,before);
});

test('old campus data stays in original text but not in exported city columns or city directories', () => {
  const name='Pennsylvania State University', raw=name+', University Park, PA, 16802, USA';
  const rows=[row('a',raw),row('b','Example University, University Park, TX 75205, USA')];
  rows[0].authorDetails[0].affiliationDetails=[{name,raw,locality:'University Park',postal:'16802',locations:[
    {kind:'region',name:'PA'},{kind:'country',code:'US',name:'United States'}]}];
  const before=structuredClone(rows), result=api.exportRecords(rows);
  const units=result[0].authorDetails[0].units;
  assert.equal(units.length,1); assert.equal(units[0].city,''); assert.equal(units[0].region,'PA');
  assert.equal(units[0].postal,'16802'); assert.equal(units[0].raw,raw);
  assert.equal(result[1].authorDetails[0].units[0].city,'University Park');
  const book=api.exportTables(result)[2].rows;
  assert.deepEqual(Array.from(book[1].slice(8,11)),['','PA','United States']);
  assert.equal(book[2][8],'University Park');
  const flat=api.exportTables(result,true)[0].rows;
  assert.equal(flat[1][32],''); assert.equal(flat[2][32],'[1.1] University Park');
  const cities=api.libraryDirectory(rows,'location','en').filter(e=>e.kind==='city');
  assert.deepEqual(Array.from(cities,e=>[e.label,e.admin,e.count]),[['University Park','TX',1]]);
  assert.deepEqual(rows,before);
});
