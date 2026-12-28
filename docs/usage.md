# Using Paper Trail

**English** · [简体中文](usage.zh-CN.md) · [Installation](../README.md)

## Language and appearance

Click the blue river icon or select **View saved papers** under **Paper Reading Tracker** in Tampermonkey. Click the gear in the panel header or choose **Settings** in the script menu. These are the only two menu commands. Changes are saved immediately. **Back** or `Esc` returns to your previous view.

- **Appearance**: Follow browser (default), Light or Dark. Automatic mode reacts to the browser's `prefers-color-scheme` for web content, which can differ from its toolbar theme.
- **Language**: Follow browser (default), English or 简体中文. Chinese browser locales select Simplified Chinese, other locales select English. This also translates the menu, including the open command, notifications, confirmation prompts and CSV headings.
- **Online school icons**: turn off new icon and registry lookups. Cached results remain available offline.

Preferences are saved separately from your history. Article titles, author names and JSON keys stay unchanged. The menu uses [Tampermonkey 5.0+ command IDs](https://www.tampermonkey.net/documentation.php?q=GM_registerMenuCommand).

## Find a paper again

Open an article page and complete any verification. In **Saved papers**, click a title to follow its DOI in a new tab, or its saved webpage if there is no DOI. The close button or `Esc` closes the focused panel.

The timeline shows the dates the publisher provides: **Received**, **Revised**, **Accepted**, **Available online** and **Version of record**. Intervals between consecutive stages are in calendar days. For example, 74 days to revision and one more day to acceptance give **Received to accepted: 75 days**. This is editorial processing time, not a rating of the paper. A general **Published** date appears separately when an online or version-of-record date is present.

Some sites hide dates or insert them only after an interaction. Paper Trail first reads hidden text and supported article data. If dates are missing, it can click a recognized **Show more** in article metadata once while the tab is visible. On ScienceDirect, a missing byline can also trigger this step. The publisher may load data in response. Revisit older articles to repair placeholder titles or dates previously copied from Received.

| Action for the same paper | Count |
| --- | --- |
| First detection, even on a reload | Starts at 1 |
| Same tab and local day: refresh or recover a discarded tab | Unchanged |
| First reload in that tab on another local day | +1 |
| Open a new tab, including after closing the old one | +1 |

A DOI is normalized before matching. Two sites without a shared DOI or canonical URL may produce separate entries. A PDF link alone is not a recorded visit. Open the publisher's article page if a PDF viewer does not expose metadata.

## Organize history

Tabs in the same browser profile share history. Adding, updating, deleting or clearing records notifies other tabs. Returning to a tab, restoring a page or opening the panel rechecks the current paper, with a second pass for late data. This can correct a wrong date even if the old value was already a full date. It also checks the title, journal, publisher, links and byline. No need to delete the record. A year alone cannot replace a full date and a collapsed author list does not remove known authors. The panel keeps its view, position, expanded visits and controls. Rechecking does not add visits or change the last-opened time.

The **Current paper** appears once above the sorted groups in its own tab, provided it matches the selected view and role. The remaining papers keep their sort and group order.

- **Sort by** last open, open count, **Time to acceptance** or journal. The initial view is newest first, without groups. Time to acceptance starts with the shortest interval. Receipt and acceptance on the same day count as **0 days**. Missing, partial, invalid or reversed endpoints have no duration and sort last in either direction.
- **Group by** publication year, journal, publisher or author. Missing values go last. Each coauthor gets a group, but the paper is stored only once.
- The number beside the clock is the open count. Hover for the full caption. Expand **Last opened** for the visit timeline, newest first. All known times use local `YYYY-MM-DDTHH:mm:ss`. Hover over one for the UTC timestamp. Older records may have only dates or the first and last visits. The count is preserved without inventing missing times.
- Export first if you need a copy. The trash button asks for confirmation with the paper title. Deleting removes that paper from all groups. It is not a permanent block: a future page load may record the paper again. There is no undo or import.

## Journals and publishers

Click a journal or publisher on a paper or group heading to see **all papers in your history** with that name, ignoring case and extra spaces. A journal and publisher with the same name stay separate. **Website** opens a separate tab only when a source supplied a link. No URL is guessed. You can move between authors, journals and publishers. **Back** retraces each step; **All papers** returns to your previous list, filters and reading position.

## Author profiles

Click an author to see their papers **in your history**, not a bibliography fetched from elsewhere. A name without reliable evidence shows only that byline.

The panel uses a blue `†` for first authors, a green `*` for corresponding authors and `†*` for both. Hover over a marked name for its full role. First credit includes the first listed author, explicitly identified co-first authors and contributors who share a clear equal-contribution note with the first author. Multiple authors can have corresponding credit. A bare symbol or email alone is not enough. Roles belong to the paper, not the person's profile.

Filters and CSV include shared roles. **First & corresponding** requires both roles on the same author for that paper. In an author view, the filter narrows that person's papers and keeps coauthors visible.

On supported article and ScienceDirect chapter pages, Paper Trail reads explicit byline links and contacts. If an email is missing, it tries to reveal it automatically using a recognized in-page email control for that author. It skips links to email apps, send buttons, forms and ambiguous recipients. The publisher may load data when a control opens. Addresses that require sign-in, verification or an unsupported interaction can remain missing.

Open an academic profile yourself to add details to a unique match. Scopus, ORCID, Google Scholar, ResearchGate and supported university pages can supply aliases, positions and research interests. The panel shows the matched author when opened on that page. A notification distinguishes a match from a profile update. Hover over an icon beside the name to see the identifier, or click to follow the saved link. ScienceDirect and Scopus links with the same numeric author ID share a single icon. Profile visits do not count as paper opens.

Matching requires a checksum-valid ORCID, an exact supported personal profile identifier or an individual email plus the same full name. Names, initials, transliterations, university names and shared directories alone never link people. Conflicting identifiers or multiple possible matches stop automatic enrichment. Not all sites expose these fields, and markup can change.

## Institutions and locations

The author page groups repeated institutions and numbers multiple affiliations. Click a top-level institution, city or region, or country. Departments, other locality details and postal codes stay plain text.

- **Institution** shows its website when available, locations from the recorded affiliations, scholars and papers. Websites come from supplied links, a known local site or a unique registry match, never a guessed domain.
- **Location** links a city or region to its country, local institutions, scholars and papers. Select a name to visit that page. **Back** retraces the same path.
- Counts beside institutions and scholars are matching papers in your history. Only authors linked to that institution or place are included. A name alone does not merge people. The role filter applies to the matching author. **Show more** adds another 12 entries to a long list.

City, region, country and university names follow **Language**. For example, **NYC** becomes **New York City** or **纽约市**. In a US address, **PA, USA** becomes **Pennsylvania, United States** or **宾夕法尼亚州，美国**. Country names use ISO 3166-1 and the browser's localized names. Flags appear where supported. The script uses local aliases and can reuse English and Chinese school names from a matching ROR icon lookup. There is no translation request. Without a reliable match it keeps the original name. Switching languages leaves saved addresses, links and the selected records unchanged.

## Privacy and storage

- `@match *://*/*` covers top-level HTTP(S) pages, not frames. Detection runs locally. The script has no telemetry or background profile crawler. Clicking external links contacts the destination.
- **Online school icons** is on by default. As a school becomes visible on an author, institution or location page, Paper Trail may send the school name to [ROR](https://ror.org/) (`api.ror.org`), without waiting for a click. It checks for a unique match and a matching country when known. Only the website domain goes to Google's favicon service (`t2.gstatic.com`). A school detail can also request a missing website for an older icon. These anonymous `GM_xmlhttpRequest` calls do not include author names, addresses, emails, article URLs or history. Each panel handles at most three school lookups at once. Website icons are not necessarily official seals. The Penn State fallback comes from its [site icon](https://www.psu.edu/favicon.ico).
- Up to 200 lookup results, including available names and websites, are cached separately from papers: 90 days for a successful icon, one day for a miss and 15 minutes for a temporary failure. Switching off online icons stops new requests without deleting cached results.
- `GM_getValue` / `GM_setValue` store history, profile details, icon cache and preferences. `GM_addValueChangeListener` synchronizes tabs. `GM_getTab` / `GM_saveTab` keep per-tab visit days. `GM_registerMenuCommand` provides menu actions. With only site-local storage, the fallback omits profiles and cannot share records across sites.
- The panel uses a closed shadow DOM, not a security boundary. Open it on trusted pages. Restrict site access or disable the script in Tampermonkey and reload affected tabs to stop collection there.
- The oldest entries by last counted visit drop off beyond 5,000. **Export CSV** includes journal, publisher, known open times (ISO timestamps), article dates and first and corresponding authors. The last column, **Received to accepted (days)**, is blank for unknown durations. **Export JSON** also includes author contacts, profile sources and URLs that may have private query parameters. Keep exports private.

## Update or clear

Export first. Update the original **Paper Reading Tracker** entry, save and reload existing tabs once. This keeps your history and preferences. Tampermonkey can check GitHub for updates according to its own settings.

**Clear history** asks for confirmation and clears paper records and the icon cache, not your preferences. There is no undo or built-in JSON import.
