import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../paperTrail.user.js', import.meta.url), 'utf8');
function load(values, locale) {
  const sandbox = {
    navigator: { language: locale },
    GM_getValue: (key, fallback) => values.get(key) ?? fallback,
    GM_setValue: (key, value) => values.set(key, value),
  };
  const entry = 'init().catch(() => {});';
  return runInNewContext(source.replace(entry, `return {
    readLanguage, saveLanguage, messages, current: () => resolveLanguage(readLanguage()),
  };`), sandbox);
}

test('auto uses the primary browser locale, not the article language', () => {
  for (const locale of ['zh', 'zh-CN', 'zh-TW', 'zh-Hant-HK']) {
    assert.equal(load(new Map(), locale).current(), 'zh');
  }
  for (const locale of ['en', 'en-US', 'fr', undefined]) {
    assert.equal(load(new Map(), locale).current(), 'en');
  }
});

test('a saved language overrides the browser until auto is restored', () => {
  const values = new Map();
  const page = load(values, 'zh-CN');
  assert.equal(page.readLanguage(), 'auto');
  page.saveLanguage('en');
  assert.equal(load(values, 'zh-CN').current(), 'en');
  page.saveLanguage('zh');
  assert.equal(load(values, 'en-GB').current(), 'zh');
  page.saveLanguage('auto');
  assert.equal(load(values, 'en-GB').current(), 'en');
  assert.equal(values.size, 1);
});

test('both languages cover all controls, export columns and visit counts', () => {
  const { en, zh } = load(new Map(), 'en').messages;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort());
  for (const [, key] of source.matchAll(/data-label="(\w+)"/g)) assert.ok(en[key] && zh[key]);
  assert.deepEqual(Array.from(en.columns.slice(9)), ['Journal', 'Publisher', 'Open times', 'Revised', 'Available online', 'Version of record', 'First authors', 'Corresponding authors', 'Received to accepted (days)']);
  assert.deepEqual(Array.from(zh.columns.slice(9)), ['期刊', '出版社', '打开时间记录', '修回日期', '在线发表日期', '正式版本日期', '第一作者', '通讯作者', '收稿到接受天数']);
  assert.equal(en.visits(1), 'Opened once');
  assert.equal(en.visits(4), 'Opened 4 times');
  assert.equal(zh.visits(4), '打开 4 次');
});

test('the manager and in-page launcher embed the README icon', () => {
  const icon = readFileSync(new URL('../assets/icon.svg', import.meta.url), 'utf8');
  const encoded = source.match(/@icon\s+data:image\/svg\+xml;base64,(\S+)/)[1];
  assert.equal(Buffer.from(encoded, 'base64').toString(), icon);
  const compact = svg => svg.trim().replace(/>\s+</g, '><');
  assert.equal(compact(source.match(/<svg xmlns=[^]*?<\/svg>/)[0]), compact(icon));
  assert.match(icon,/viewBox="0 0 32 32"/);
  assert.equal(icon.match(/<circle\b/g).length,1); // Only the orbit core, no badge.
  for (const part of ['open','spark','complete','check']) assert.ok(icon.includes(`class="orbit-${part}"`));
  assert.doesNotMatch(source,/\.button\[data-match\]::after/);
});
