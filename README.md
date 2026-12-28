# Paper Trail

[简体中文](docs/README.zh-CN.md)

Keep a local list of the papers you open in Chrome. Paper Trail is a Tampermonkey userscript that groups visits by DOI, so you can find a paper again even if you opened it on different sites.

**Development build: 0.1.5** · [Install from main](https://raw.githubusercontent.com/pasiooooo/chrome-paperTrail/main/paperTrail.user.js) · [Review the script](paperTrail.user.js) · [User guide](docs/usage.md) · [Changelog](CHANGELOG.md)

## Get started

1. Install [Tampermonkey](https://www.tampermonkey.net/) and allow it to run userscripts in Chrome.
2. Open the install link above and confirm **Paper Reading Tracker**. If you see source code instead, paste the entire file into **Create a new script** in Tampermonkey and save. There is no build step or separate release package.
3. Reload an article page. After any verification screen clears, look for **已记录** (recorded). Select **📚** at the bottom right to see the title, authors, dates, DOI or URL, and open count. The interface is in Simplified Chinese.
4. Refresh the same tab. The count should stay the same that day. Use **导出 CSV** for a spreadsheet or **导出 JSON** for the complete records.

![Paper Trail panel with two synthetic papers, three dates per paper, DOI links and export controls](docs/demo/panel.png)

## What gets recorded?

- **Opens, not reading time.** Opening the same DOI in a new tab adds a visit, not a second paper. Without a DOI, the script falls back to the normalized page URL.
- **Available metadata only.** Missing dates stay blank. The script does not parse files inside Chrome's built-in PDF viewer or bypass verification screens.
- **Local history.** The script runs on top-level HTTP(S) pages and keeps up to 5,000 records. It does not upload your list. Open the panel only on trusted sites: displayed entries become part of the page DOM. [Permissions and limitations](docs/usage.md#privacy-and-storage)

## Development

The installable file is the source. With Node.js 24 or later, run `node --check paperTrail.user.js`, `node --test` and `node scripts/check-public.mjs` from a clean checkout. No npm dependencies are needed. Tests use synthetic pages, not a live Tampermonkey installation.

The [script history](https://github.com/pasiooooo/chrome-paperTrail/commits/main/paperTrail.user.js) preserves the pre-Git development steps as individual commits. These snapshots are not GitHub releases.
