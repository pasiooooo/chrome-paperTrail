# Using Paper Trail

**English** · [简体中文](usage.zh-CN.md) · [Installation](../README.md)

## Language and appearance

Click the blue river icon or select **View saved papers** under **Paper Reading Tracker** in Tampermonkey. The settings below are in this script menu, not in the history panel. The check mark indicates the active option.

- **Appearance**: Follow browser (default), Light or Dark. Automatic mode reacts to the browser's `prefers-color-scheme` for web content, which can differ from its toolbar theme.
- **Language**: Follow browser (default), English or 简体中文. Chinese browser locales select Simplified Chinese, other locales select English. This also translates the menu, including the open command, notifications, confirmation prompts and CSV headings.
- **Online school icons**: click to toggle lookups. Cached icons remain available offline.

Preferences are saved separately from your history. Article titles, author names and JSON keys stay unchanged. The menu uses [Tampermonkey 5.0+ command IDs](https://www.tampermonkey.net/documentation.php?q=GM_registerMenuCommand).

## Find a paper again

Open an article page and complete any verification. In **Saved papers**, click a title to follow its DOI in a new tab, or its saved webpage if there is no DOI. The close button or `Esc` closes the focused panel.

**Received**, **Revised**, **Accepted**, **Available online** and **Version of record** are separate from the general **Published** date. A publisher may hide existing dates or only insert them after an interaction. Paper Trail first reads hidden text and supported article data. If dates are missing, it can click a recognized **Show more** in article metadata once while the tab is visible. On ScienceDirect, a missing byline can also trigger this step. The publisher may load data in response. Revisit older articles to repair placeholder titles or dates previously copied from Received.

| Action for the same paper | Count |
| --- | --- |
| First detection, even on a reload | Starts at 1 |
| Same tab and local day: refresh or recover a discarded tab | Unchanged |
| First reload in that tab on another local day | +1 |
| Open a new tab, including after closing the old one | +1 |

A DOI is normalized before matching. Two sites without a shared DOI or canonical URL may produce separate entries. A PDF link alone is not a recorded visit. Open the publisher's article page if a PDF viewer does not expose metadata.

## Organize history

Tabs in the same browser profile share history. Adding, updating, deleting or clearing records notifies other tabs. Switching back, restoring a page or opening the panel checks storage and reads the current page again. A second check after activation catches late data. The panel keeps its view, position, expanded visits and controls. Sync and metadata updates do not add visits or change the last-opened time.

The **Current paper** appears once above the sorted groups in its own tab, provided it matches the selected view and role. The remaining papers keep their sort and group order.

- **Sort by** last open, open count or journal and choose ascending or descending. The initial view is newest first, without groups. **Group by** publication year, journal, publisher or author; missing values go last. Each coauthor gets a group, but the paper is stored only once.
- Expand the last-opened line for earlier known visits in local time. Older records only have first and last timestamps. Missing visits cannot be reconstructed. Reopen papers to fill in available journal, publisher and author details.
- Export first if you need a copy. The trash button asks for confirmation with the paper title. Deleting removes that paper from all groups. It is not a permanent block: a future page load may record the paper again. There is no undo or import.

## Journals and publishers

Click a journal or publisher on a paper or group heading to see **all papers in your history** with that name, ignoring case and extra spaces. A journal and publisher with the same name stay separate. **Website** opens a separate tab only when a source supplied a link. No URL is guessed. You can move between authors, journals and publishers. **Back** retraces each step; **All papers** returns to your previous list, filters and reading position.

## Author profiles

Click an author to see their papers **in your history**, not a bibliography fetched from elsewhere. A name without reliable evidence shows only that byline.

**First** is the first listed author. **Corresponding** requires an explicit marker, associated note or metadata; an email alone is insufficient. **First & corresponding** requires both roles on the same author for that paper. The role filter narrows the displayed names and papers in list and venue views. In an author view, it filters that person's papers and keeps the coauthors visible.

On supported article and ScienceDirect chapter pages, Paper Trail reads explicit byline links and contacts. If an email is missing, it tries to reveal it automatically using a recognized in-page email control for that author. It skips links to email apps, send buttons, forms and ambiguous recipients. The publisher may load data when a control opens. Addresses that require sign-in, verification or an unsupported interaction can remain missing.

Open an academic profile yourself to add details to a unique match. Scopus, ORCID, Google Scholar, ResearchGate and supported university pages can supply aliases, positions and research interests. The panel shows the matched author when opened on that page. A notification distinguishes a match from a profile update. Hover over an icon beside the name to see the identifier, or click to follow the saved link. ScienceDirect and Scopus links with the same numeric author ID share a single icon. Profile visits do not count as paper opens.

Matching requires a checksum-valid ORCID, an exact supported personal profile identifier or an individual email plus the same full name. Names, initials, transliterations, university names and shared directories alone never link people. Conflicting identifiers or multiple possible matches stop automatic enrichment. Not all sites expose these fields, and markup can change.

## Institutions and locations

The author page groups repeated institution names and numbers multiple affiliations. Click the top-level institution or a location to explore your own records. Departments and postal codes are plain text. Address links are limited to a city or region and the country. For example, a US address with a state code links the state and **United States**. The role filter applies to the associated author. **Back** restores the previous view.

Country codes use ISO 3166-1 and the browser's English region names. For example, US, USA and U.S.A. appear as **United States**. Flags are displayed where supported. The script interprets older free-text addresses locally. The original text is retained. Names and addresses can be ambiguous; these views are not a verified employment history.

## Privacy and storage

- `@match *://*/*` covers top-level HTTP(S) pages, not frames. Detection runs locally. The script has no telemetry or background profile crawler. Clicking external links contacts the destination.
- **Online school icons** is on by default. If no local image is available, opening an author or institution view can send the school name to [ROR](https://ror.org/) (`api.ror.org`). A unique match is checked against the country when known. Only its website domain goes to Google's favicon service (`t2.gstatic.com`). The two anonymous `GM_xmlhttpRequest` calls do not include author names, email addresses, article URLs or history. Website icons are not necessarily official seals. The Penn State fallback comes from its [site icon](https://www.psu.edu/favicon.ico).
- Up to 200 lookup results are stored in Tampermonkey, separately from papers: 90 days for a successful icon, one day for a miss and 15 minutes for a temporary failure. Switching off online icons stops new requests without deleting cached images.
- `GM_getValue` / `GM_setValue` store history, profile details, icon cache and preferences. `GM_addValueChangeListener` synchronizes tabs. `GM_getTab` / `GM_saveTab` keep per-tab visit days. `GM_registerMenuCommand` provides menu actions. With only site-local storage, the fallback omits profiles and cannot share records across sites.
- The panel uses a closed shadow DOM, not a security boundary. Open it on trusted pages. Restrict site access or disable the script in Tampermonkey and reload affected tabs to stop collection there.
- The oldest entries by last counted visit drop off beyond 5,000. **Export CSV** includes journal, publisher, known open times (ISO timestamps), article dates and first and corresponding authors. **Export JSON** also includes author contacts, profile sources and URLs that may have private query parameters. Keep exports private.

## Update or clear

Export first. Update the original **Paper Reading Tracker** entry, confirm the new icon permissions if prompted, save and reload existing tabs once. Tampermonkey can check GitHub for updates according to its own settings.

**Clear history** asks for confirmation and clears paper records and the icon cache, not your preferences. There is no undo or built-in JSON import.
