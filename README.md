# Paper Trail

<img align="right" src="assets/icon.svg" width="76" alt="">

**English** · [简体中文](docs/README.zh-CN.md)

**Find papers you opened on different sites in one local history, grouped by DOI.**

`Tampermonkey 5.0+` · `Google Chrome` · [Latest release](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[Install Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [Quick start](#quick-start) · [Guide](docs/usage.md) · [Changelog](CHANGELOG.md)

![English history panel with sorting, grouping, linked paper titles, journals and open times](docs/demo/panel-en.png)

*Earlier panel with fictional papers. The current panel has a settings gear and compact author symbols.*

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) in Chrome and allow it to run userscripts.
2. Use **Install Paper Trail** above. Confirm **Paper Reading Tracker** in Tampermonkey. The original script name is kept so existing users can update in place.
3. If Chrome downloads the file instead, open `paperTrail.user.js` as text. Paste the entire file into the existing script or a new Tampermonkey editor tab, save and reload your article tabs. Do not install two copies.

## Quick start

1. Open a paper or a supported ScienceDirect book chapter. After any verification screen clears, look for **Saved**. Paper Trail may expand the article's **Show more** section once to read missing dates.
2. Click the blue river icon. Each tab pins its current paper above the sorted list. A title opens the DOI or saved webpage. The number beside the clock is the open count. Expand **Last opened** to see known visits in local ISO format.
3. Read the publication timeline, then sort by **Time to acceptance**, last open, open count or journal. Group by year, journal, publisher or author. Blue `†` marks first authors, green `*` marks corresponding authors, and `†*` marks both. The filters include shared roles.
4. Click a journal, publisher or author to browse matching papers. [Author pages](docs/usage.md#author-profiles) link to profiles, institutions and locations. Open an institution for its website, location and scholars in your history. Explore a place for local institutions and scholars. Names follow the interface language when a reliable translation is available.
5. Click the gear or choose **Settings** in the Tampermonkey menu for **Paper Reading Tracker**. Set appearance, language or online school icons there. Appearance and language follow the browser by default. Export CSV or JSON from the paper list.

Update **Paper Reading Tracker** in place and reload open tabs once. Revisit a paper to correct stale dates and metadata without deleting the record. Your history and preferences are retained. [Permissions and cache](docs/usage.md#privacy-and-storage)

Refreshing the same tab on the same day does not count as another open. A new tab or the first reload on a new local day adds a visit, not another paper. Without a DOI, the script matches normalized URLs. Chrome's built-in PDF viewer may not expose article metadata.

Paper Trail keeps up to 5,000 papers locally and does not upload your list. Online school icons are on by default. Visible schools can trigger a school-name lookup with ROR and a website-domain lookup with Google’s favicon service. ROR can also supply the website and bilingual names. Successful icons are cached for 90 days. Turn off lookups in **Settings**. Keep JSON exports private: they may include author contacts and source URLs.

[Permissions and storage](docs/usage.md#privacy-and-storage) · [Source](paperTrail.user.js) · [Development and releases](docs/release-notes.md) · [Report an issue](https://github.com/pasiooooo/chrome-paperTrail/issues)
