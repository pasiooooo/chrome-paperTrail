import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const script = read('paperTrail.user.js');
const version = script.match(/^\/\/ @version\s+(\S+)/m)[1];
const latest = 'https://github.com/pasiooooo/chrome-paperTrail/releases/latest';
const asset = `${latest}/download/paperTrail.user.js`;

test('both homepages identify the active language, host and stable installer', () => {
  for (const [path, languages, locale] of [
    ['README.md', '**English** · [简体中文](docs/README.zh-CN.md)', 'en'],
    ['docs/README.zh-CN.md', '[English](../README.md) · **简体中文**', 'zh'],
  ]) {
    const page = read(path);
    for (const required of [languages, 'Tampermonkey 5.0+', 'assets/icon.svg', `panel-${locale}.png`, `(${latest})`, `(${asset})`]) {
      assert.ok(page.includes(required), `${path}: ${required}`);
    }
    assert.doesNotMatch(page, /\b\d+\.\d+\.\d+\b|Development build|开发版：/);
  }
  assert.match(script, /^\/\/ @name[ \t]+Paper Trail\r?$/m);
  assert.match(script, /^\/\/ @namespace[ \t]+local\.paper-reading-tracker\r?$/m);
  assert.doesNotMatch(script, /^\/\/ @match\s+\*:\/\/\*\/\*/m);
  assert.match(script, /^\/\/ @include\s+https:\/\/github\.com\/robots\.txt\*/m);
  for (const key of ['updateURL', 'downloadURL']) {
    assert.equal(script.match(new RegExp(`^// @${key}\\s+(\\S+)`, 'm'))[1], asset);
  }
});

test('local documentation links and image paths resolve', () => {
  for (const file of ['README.md', 'docs/README.zh-CN.md', 'docs/usage.md', 'docs/usage.zh-CN.md', 'docs/release-notes.md']) {
    for (const [, link] of read(file).matchAll(/(?:\]\(|src=")([^)"\s]+)/g)) {
      if (link.startsWith('https://')) continue;
      const [path, anchor] = link.split('#');
      const destination = new URL(path || file, path ? new URL(file, root) : root);
      assert.ok(existsSync(destination), `${file}: ${link}`);
      if (anchor) {
        const headings = readFileSync(destination, 'utf8').split('\n').filter(line => line.startsWith('#'));
        assert.ok(headings.some(line => line.replace(/^#+ /, '').trim().toLowerCase().replaceAll(' ', '-') === anchor), link);
      }
    }
  }
});

test('only the matching tag can extract a single bilingual release', () => {
  const notes = tag => spawnSync(process.execPath, ['scripts/release-notes.mjs', tag], { cwd: root, encoding: 'utf8' });
  const actual = notes(`v${version}`);
  assert.equal(actual.status, 0, actual.stderr);
  assert.match(actual.stdout, /^### English\n/);
  assert.equal(actual.stdout.match(/^### 简体中文$/gm)?.length, 1);
  assert.doesNotMatch(actual.stdout, /^## /m);
  assert.notEqual(notes('v999.999.999').status, 0);
});
