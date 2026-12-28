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
2. For a new installation, use **Install Paper Trail** above and confirm **Paper Trail**. Upgrading from **Paper Reading Tracker**? Export first and update the existing entry. If the manager offers a second installation, cancel and use the original editor instead.
3. If Chrome downloads the file instead, open `paperTrail.user.js` as text. Paste the entire file into the existing script or a new Tampermonkey editor tab, save and reload your article tabs. Do not install two copies.

## Quick start

1. Open a paper or a supported ScienceDirect book chapter. After any verification screen clears, look for **Saved**. Paper Trail may expand the article's **Show more** section once to read missing dates.
2. Click the blue river icon. Each tab pins its current paper above the sorted list. A title opens the DOI or saved webpage. The number beside the clock is the open count. Expand **Last opened** to see known visits in local ISO format.
3. Only the current paper’s timeline starts expanded. The time to acceptance and publication date stay visible when known. Sort by interval, last open, count or journal. Blue `†` marks first authors, green `*` marks corresponding authors, and `†*` marks both.
4. Click a journal, publisher or author to browse matching papers. [Author pages](docs/usage.md#author-profiles) link to profiles, institutions and locations. Open an institution for its website, location and scholars in your history. Explore a place for local institutions and scholars. Names follow the interface language when a reliable translation is available.
5. Click the **expand** icon next to the gear to open the [library tab](docs/usage.md#library-tab). Browse all papers, repeat visits, scholars, institutions, locations, journals and publishers directly. Press `Ctrl+K` to search. The **gear** opens Settings for appearance, language and online school icons.
6. **Already saved in Zotero?** Keep Zotero Desktop running and enable the local API under **Settings → Advanced**. A red **Z** beside the river icon and the pinned title opens the matching item. [Zotero lookup](docs/usage.md#zotero-lookup) checks only the current paper in My Library by default. Use the gear to include groups, check again or turn it off.

Update the existing script and reload open tabs. Tampermonkey may ask to allow a new connection to this computer for the read-only Zotero check. No Zotero cloud access or API key is needed. Revisit a paper to correct stale dates and metadata without deleting its history.

Refreshing the same tab on the same day does not count as another open. A new tab or the first reload on a new local day adds a visit, not another paper. Without a DOI, the script matches normalized URLs. Chrome's built-in PDF viewer may not expose article metadata.

Paper Trail keeps up to 5,000 papers locally and does not upload your list. Online school icons are on by default. Visible schools can trigger a school-name lookup with ROR and a website-domain lookup with Google’s favicon service. ROR can also supply the website and bilingual names. Successful icons are cached for 90 days. Turn off lookups in **Settings**. Keep JSON exports private: they may include author contacts and source URLs.

[Permissions and storage](docs/usage.md#privacy-and-storage) · [Source](paperTrail.user.js) · [Development and releases](docs/release-notes.md) · [Report an issue](https://github.com/pasiooooo/chrome-paperTrail/issues)
