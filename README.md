# Paper Trail

<img align="right" src="assets/icon.svg" width="76" alt="">

**English** · [简体中文](docs/README.zh-CN.md)

**Find papers you opened on different sites in one local history, grouped by DOI.**

`Tampermonkey 5.0+` · `Google Chrome` · [Latest release](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[Install Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [Quick start](#quick-start) · [Guide](docs/usage.md) · [Changelog](CHANGELOG.md)

![English history panel with sorting, grouping, linked paper titles, journals and open times](docs/demo/panel-en.png)

*Earlier panel with fictional papers. The current panel also pins the paper in this tab and shows author roles and clickable journals and publishers.*

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) in Chrome and allow it to run userscripts.
2. Use **Install Paper Trail** above. Confirm **Paper Reading Tracker** in Tampermonkey. The original script name is kept so existing users can update in place.
3. If Chrome downloads the file instead, open `paperTrail.user.js` as text. Paste the entire file into the existing script or a new Tampermonkey editor tab, save and reload your article tabs. Do not install two copies.

## Quick start

1. Open a paper or a supported ScienceDirect book chapter. After any verification screen clears, look for **Saved**. Paper Trail may expand the article's **Show more** section once to read missing dates.
2. Open the blue river icon. Each tab pins its current paper above the sorted list. Click a title for the DOI or saved webpage. Expand a repeated visit to see known open times.
3. Sort by last open, count or journal. Group by publication year, journal, publisher or author. Filter by first author, corresponding author or both roles on the same byline.
4. Click a **journal or publisher** to see its papers in your history. From an [author page](docs/usage.md#author-profiles), click an **institution or location** to explore related records. Go back to resume where you left off.
5. New records, metadata updates and confirmed deletions appear in other open tabs automatically. **Language** follows the browser unless you select **English** or **简体中文**. Export a CSV table or the full history as JSON.

Update **Paper Reading Tracker** in place and reload existing tabs once. After that, switching tabs rechecks both the history and the current page. [How updates work](docs/usage.md#organize-history)

Refreshing the same tab on the same day does not count as another open. A new tab or the first reload on a new local day adds a visit, not another paper. Without a DOI, the script matches normalized URLs. Chrome's built-in PDF viewer may not expose article metadata.

Paper Trail runs on top-level HTTP(S) pages and keeps up to 5,000 papers locally. It does not upload your list or crawl profiles in the background. JSON exports may contain author contact information, visit times and source URLs. Keep them private.

[Permissions and storage](docs/usage.md#privacy-and-storage) · [Source](paperTrail.user.js) · [Development and releases](docs/release-notes.md) · [Report an issue](https://github.com/pasiooooo/chrome-paperTrail/issues)
