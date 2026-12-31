# Using Paper Trail

**English** · [简体中文](usage.zh-CN.md) · [Installation](../README.md)

## Language and appearance

When Paper Trail detects an article or author profile, the panel opens at the top of the page without taking keyboard focus. Scroll down the page to tuck the panel away. Return to the top to restore the previous view. Scrolling the list inside the panel does not hide it.

The **Orbit Phase** icon shows an open arc by default. A broken arc with a spark marks a paper first recorded on this visit. Returning to a paper already in your history shows the open arc. An exact Zotero match takes priority: the orbit closes and a check appears in the center. Opening or closing the panel does not change the icon's meaning.

Hover over the orbit for a preview. Move into the panel to keep reading, or leave both the icon and the panel to dismiss the preview. Click the icon during a preview to keep the panel open, then click again to close it. On a touchscreen, tap the icon.

The gear and the Tampermonkey **Settings** command open the same settings page. Changes are saved immediately. **Back** or `Esc` returns to your previous view.

- **Appearance**: Follow browser (default), Light or Dark. Automatic mode reacts to the browser's `prefers-color-scheme` for web content, which can differ from its toolbar theme.
- **Language**: Follow browser (default), English or 简体中文. Chinese browser locales select Simplified Chinese, other locales select English. Menus, prompts, CSV and Excel headings and worksheet names follow this choice.
- **Open automatically** (on by default): if you close the panel manually, returning to the top, switching tabs or a metadata update will not reopen it. Turn this off to stop the panel following the page. You can still click the icon or hover to preview. Tracking and Zotero lookup are independent of this option.
- **Online school icons**: turn off new icon and registry lookups. Cached results remain available offline.
- **[Zotero lookup](#zotero-lookup)**: My Library (default), My Library and groups, or Off.
- **[WebDAV sync](#webdav-sync)**: off by default. Select **Manage in Library** to configure this device or check sync status.

Preferences are saved separately from your history. Article titles, author names and JSON keys stay unchanged. The menu uses [Tampermonkey 5.0+ command IDs](https://www.tampermonkey.net/documentation.php?q=GM_registerMenuCommand).

Drag the orbit icon to move it. Its single click target stays the same size when a Zotero match arrives. Resize the floating panel from the top, left edge or unmarked upper-left corner. Closing and reopening preserves adjustments on this page. **Reloading restores the default position and size** without changing **Open automatically**. With the icon or resize area focused, use arrow keys to adjust, `Shift` for finer steps and `Home` to reset. Double-click a resize area to reset the size.

## Find a paper again

Open an article page and complete any verification. In **Saved papers**, click a title to follow its DOI in a new tab, or its saved webpage if there is no DOI. The close button or `Esc` closes the focused panel.

Only the current paper starts with its publication timeline open. Expand **Publication timeline** on any other paper. Time to acceptance and the publication date stay visible when available. If no general date is available, the summary shows the version of record or, failing that, the online date. Visit history expands independently.

The timeline shows the dates the publisher provides: **Received**, **Revised**, **Accepted**, **Available online** and **Version of record**. Intervals between consecutive stages are in calendar days. For example, 74 days to revision and one more day to acceptance give **Received to accepted: 75 days**. This is editorial processing time, not a rating of the paper. A general **Published** date appears separately when an online or version-of-record date is present.

Some sites hide dates or insert them only after an interaction. Paper Trail first reads hidden text and supported article data. If dates are missing, it can click a recognized **Show more** in article metadata once while the tab is visible. On ScienceDirect, a missing byline can also trigger this step. The publisher may load data in response. Revisit older articles to repair placeholder titles or dates previously copied from Received.

| Action for the same paper | Count |
| --- | --- |
| First detection, even on a reload | Starts at 1 |
| Same tab and local day: refresh or recover a discarded tab | Unchanged |
| First reload in that tab on another local day | +1 |
| Open a new tab, including after closing the old one | +1 |

A DOI is normalized before matching. Two sites without a shared DOI or canonical URL may produce separate entries. A PDF link alone is not a recorded visit. Open the publisher's article page if a PDF viewer does not expose metadata.

## WebDAV sync

Tampermonkey’s [Script Sync](https://www.tampermonkey.net/faq.php?locale=en&q=Q105) does not automatically sync [script storage](https://github.com/Tampermonkey/tampermonkey/issues/825). Paper Trail connects separately and cannot reuse Tampermonkey’s cloud login. You can use the same server, but create a separate private folder.

1. **Back up each device first.** Export JSON for reference. For a restorable backup, use Tampermonkey’s **Utilities** export with **Include script storage** checked. Set device clocks to update automatically. Sync is not a backup.
2. Open **Gear → WebDAV sync → Manage in Library** from a paper, or go to **Settings** in the [library tab](#library-tab). Only the library page accepts credentials. Enter an existing HTTPS folder URL (not a filename, share link or URL with query parameters), username and app password.
3. Select **Enable and sync**, check the destination, then confirm. If Tampermonkey prompts, allow only your WebDAV host. If blocked, add that hostname to the user domain whitelist in the script’s Settings in Tampermonkey, reload and try again. No wildcard permission is needed.
4. Wait for **Last synced** on the first device before connecting the others to the same folder. The first sync merges both histories. Existing remote language, appearance and automatic-opening choices win initially. Later changes use the latest edit time per preference. Zotero scope, the online school icon switch and cache, per-tab visit markers and connection details remain local.

**When it runs:** While a supported page or library tab is visible, edits trigger sync after about 2.5 seconds. Idle pages check the server about every five minutes. Sync does not run when the browser is closed. Offline changes stay local until another attempt. Use **Sync now** in Library settings before switching devices.

**Merge rules:** Records match by DOI or recorded URL. A URL that maps to conflicting DOIs remains separate. Sync merges known visit times without recording new opens. Identical timestamps retain the larger multiplicity, and legacy visits with no recorded time retain the larger unknown remainder. The most recent 5,000 papers are kept. **Deleting selected papers or clearing history propagates to other devices.** Per-paper deletion markers (DOI or URL and time) or a clear time prevent old copies from restoring deleted visits. A later visit can record a paper again.

**Server requirements:** HTTPS, Basic authentication, GET, PUT, strong ETags and conditional writes. The script uses `paper-trail-v1.json` (64 MiB limit) inside the folder. It does not create folders or follow redirects. If writes conflict, it downloads and merges again for up to three attempts. Authentication errors, invalid files, a missing previously synced file or missing strong ETags pause automatic retries. Check permissions, backups and server compatibility before using **Sync now**. To change accounts or folders, use **Disconnect** first. This forgets the local credentials without deleting either history. Sync pending deletions before disconnecting.

## Zotero lookup

1. Run Zotero Desktop on this computer. In **Settings → Advanced → Miscellaneous**, check **Allow other applications on this computer to communicate with Zotero** (local API). If it is already enabled, leave it on. If Tampermonkey asks, allow `127.0.0.1` for this feature and reload the paper tab.
2. Hover over the header **Z** for its status. With no item link, click it for settings. **Gear → Zotero lookup → Test connection** reads only built-in item types and never changes the last paper match. A connected API alone does not mean the paper is saved.
3. A red **Z** in the header and a closed orbit with a check mean a live match. Click the **Z**, or `Shift`-click the orbit icon (`Shift+Enter` when focused) to open the item. Chrome may ask to open `zotero://` links. The script never opens Zotero automatically.
4. After saving a paper, return to the article or use **Gear → Zotero lookup → Check now**. **My Library and groups** checks groups after the personal library. **Off** stops lookups and removes the item link.

Paper Trail checks the current article only through Zotero’s local API. It looks for the full DOI first and can also match the normalized canonical or current page URL. A conflicting DOI rules out a URL match. Titles, citations, notes, attachments and deleted items alone never qualify. The script does not scan your history or search for items from the library tab.

**No red Z?** If connected, **no exact match** only applies to the selected libraries and identifiers on this page. An incomplete lookup is inconclusive. For **access denied**, check the local API setting. If not connected, start Zotero and check Tampermonkey's permission for `127.0.0.1`. Then retry. Status reflects the last check, not continuous monitoring.

## Library tab

Click the expand icon beside the gear to open the library in a new tab. Use the sidebar for all papers, repeat visits, scholars, institutions, locations, journals, publishers and settings. Press `Ctrl+K` to search the current list. Sort directories by paper count, name or recent activity. **Back** restores the query and position. The library itself does not add visits. All publication timelines there start collapsed.

In **Scholars**, switch **All roles** to **First or corresponding** to see everyone who held either role on a saved paper. **First** and **Corresponding** include shared credit. **First & corresponding** requires the same person to hold both roles on the same paper. Profiles without linked papers appear only under **All roles**.

The scholar total, paper counts and groups reflect matching bylines only. Opening a scholar starts with the same role filter. **Back** restores the directory filter, search and grouping. Choose **All roles** to restore the full list.

In **Scholars**, group by institution, country, state/region or city. **Institutions** offers the three geographic choices. Each directory remembers its grouping in the current tab. Profile affiliations also appear in **By institution** and the institution directory. The right column counts each paper once per entry based on published bylines. A profile alone counts as zero papers. Geographic groups still use published addresses, with **Unspecified** for missing information. Select a name for details or a group heading to explore that institution or place.

**Locations** follows the address hierarchy: country → state, province or region → city. Use the arrows to expand or collapse branches and the names to open matching institutions, scholars and papers. Search shows the path to a matching city, even in a collapsed branch. Clearing search restores your previous branches. Sorting applies among siblings, and each parent counts distinct papers, not the sum of its children. Verified city data can supply a missing region; unavailable levels are skipped. Same-name cities in different states stay separate.

The tab uses a [static text document on GitHub](https://github.com/robots.txt#paper-trail-library) as a host. Opening it requires GitHub access and permission to run Tampermonkey there. The URL contains no paper, author or search information. The interface and searches run locally. The floating panel does not depend on this page.

Paper Trail requests an early start and shows the visible papers before filling the rest of the first page in batches. If Chrome still flashes plain text, the extension may be injecting the script late. If available, try **UserScripts API Dynamic** under Tampermonkey's [Content Script API](https://www.tampermonkey.net/documentation.php?q=content_script_api) and reopen the tab. This setting affects other userscripts too. If the text never disappears, check site permissions and whether the script is enabled.

## Organize history

Tabs in the same browser profile share history. Adds, corrections, deletions and clearing still notify other tabs immediately. On return, the script checks a revision marker to avoid reloading unchanged history and skips redundant parsing. Late content, changes and page restoration trigger rechecks. A full date can replace a stale date but a year alone cannot replace a full date. Rechecks do not add visits or change the last-opened time.

The tinted **Current paper** stays above sorted groups when it matches the current filters. Click any value in the borderless toolbar to choose the sorting field, direction, grouping or author role. Hover for labels. Native keyboard controls still work; narrow panels wrap to two rows.

- **Sort by** last open, open count, **Time to acceptance** or journal. The initial view is newest first, without groups. Time to acceptance starts with the shortest interval. Receipt and acceptance on the same day count as **0 days**. Missing, partial, invalid or reversed endpoints have no duration and sort last in either direction.
- **Group by** publication year, journal, publisher or author. Missing values go last. Each coauthor gets a group, but the paper is stored only once.
- The number beside the clock is the open count. Hover for the full caption. Expand **Last opened** for the visit timeline, newest first. All known times use local `YYYY-MM-DDTHH:mm:ss`. Hover over one for the UTC timestamp. Older records may have only dates or the first and last visits. The count is preserved without inventing missing times.
- **Select papers:** check the box to the right of one or more titles. Click the dashed square at the bottom (**Select all**) to include every result matching the current search and filters, even papers not yet displayed. The same paper in multiple groups is checked everywhere and counted once. Uncheck **Select all** or press `Esc` to deselect. Sorting and grouping preserve selections. Changing the search, author role or paper list clears them.
- **Delete selected:** export first if you need a copy. Click the trash button and confirm the title or count. Cancel keeps the selection. When WebDAV is disconnected, Paper Trail offers a short **Undo** for selected papers; the undo is refused if the history changed meanwhile. WebDAV deletions and **Clear history** cannot be undone locally. Opening a paper again later may record it again.

## Journals and publishers

Click a journal or publisher on a paper or group heading to see **all papers in your history** with that name, ignoring case and extra spaces. A journal and publisher with the same name stay separate. **Website** opens a separate tab only when a source supplied a link. No URL is guessed. You can move between authors, journals and publishers. **Back** retraces each step; **All papers** returns to your previous list, filters and reading position.

## Author profiles

Click an author to see their papers **in your history**, not a bibliography fetched from elsewhere. A name without reliable evidence shows only that byline.

The panel uses a blue `†` for first authors, a green `*` for corresponding authors and `†*` for both. Hover over a marked name for its full role. First credit includes the first listed author, explicitly identified co-first authors and contributors who share a clear equal-contribution note with the first author. Multiple authors can have corresponding credit. A bare symbol or email alone is not enough. Roles belong to the paper, not the person's profile.

Filters and CSV include shared roles. **First & corresponding** requires both roles on the same author for that paper. In an author view, the filter narrows that person's papers and keeps coauthors visible.

## Publisher bylines, authors and affiliations

The [publisher test matrix](publisher-matrix.md) lists the sample DOIs, public fields and blocked sites. A bilingual page uses one author list. Paper Trail follows numbered addresses within that language block, preserving separate department labels even when the institution view groups them under one school. A shared address, a plain email or an unexplained star does not establish correspondence.

**Missing details or repeated authors?** Update the existing script and reload the paper. Paper Trail compares the article's citation metadata, structured data and byline. It collapses repeated lists and checks author cards, footnotes and ORCIDs for the current paper. A matching name alone never links two papers. Reloading in the same tab on the same local day preserves the visit count.

On supported articles and ScienceDirect chapters, Paper Trail may expand a recognized in-page email control. If details are still missing, open the publisher's author card yourself. An unambiguous card can add an ORCID, email address, corresponding role or affiliation without another visit. Paper Trail does not follow `mailto:` links, send messages, submit forms or dismiss a card you opened. Masked addresses and anonymous cards shared by several authors stay unassigned.

On **Science** and **Science Advances** pages with **Authors Info & Affiliations**, Paper Trail can read details even when the section is collapsed. Click a name in Paper Trail to see available ORCIDs, email addresses, affiliations, places and the publisher’s author link. **Contribution to this paper** refers only to the selected article. Corresponding authors can share the same printed symbol; the linked notes identify their individual contacts.

The same matching rules cover common Wiley/Atypon, Taylor & Francis, Springer Nature, PMC and ScienceDirect layouts. Publishers can change their markup or require verification, so some details may remain unavailable.

Open a personal profile on **ResearchGate, Google Scholar or ORCID**. When Paper Trail identifies the name and platform ID, it saves the profile and shows the author’s details. Even without a saved paper, you can search **Library → Scholars** by name, platform or listed affiliation. The paper count starts at zero. Later papers appear here when their bylines match unambiguously. Click a platform icon beside the name to revisit a profile. Profile visits never count as papers or paper opens.

Click a school under **Listed on profile** to see the institution and related scholars. Google Scholar organization links and ResearchGate header details are shown separately from published affiliations. If there is no listed affiliation, **Homepage domain** identifies a unique match to a built-in school, such as `personal.ems.psu.edu` for Pennsylvania State University. This is a clue, not proof of employment. It never changes a paper’s byline. Existing profile text is recognized on read. Reopen a profile after updating if the old record lacks that information.

The most recent 5,000 independent profiles stay in local Tampermonkey script storage. They are not exported or synced over WebDAV as separate records. Click the trash icon beside the scholar’s name and confirm to remove the local profile without deleting papers or their author details. Deleting or clearing papers leaves independent profiles intact. For a complete backup, include script storage in your Tampermonkey export.

As before, a unique match on these sites, Scopus or supported university pages can enrich a paper’s author details with profile links, positions and research interests. Those fields travel with the paper during export and sync. ScienceDirect and Scopus links with the same numeric author ID share a single icon. Paper Trail does not crawl other scholars or import a profile’s publication list.

Matching requires a checksum-valid ORCID, an exact supported personal profile identifier or an individual email plus the same full name. Names, initials, transliterations, university names and shared directories alone never link people. Conflicting identifiers or multiple possible matches stop automatic enrichment. Not all sites expose these fields, and markup can change.

The directory and author view use the most complete linked byline rather than whichever paper was opened last. They combine an incomplete institutional address with a fuller one only when one site matches all known location fields. Conflicting campuses remain separate. Expand **As published** to check the source papers. Profile-page affiliations are shown separately. The summary never writes another paper’s role, credit or institution into a byline.

## Institutions and locations

The author page groups repeated institutions and numbers multiple affiliations. A building outline marks a city or town, and a folded map marks a state, province or equivalent region. Each is a separate link. Postal codes, campuses and unverified address text stay readable without becoming location links.

- **Institution** shows its website when available, locations from the recorded affiliations, scholars and papers. Websites come from supplied links, a known local site or a unique registry match, never a guessed domain.
- **Location** links a city or region to its country, local institutions, scholars and papers. Select a name to visit that page. **Back** retraces the same path.
- Counts beside institutions and scholars are matching papers in your history. Only authors linked to that institution or place are included. A name alone does not merge people. The role filter applies to the matching author. **Show more** adds another 12 entries to a long list.

City, region, country and university names follow **Language**. For example, **NYC** becomes **New York City** or **纽约市**. In a US address, **PA, USA** becomes **Pennsylvania, United States** or **宾夕法尼亚州，美国**. Country names use ISO 3166-1 and the browser's localized names. All 249 supported country and territory codes, including Canada, have [bundled SVG flags](places.md#flags-旗帜) independent of emoji fonts or network requests. The script uses local aliases and can reuse English and Chinese school names from a matching ROR icon lookup. There is no translation request. Without a reliable match it keeps the original name. Switching languages leaves saved addresses, links and the selected records unchanged.

The userscript checks place names locally against [bundled geographic data](places.md). It does not send addresses to a geocoder. Country and regional context constrain the match. In the US, China, Canada and Australia, an unambiguous postal prefix can narrow the region, but a postal label alone cannot establish a city. A missing, ambiguous or conflicting name can leave the city column blank. The original address is retained. Existing records are checked when read, without adding visits.

For example, [Penn State describes University Park as a campus postal name](https://brand.psu.edu/additional-resources/editorial-standards). In `University Park, PA 16802, USA` it stays plain text, not a city or an assumed State College address. `University Park, TX, USA` is a different, incorporated place. Likewise, `Crawley WA 6009, Australia` retains Crawley as a suburb label and links Western Australia, while `Perth WA 6000, Australia` links both the city and state. Institution aliases still distinguish campuses such as China University of Mining and Technology (Beijing) and all ten University of California campuses.

## Export

Click the arrow above a tray (**Export**) at the bottom left of the floating panel or Library tab, then choose **Excel**, **CSV**, **JSON** or **Zotero**. Press `Esc` or click outside to dismiss the options. Opening the menu does not start an export.

The menu shows the scope and count. Each option defaults to **Selected papers**, then **Current results**, then **All papers** when the preceding scope is unavailable. Choose **All papers** explicitly for a complete library export. File exports run locally without contacting publishers or Zotero. Selecting **Zotero** reads the personal Zotero library to skip exact DOI/URL matches and writes only after you confirm and authorize Zotero.

- **Excel** creates four filterable sheets with frozen headers. **Papers** has one row per paper. **Authors** has one row per byline position, including first, co-first and corresponding credit, ORCID, email, profile links, roles, research topics, contributions and original affiliations. **Institutions** lists each author's parsed units, departments, city, region, country, postal code and known website. **Visits** lists known timestamps in ISO and local time. An older visit count may exceed the number of known times.
- Use **Paper ID** within this workbook and **Author order** within that paper to join the sheets. The same name may belong to different people. For example, filter both **Authors** and **Institutions** to paper 3, author 2 to find that person's units.
- **CSV** keeps the original 18 columns and appends details. `[2]` identifies the second author and `[2.1]` their first institution. CSV has one row per paper and cannot contain worksheets. The elapsed days field stays blank for unknown durations.
- **JSON** preserves the record array and raw affiliations, adding parsed `authorDetails[].units` even for older address strings. Use JSON for data beyond Excel's row or cell limits. Missing details are not fetched during export.
- **Zotero** creates `journalArticle` metadata in **My Library** in batches of at most 50. It maps title, authors, DOI, URL, journal, publisher and available publication date. Existing exact DOI or normalized URL matches are skipped; records without a DOI or safe URL are ignored. It does not upload PDFs, attachments, notes, collections or group-library items. Zotero 10+ is required for local write authorization. If a batch stops, check Zotero before retrying.

**Keep exports private.** File exports can include emails and URLs with private parameters. Zotero receives only the metadata described above. No WebDAV credentials or Zotero item keys are written to Paper Trail history or file exports.

## Privacy and storage

- Tampermonkey first matches academic sites, university domains and paper or profile paths, then the script checks the route, citations and structured data. A site outside these URL rules is not scanned, so unusual URLs can be missed. Only top-level pages run the script. There is no telemetry or background profile crawler.
- **WebDAV** sends credentials and sync data only after opt-in to the configured server via HTTPS using `GM_xmlhttpRequest`, without browser cookies. The file is plain JSON and can include author emails, profile sources and URLs with private parameters. Use a trusted private folder. The app password is recoverable from local script storage, not included in the sync file or Paper Trail exports. A full Tampermonkey backup including script storage can contain credentials. Keep it private or disconnect first.
- **Zotero lookup** remains anonymous and read-only at `http://127.0.0.1:23119/api/`. Search terms are the current paper’s DOI or the URL host and path, not URL query parameters, fragments, titles, authors or your reading list. Group mode also requests the local group list. Candidate data is compared in the tab. No cloud API or account credential is used for lookup.
- **Export → Zotero** is opt-in per click. It first reads the local personal library, then asks Zotero 10+ for local write authorization. The returned write key is kept only in page memory and is not written to Paper Trail storage, WebDAV or exports. It sends only the new journal-article metadata, never cookies, PDFs, attachments, notes or group-library data. Zotero may sync created items to zotero.org according to the user’s own Zotero settings.
- **Online school icons** is on by default. As a school becomes visible on an author, institution or location page, Paper Trail may send the school name to [ROR](https://ror.org/) (`api.ror.org`), without waiting for a click. It checks for a unique match and a matching country when known. Only the website domain goes to Google's favicon service (`t2.gstatic.com`). A school detail can also request a missing website for an older icon. These anonymous `GM_xmlhttpRequest` calls do not include author names, addresses, emails, article URLs or history. Each panel handles at most three school lookups at once. Website icons are not necessarily official seals. The Penn State fallback comes from its [site icon](https://www.psu.edu/favicon.ico).
- Local site icons for Hong Kong Polytechnic University and [Tongji University](https://www.tongji.edu.cn/images/favicon.png) also remain available with online lookups disabled.
- Up to 200 lookup results, including available names and websites, are cached separately from papers: 90 days for a successful icon, one day for a miss and 15 minutes for a temporary failure. Switching off online icons stops new requests without deleting cached results.
- `GM_getValue` / `GM_setValue` store history, profile details, icon cache and preferences. `GM_addValueChangeListener` synchronizes tabs. `GM_getTab` / `GM_saveTab` keep per-tab visit days. `GM_registerMenuCommand` provides menu actions. With only site-local storage, the fallback omits profiles and cannot share records across sites.
- The panel uses a closed shadow DOM, not a security boundary. Open it on trusted pages. Restrict site access or disable the script in Tampermonkey and reload affected tabs to stop collection there.
- The oldest entries by last counted visit drop off beyond 5,000. [Export](#export) first to keep a copy.


## Update or clear

Export your records and back up the original script first. Update the existing entry to **Paper Trail** and reload all open article tabs. If prompted to install a second script, cancel and paste the full updated script into the original entry’s editor instead. Do not delete the old installation first: separate installations do not automatically share storage.
Return to the full paper list and clear any search, author role filter and selections to show the clock with an × (**Clear history**). After confirmation it clears all paper records and the local icon cache, not your preferences. **Select all → Delete selected** removes only the current results and leaves cached icons intact. Both actions propagate to other devices when WebDAV is enabled. Selected-paper undo is only local and only available briefly while WebDAV is disconnected; clearing history cannot be undone and there is no built-in JSON import.
Return to the full paper list and clear any search, author role filter and selections to show the clock with an × (**Clear history**). After confirmation it clears all paper records and the local icon cache, not your preferences. **Select all → Delete selected** removes only the current results and leaves cached icons intact. Both actions propagate to other devices when WebDAV is enabled. There is no undo or built-in JSON import.
