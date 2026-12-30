import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Script } from 'node:vm';

const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
const hook = new Script(source.replace('init().catch(() => {});', `return {
  readAutoOpen, AUTO_OPEN_KEY, panelFrame, launcherPosition, onPanelDrag, flagArt, libraryDirectory, affiliationView,
  regionPairs, countryInfo, flagData,
};`));
const prefs = new Map();
const api = hook.runInNewContext({ URL, location:new URL('https://journal.example/article/1'),
  GM_getValue:(key, fallback) => prefs.get(key) ?? fallback, GM_setValue:assert.fail });

test('old sidebar preferences are ignored and automatic opening stays independent', () => {
  const reads = [];
  const upgraded = hook.runInNewContext({ GM_getValue(key, fallback) {
    reads.push(key);
    return key === 'paperTrail.panelMode' ? 'sidebar' : fallback;
  }, GM_setValue:assert.fail });
  assert.equal(upgraded.readAutoOpen(),true);
  assert.deepEqual(reads,[api.AUTO_OPEN_KEY]);
  assert.doesNotMatch(source,/paperTrail\.panelMode|preference-panel-mode|data-docked/);
  prefs.set(api.AUTO_OPEN_KEY, false);
  assert.equal(api.readAutoOpen(),false);
  const fallback = hook.runInNewContext({ localStorage:{getItem:key => key === api.AUTO_OPEN_KEY ? 'false' : null} });
  assert.equal(fallback.readAutoOpen(),false);
  const blocked = hook.runInNewContext({ GM_getValue() { throw new Error('storage blocked'); } });
  assert.equal(blocked.readAutoOpen(),true);
});

test('the floating panel clamps to usable bounds without changing the default dimensions', () => {
  const frame = api.panelFrame;
  const large = {width:2200,height:1800};
  assert.equal(frame(1440,1000,large).width,1404);
  assert.equal(frame(1440,1000,large).height,908);
  assert.equal(frame(1440,1000).width,660);
  assert.equal(frame(1440,1000).height,null);
  for (const width of [300,390,768,880,1024,1440,2400]) {
    for (const size of [large,{width:0,height:0},undefined]) {
      const floating=frame(width,800,size);
      assert.ok(floating.width <= width-36);
      assert.ok(floating.height === null || floating.height <= 708);
    }
  }
  assert.deepEqual(large,{width:2200,height:1800});
});

test('one compact launcher stays inside the viewport without reserving a second action', () => {
  for (const width of [320,390,884,1440]) {
    for (const point of [{x:-10,y:-40},{x:55,y:9000},{x:9999,y:400},undefined]) {
      const {x,y}=api.launcherPosition(width,800,point);
      assert.ok(x>=6 && x+32<=width-6 && y>=6 && y+32<=794);
    }
    assert.deepEqual({...api.launcherPosition(width,800)},{x:width-38,y:750});
  }
});

test('pointer capture separates a tap from a drag, ignores other pointers and cancels cleanly', () => {
  const events=new Map(); let offset=null, captured=null, clicks=0;
  const button={addEventListener:(key,fn)=>events.set(key,fn),setPointerCapture:id=>{captured=id;}};
  api.onPanelDrag(button,()=>({update:(x,y)=>{offset=[x,y];},cancel:()=>{offset=null;}}));
  function send(type,dx=0,props={}) {
    const e={type, button:0, pointerId:3, isPrimary:true, clientX:30+dx, clientY:10, detail:1,
      preventDefault(){clicks++;},stopImmediatePropagation(){},...props};
    events.get(type)(e);
  }
  send('pointerdown',0,{button:2});assert.equal(captured,null);
  send('pointerdown');assert.equal(captured,3);
  send('pointermove',30,{pointerId:4});send('pointerup',2);send('click');
  assert.equal(offset,null);assert.equal(clicks,0);
  send('pointerdown');send('pointermove',22);assert.deepEqual(offset,[22,0]);
  send('pointerup',35);send('lostpointercapture');send('click');send('click',0,{detail:0});
  assert.deepEqual(offset,[35,0]);assert.equal(clicks,1);
  for(const end of ['pointercancel','lostpointercapture']) {
    send('pointerdown');send('pointermove',42);send(end);send('pointerup',45);assert.equal(offset,null);
  }
});

test('every supported country or territory has only static offline shapes, including Canada', () => {
  const codes = api.regionPairs.split(/\s+/).map(pair => pair.slice(0, 2));
  assert.equal(new Set(codes).size, 249);
  assert.deepEqual(Object.keys(api.flagData).sort(), codes.sort());
  for (const code of codes) {
    const art = api.flagArt(code);
    assert.equal(api.countryInfo(api.countryInfo(code).name).code, code);
    assert.match(art, /^<svg viewBox="[-.\d ]+">.+<\/svg>$/, code);
    assert.match(art, /<(path|circle|ellipse)\b/, code);
    assert.doesNotMatch(art, /<(?!\/?(?:svg|path|g|circle|ellipse)\b)|\b(?:on\w+|href|style|class|id)=|url\(|https?:/i, code);
  }
  const maple = api.flagArt('CA').match(/<g fill="red"><path d="([^"]+)/)[1];
  assert.equal(maple.match(/[Mm]/g).length, 3); // Red edges and maple leaf.
  assert.ok(maple.split('M').at(-1).length > 100);
  for (const code of ['ZZ', 'C', 'constructor', '__proto__', null]) assert.equal(api.flagArt(code), '');
});

test('the Australian flag is local vector art and the directory exposes city, region and country separately', () => {
  const art=api.flagArt('AU');
  assert.match(art,/fill="#00008b"/);
  assert.equal(art.match(/<g fill="#FFF"><path d="([^"]+)/)[1].match(/[mM]/g).length,6);
  assert.doesNotMatch(art,/https?:|<text/);
  assert.doesNotMatch(source,/flag\.dataset\.symbol|127397/);
  const raw='Example University, Perth WA 6000, Australia';
  const author={name:'Example',affiliations:[raw]};
  const rows=[{key:'1',authorDetails:[author,author]},{key:'2',authorDetails:[author]}];
  const before=structuredClone(rows);
  for (const locale of ['en','zh']) {
    const entries=api.libraryDirectory(rows,'location',locale);
    assert.deepEqual(Array.from(entries,entry=>entry.kind),['city','region','country']);
    assert.deepEqual(Array.from(entries,entry=>entry.shown),locale==='en'
      ? ['Perth','Western Australia','Australia'] : ['珀斯','西澳大利亚州','澳大利亚']);
    for (const entry of entries) {
      assert.equal(entry.count,2);
      assert.equal(api.affiliationView(rows,'location',entry.label,'all',entry).rows.length,2);
    }
  }
  assert.deepEqual(rows,before);
});
