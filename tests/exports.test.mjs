import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Script } from 'node:vm';
import { crc32, inflateRawSync } from 'node:zlib';

const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const script = new Script(source.replace('init().catch(() => {});', `
  downloadFile = capture;
  return { exportFilename, exportCsv, exportExcel, exportJson, excelText, WIDGET_ID,
    set(rows, lang) { records = rows; text = messages[lang]; },
    tables(flat) { return exportTables(exportRecords(records), flat); },
  };
`));
const stamp = '2026-12-29T03:33:00.000Z';
const mail = ['sample', 'example.invalid'].join('@');
const byline = [
  { name:'Alex Example', aliases:['A. Example'], orcid:'0000-0000-0000-001X', isCoFirstAuthor:true,
    affiliations:['Department One, River University, Boston, MA, 02139, USA', 'Ice Institute, Toronto, ON, Canada'],
    links:['https://example.org/author/1'], subjects:['Rock & ice'], roles:['Professor'], contribution:'Writing.' },
  { name:'Alex Example', orcid:'0000-0000-0000-0028', emails:[mail], isCorrespondingAuthor:true,
    sources:['https://example.org/author/2'], affiliationDetails:[{ name:'Tree Lab', raw:'Tree Lab, Paris, France', url:'https://tree.example/' }] },
  { name:'李示例', isCoFirstAuthor:true, isCorrespondingAuthor:true },
];
const sample = [
  { title:'=2+2', doi:'10.5555/demo', authorDetails:byline, openTimes:[stamp, stamp], visitCount:2,
    receivedDate:'2025-05-02', acceptedDate:'2025-05-02', sourceUrls:['https://journal.example/article/1'] },
  { title:'中文 "示例", <data> & more', link:'https://example.org/read', authors:['Legacy Name'], firstSeenAt:stamp, visitCount:8 },
  { title:'Unknown byline', authors:[] },
];
function session(lang, data = sample, compress = true) {
  const files = [];
  class LocalDate extends Date {
    constructor(...args) { super(...(args.length ? args : [2026, 11, 29, 11, 33, 59])); }
  }
  const api = script.runInNewContext({ Date: LocalDate, URL, location:new URL('https://example.org/'), Blob, TextEncoder,
    Response, CompressionStream:compress ? CompressionStream : undefined, GM_setValue:assert.fail, GM_xmlhttpRequest:assert.fail,
    capture(name, content, type) { files.push({ name, content, type }); } });
  api.set(data, lang);
  return { ...api, files };
}

// Inspect the actual package, independently of the writer, using Node's built-in inflater.
async function unzip(blob) {
  const bytes = Buffer.from(await blob.arrayBuffer());
  const end = bytes.length - 22;
  assert.equal(bytes.readUInt32LE(end), 0x06054b50);
  const parts = new Map();
  let index = bytes.readUInt32LE(end + 16);
  for (let i = 0; i < bytes.readUInt16LE(end + 10); i++) {
    assert.equal(bytes.readUInt32LE(index), 0x02014b50);
    const nameSize = bytes.readUInt16LE(index + 28);
    const name = bytes.toString('ascii', index + 46, index + 46 + nameSize);
    const start = bytes.readUInt32LE(index + 42);
    assert.equal(bytes.readUInt32LE(start), 0x04034b50);
    const offset = start + 30 + nameSize;
    const payload = bytes.subarray(offset, offset + bytes.readUInt32LE(index + 20));
    const raw = bytes.readUInt16LE(index + 10) === 8 ? inflateRawSync(payload) : payload;
    assert.equal(raw.length, bytes.readUInt32LE(index + 24));
    assert.equal(crc32(raw), bytes.readUInt32LE(index + 16));
    parts.set(name, raw.toString('utf8'));
    index += 46 + nameSize;
  }
  assert.equal(index, end);
  return parts;
}

test('all downloads use Paper Trail and zero-padded local date and time, not UTC or script internals', async () => {
  const s = session('zh');
  for (const [hour, minute] of [[0,0], [1,9], [11,33], [23,59]]) {
    const clock = new Date(2026, 0, 2, hour, minute);
    assert.equal(s.exportFilename('csv',clock), `Paper Trail_2026-01-02 ${String(hour).padStart(2,'0')}${String(minute).padStart(2,'0')}.csv`);
  }
  s.exportCsv(); s.exportJson(); await s.exportExcel();
  assert.deepEqual(s.files.map(f=>f.name), ['csv','json','xlsx'].map(x=>`Paper Trail_2026-12-29 1133.${x}`));
  assert.equal(s.WIDGET_ID, 'paper-trail-widget');
  assert.match(s.files[2].type, /spreadsheetml\.sheet$/);
});

test('paper, author and institution keys keep repeated names, sparse contacts, roles, old data and visit multiplicity aligned', () => {
  const original = structuredClone(sample);
  for (const lang of ['en','zh']) {
    const s = session(lang);
    const tables = structuredClone(s.tables(false));
    const [papers, authors, units, visits] = tables.map(t=>t.rows);
    for (const {rows,widths} of tables) {
      assert.equal(new Set(rows[0]).size, widths.length);
      assert.ok(rows.every(row=>row.length === widths.length));
    }
    assert.deepEqual(tables.map(t=>t.rows.length),[4,5,4,4]);
    assert.equal(papers[1][17],0); assert.equal(papers[2][17],null);
    assert.equal(papers[1][15],'Alex Example; 李示例');
    assert.equal(papers[1][16],'Alex Example; 李示例');
    assert.deepEqual(authors.slice(1).map(a=>[a[0],a[2],a[3]]),[[1,1,byline[0].name],[1,2,byline[1].name],[1,3,byline[2].name],[2,1,'Legacy Name']]);
    assert.equal(authors[1][8],''); assert.equal(authors[2][8],mail);
    assert.deepEqual(authors[1].slice(12,15),['Professor','Rock & ice','Writing.']);
    assert.deepEqual(units.slice(1).map(u=>[u[2],u[5],u[6],u[8],u[11]]),[[1,1,'River University','Boston','US'],[1,2,'Ice Institute','Toronto','CA'],[2,1,'Tree Lab','Paris','FR']]);
    assert.equal(units[1][12],'02139'); assert.equal(units[3][13],'https://tree.example/');
    assert.deepEqual(visits.slice(1).map(v=>[v[0],v[2],v[3]]),[[1,1,stamp],[1,2,stamp],[2,1,stamp]]);
    const [csv] = s.tables(true);
    assert.equal(csv.rows[0].length,42); assert.equal(new Set(csv.rows[0]).size,42);
    assert.equal(csv.rows[1][22],`[2] ${mail}`);
    assert.equal(csv.rows[1][30],'[1.1] River University; [1.2] Ice Institute; [2.1] Tree Lab');
    s.exportCsv(); s.exportJson();
    assert.match(s.files[0].content,/^\uFEFF/); assert.match(s.files[0].content,/"'=2\+2"/);
    assert.match(s.files[0].content,/中文 ""示例"", <data> & more/);
    const rows = JSON.parse(s.files[1].content);
    assert.deepEqual(rows[0].openTimes, original[0].openTimes);
    assert.deepEqual(rows[0].authorDetails[1].affiliationDetails, byline[1].affiliationDetails);
    assert.equal(rows[0].authorDetails[0].units[0].department, 'Department One');
    assert.equal(rows[1].authorDetails[0].name,'Legacy Name');
    assert.deepEqual(sample,original);
  }
});

test('Excel archives open with or without native deflate; text cannot become a formula or external link', async () => {
  for (const compress of [false,true]) for (const lang of ['zh','en']) {
    const s = session(lang, sample, compress); await s.exportExcel();
    const files = await unzip(s.files[0].content);
    assert.equal(files.size,9);
    const book = files.get('xl/workbook.xml');
    const names = [...book.matchAll(/<sheet name="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(names,lang==='en'?['Papers','Authors','Institutions','Visits']:['论文','作者','单位','访问记录']);
    for (let i=1; i<=4; i++) {
      const xml = files.get(`xl/worksheets/sheet${i}.xml`);
      assert.match(xml,/state="frozen"/); assert.match(xml,/<autoFilter ref="A1:/);
      assert.doesNotMatch(xml,/<f[ >]|<hyperlink/);
    }
    assert.match(files.get('xl/worksheets/sheet1.xml'),/t="inlineStr"><is><t xml:space="preserve">=2\+2<\/t>/);
    assert.match(files.get('xl/worksheets/sheet1.xml'),/中文 &quot;示例&quot;, &lt;data&gt; &amp; more/);
    assert.match(files.get('xl/worksheets/sheet3.xml'),/>02139<\/t>/);
  }
});

test('empty exports retain all headers; invalid XML and Excel limits fail safely', async () => {
  const s = session('en',[]); await s.exportExcel();
  const files = await unzip(s.files[0].content);
  for (let i=1;i<=4;i++) assert.equal(files.get(`xl/worksheets/sheet${i}.xml`).match(/<row /g).length,1);
  assert.equal(s.excelText('a\u0000b\r\n🧭'),'a�b&#13;\n🧭');
  assert.equal(s.excelText('_x000A_'),'_x005F_x000A_');
  const huge = session('zh',[{title:'x'.repeat(32768)}]);
  await assert.rejects(huge.exportExcel(), /Excel cell limit/);
  assert.equal(huge.files.length,0);
});
