# Paper Trail

<img align="right" src="assets/icon.svg" width="76" alt="">

**English** · [简体中文](docs/README.zh-CN.md)

**Find papers you opened on different sites in one local history, grouped by DOI.**

`Tampermonkey 5.0+` · `Google Chrome` · [Latest release](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[Install Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [Quick start](#quick-start) · [Guide](docs/usage.md) · [Changelog](CHANGELOG.md)

![English history panel with sorting, grouping, linked paper titles, journals and open times](docs/demo/panel-en.png)

*Fictional papers in the default view: most recently opened first, with no grouping.*

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) in Chrome and allow it to run userscripts.
2. Use **Install Paper Trail** above. Confirm **Paper Reading Tracker** in Tampermonkey. The original script name is kept so existing users can update in place.
3. If Chrome downloads the file instead, open `paperTrail.user.js` as text. Paste the entire file into the existing script or a new Tampermonkey editor tab, save and reload your article tabs. Do not install two copies.

## Quick start

1. Open a paper on a publisher's website. After any verification screen clears, look for **Saved**.
2. Click the blue river icon in the lower right. Select a title to open its DOI or, if none was found, its webpage. Expand a repeated visit to see the known open times.
3. Sort by last open, open count or journal. Group by publication year, journal, publisher or author. Use the trash button to remove one paper after confirmation.
4. Select an author to see their details and matching papers in **your history**. Visiting a matching academic profile can fill in more details. [How identities are matched](docs/usage.md#author-profiles)
5. **Language** follows the browser by default. Choose **English** or **简体中文** to override it. Export a CSV table or save the full records as JSON.

Refreshing the same tab on the same day does not count as another open. A new tab or the first reload on a new local day adds a visit, not another paper. Without a DOI, the script matches normalized URLs. Chrome's built-in PDF viewer may not expose article metadata.

Paper Trail runs on top-level HTTP(S) pages and keeps up to 5,000 papers locally. It does not upload your list or crawl profiles in the background. JSON exports may contain author contact information, visit times and source URLs. Keep them private.

[Permissions and storage](docs/usage.md#privacy-and-storage) · [Source](paperTrail.user.js) · [Development and releases](docs/release-notes.md) · [Report an issue](https://github.com/pasiooooo/chrome-paperTrail/issues)
