import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const file = 'paperTrail.user.js';
const log = readFileSync('CHANGELOG.md', 'utf8').replaceAll('\r\n', '\n');
const entries = new Map();
for (const section of log.split(/^## /m).slice(1)) {
  if (section.startsWith('[Unreleased]\n')) continue;
  const [header, ...lines] = section.split('\n');
  const version = header.match(/^\[(\d+\.\d+\.\d+)\] - \d{4}-\d{2}-\d{2}$/)?.[1];
  assert.ok(version && !entries.has(version), `Invalid or duplicate heading: ${header}`);
  const body = lines.join('\n').trim();
  assert.match(body, /^### English\n\n[\s\S]+\n\n### 简体中文\n\n[\s\S]+$/);
  assert.ok(log.includes(`[${version}]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v${version}\n`));
  entries.set(version, body);
}

function check(source, tag) {
  const version = source.match(/^\/\/ @version\s+(\d+\.\d+\.\d+)\s*$/m)?.[1];
  assert.ok(entries.has(version), `Missing release notes for ${version}`);
  if (tag) assert.equal(tag, `v${version}`, 'Tag and userscript version differ');
  new Script(source, { filename: file });
  return version;
}

const [target, asset = file] = process.argv.slice(2);
if (target === '--history') {
  // Check the actual early commits, which predate the CI workflow.
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  const commits = git('rev-list', '--reverse', 'HEAD', '--', file).trim().split('\n');
  const versions = new Set();
  for (const sha of commits) {
    const source = git('show', `${sha}:${file}`);
    const version = source.match(/^\/\/ @version\s+(\S+)/m)?.[1];
    if (entries.has(version)) versions.add(check(source));
  }
  for (const version of entries.keys()) assert.ok(versions.has(version), `No source for ${version}`);
  console.log(`Verified ${versions.size} historical userscript versions`);
} else {
  const version = check(readFileSync(asset, 'utf8'), target);
  process.stdout.write(entries.get(version) + '\n');
}
