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
2. The tinted **Current paper** with a pin is the article in this tab. Click its title for the DOI or saved webpage. Expand **Last opened** for visit times. Click the river icon to close or reopen the panel, or drag it to move it.
3. Only the current paper’s timeline starts expanded. The time to acceptance and publication date stay visible when known. Sort by interval, last open, count or journal. Blue `†` marks first authors, green `*` marks corresponding authors, and `†*` marks both.
4. Click a journal, publisher or author to browse related papers. If an [author profile](docs/usage.md#author-profiles) is missing details, open the publisher’s author card. Paper Trail can add the ORCID, email, role and affiliations without counting another visit. Click an institution or place to see related scholars in your history.
5. Drag the upper-left corner of the floating panel to resize it. Reloading restores the default size and icon position. To read without an overlay, turn off **Open automatically** under the gear and use **expand** to open the [library in a separate tab](docs/usage.md#library-tab). Press `Ctrl+K` there to search.
6. **Is Zotero connected?** Keep Zotero Desktop open and check its local API under **Settings → Advanced → Miscellaneous**. Click the Zotero status and choose **Test connection**. **Connected** means the API responded. A red **Z** means the current paper matched; click it to open that item. [Zotero lookup](docs/usage.md#zotero-lookup) checks My Library by default.
7. **Using two computers?** Tampermonkey's Script Sync does not sync reading data. To opt in to [WebDAV sync](docs/usage.md#webdav-sync), open **Library → Settings** on each device and connect to the same private HTTPS folder. Back up both devices first. Deletions sync too.
8. **[Export your history](docs/usage.md#export)** as an Excel workbook with separate sheets for papers, authors, institutions and visits. CSV keeps one row per paper. JSON preserves the original fields alongside parsed units.

Update the existing script and reload open tabs. Tampermonkey may ask to allow a new connection to this computer for the read-only Zotero check. No Zotero cloud access or API key is needed. Revisit a paper to correct stale dates and metadata without deleting its history.

Refreshing the same tab on the same day does not count as another open. A new tab or the first reload on a new local day adds a visit, not another paper. Without a DOI, the script matches normalized URLs. Chrome's built-in PDF viewer may not expose article metadata.

Paper Trail keeps up to 5,000 papers locally. It uploads history only if you enable WebDAV. The sync file and all three exports can include author contacts and private URLs. Keep them private. Online school icons are on by default. Visible schools can trigger a school-name lookup with ROR and a website-domain lookup with Google’s favicon service. ROR can also supply the website and bilingual names. Successful icons are cached for 90 days. Turn off lookups in **Settings**.

[Permissions and storage](docs/usage.md#privacy-and-storage) · [Source](paperTrail.user.js) · [Development and releases](docs/release-notes.md) · [Report an issue](https://github.com/pasiooooo/chrome-paperTrail/issues)
