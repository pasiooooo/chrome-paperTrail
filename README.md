# Paper Trail

<img align="right" src="assets/icon.svg" width="76" alt="">

**English** · [简体中文](docs/README.zh-CN.md)

**Find papers you opened on different sites in one local history, grouped by DOI.**

`Tampermonkey 5.0+` · `Google Chrome` · [Latest release](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[Install Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [Quick start](#quick-start) · [Guide](docs/usage.md) · [Changelog](CHANGELOG.md)

![English history panel with sorting, grouping, linked paper titles, journals and open times](docs/demo/panel-en.png)

*Earlier panel with fictional papers. Language and appearance are now in the Tampermonkey menu, not the panel.*

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) in Chrome and allow it to run userscripts.
2. Use **Install Paper Trail** above. Confirm **Paper Reading Tracker** in Tampermonkey. The original script name is kept so existing users can update in place.
3. If Chrome downloads the file instead, open `paperTrail.user.js` as text. Paste the entire file into the existing script or a new Tampermonkey editor tab, save and reload your article tabs. Do not install two copies.

## Quick start

1. Open a paper or a supported ScienceDirect book chapter. After any verification screen clears, look for **Saved**. Paper Trail may expand the article's **Show more** section once to read missing dates.
2. Click the blue river icon. Each tab pins its current paper above the sorted list. A title opens the DOI or saved webpage. The number beside the clock is the open count. Expand **Last opened** to see known visits in local ISO format.
3. Read the publication timeline and the days from receipt to acceptance. Sort by **Time to acceptance**, last open, open count or journal. Group by year, journal, publisher or author. Filter by first author, corresponding author or both roles on the same byline.
4. Click a journal, publisher or author to browse matching papers. [Author pages](docs/usage.md#author-profiles) link to profiles, institutions and locations. Recognized city and region abbreviations expand to full names. Locations and universities follow the interface language when a reliable name is available. Hover over a profile icon for its identifier. On a matched Scopus profile, the panel opens that author's view.
5. Open Tampermonkey’s **Paper Reading Tracker** menu for **Appearance** and **Language**. Both default to **Follow browser**. Select Light or Dark, English or 简体中文, or toggle **Online school icons**. The panel still offers CSV and JSON export.

Update **Paper Reading Tracker** in place and reload existing tabs once. This keeps your history and settings. [Permissions and cache](docs/usage.md#privacy-and-storage)

Refreshing the same tab on the same day does not count as another open. A new tab or the first reload on a new local day adds a visit, not another paper. Without a DOI, the script matches normalized URLs. Chrome's built-in PDF viewer may not expose article metadata.

Paper Trail keeps up to 5,000 papers locally and does not upload your list. Online icons are on by default. When needed, a detail view looks up the school name in ROR and sends its website domain to Google’s favicon service. Successful icons are cached for 90 days. The same ROR response can supply bilingual names without a translation request. You can turn off lookups in the script menu. Keep JSON exports private: they may include author contacts and source URLs.

[Permissions and storage](docs/usage.md#privacy-and-storage) · [Source](paperTrail.user.js) · [Development and releases](docs/release-notes.md) · [Report an issue](https://github.com/pasiooooo/chrome-paperTrail/issues)
