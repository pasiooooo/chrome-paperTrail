// Report locations, never matching values. Images still require manual review.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const git = (...args) => execFileSync('git', args, { maxBuffer: 8 * 1024 * 1024 });
const staged = process.argv.includes('--staged');
const paths = staged
  ? git('diff', '--cached', '--name-only', '--diff-filter=ACMRT', '-z')
  : git('ls-files', '-z');
const checks = [
  ['local path', /(?:\b[A-Za-z]:[\\/](?!\/)|\/(?:Users|home)\/[^/\s]+\/)/i],
  ['email address', /[\w.+-]+@(?!users\.noreply\.github\.com\b)[\w-]+(?:\.[\w-]+)+/i],
  ['credential', /(?:\bgh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bBearer\s+[\w.-]{16,})/i],
  ['secret assignment', /\b(?:api[_-]?key|password|access[_-]?token|client[_-]?secret|cookie)\b["']?\s*[:=]\s*["']?[^\s"']{8,}/i],
  ['signed URL', /[?&](?:x-amz-signature|signature|sig|token)=[^&\s]{6,}/i],
];
function flag(path, reason) {
  console.error(`${path}: ${reason}`);
  process.exitCode = 1;
}
for (const path of paths.toString('utf8').split('\0').filter(Boolean)) {
  if (/(?:^|\/)(?:\.env(?:\..*)?|(?:(?:~\$)?Paper Trail_|paper-reading-records).*\.(?:json|csv|xlsx)|.*\.(?:pem|key|har|log))$/i.test(path)) {
    flag(path, 'local data file');
    continue;
  }
  const data = staged ? git('show', `:${path}`) : readFileSync(path);
  if (data.includes(0)) {
    if (!/^docs\/demo\/.+\.png$/i.test(path)) flag(path, 'unexpected binary');
    continue;
  }
  const lines = data.toString('utf8').split('\n');
  for (const [i, line] of lines.entries()) {
    for (const [reason, pattern] of checks) {
      if (pattern.test(line)) flag(`${path}:${i + 1}`, reason);
    }
  }
}
