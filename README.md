# Paper Trail

<img align="right" src="assets/icon.svg" width="76" alt="">

**English** · [简体中文](docs/README.zh-CN.md)

**Find papers you opened on different sites in one local history, grouped by DOI.**

`Tampermonkey 5.0+` · `Google Chrome` · [Latest release](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[Install Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [Quick start](#quick-start) · [Guide](docs/usage.md) · [Changelog](CHANGELOG.md)

![Paper Trail in light mode, with filters, a pinned paper, its publication timeline and a red Zotero link](docs/demo/panel-en.png)

*Light mode with fictional papers and a simulated Zotero match.*

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) in Chrome and allow it to run userscripts.
2. For a new installation, use **Install Paper Trail** above and confirm **Paper Trail**. For upgrades, export first and update the existing entry, even if it has an older name. If the manager offers a second installation, cancel and use the original editor instead.
3. If Chrome downloads the file instead, open `paperTrail.user.js` as text. Paste the entire file into the existing script or a new Tampermonkey editor tab, save and reload your article tabs. Do not install two copies.

## Quick start

1. Open a paper or a supported ScienceDirect book chapter. After any verification screen clears, Paper Trail records the visit and opens the panel by default. It may expand the article's **Show more** section once to read missing dates.
2. Click the Orbit Phase icon to toggle the panel or drag it to move it. An open orbit is the default; a spark marks a newly recorded paper. The tinted **Current paper** is the article in this tab; click its title for the DOI or saved webpage. Expand **Last opened** for visit times.
3. Only the current paper’s timeline starts expanded. The time to acceptance and publication date stay visible when known. Sort by interval, last open, count or journal. Blue `†` marks first authors, green `*` marks corresponding authors, and `†*` marks both.
4. Click a journal, publisher or author to browse related papers. Open a publisher’s author card to fill gaps in an [author profile](docs/usage.md#author-profiles). Visiting a ResearchGate, Google Scholar or ORCID profile saves it locally under **Library → Scholars**, even before you have saved any of that scholar’s papers. The panel follows scrolling on profiles just as it does on papers.
5. Resize from the top or left edge, or the unmarked upper-left corner. Reloading restores the default size and icon position. To read without an overlay, turn off **Open automatically** and use **expand** for the [library tab](docs/usage.md#library-tab). Press `Ctrl+K` there to search.
6. **Zotero:** keep Zotero Desktop running with the local API enabled. A closed orbit with a check marks a match. Click the red **Z** in the header or `Shift`-click the orbit to open the item. The gear shows the full connection status. Choose **Export → Zotero** to create missing journal articles in My Library after confirmation.
7. **Using two computers?** Tampermonkey's Script Sync does not sync reading data. To opt in to [WebDAV sync](docs/usage.md#webdav-sync), open **Library → Settings** on each device and connect to the same private HTTPS folder. Back up both devices first. Deletions sync too.
8. **[Export your history](docs/usage.md#export)**: click the arrow above a tray at the bottom left and choose **Excel**, **CSV** or **JSON**. Excel has separate sheets for papers, authors, institutions and visits. CSV keeps one row per paper. JSON preserves the original fields alongside parsed units.
9. **Delete papers:** check one or more titles or click the dashed square to select all current results. Click the trash icon at the bottom right and confirm the title or count. Export first if you need a copy.

Update the existing script and reload open tabs. Tampermonkey may ask to allow a new connection to this computer for the read-only Zotero check. The script requests local write authorization only after you choose **Export → Zotero** and confirm. It does not use Zotero cloud or an API key. Revisit a paper to correct stale dates and metadata without deleting its history.

Refreshing the same tab on the same day does not count as another open. A new tab or the first reload on a new local day adds a visit, not another paper. Without a DOI, the script matches normalized URLs. Chrome's built-in PDF viewer may not expose article metadata.

Paper Trail keeps up to 5,000 papers locally. It uploads history only if you enable WebDAV. The sync file and all three exports can include author contacts and private URLs. Keep them private. Online school icons are on by default. Visible schools can trigger a school-name lookup with ROR and a website-domain lookup with Google’s favicon service. ROR can also supply the website and bilingual names. Successful icons are cached for 90 days. Turn off lookups in **Settings**.

[Permissions and storage](docs/usage.md#privacy-and-storage) · [Source](paperTrail.user.js) · [Development and releases](docs/release-notes.md) · [Report an issue](https://github.com/pasiooooo/chrome-paperTrail/issues)
