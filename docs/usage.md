# Using Paper Trail

**English** · [简体中文](usage.zh-CN.md) · [Installation](../README.md)

## Language

Click the blue river icon or choose **View saved papers** in Tampermonkey. Select **Follow browser** (default), **English** or **简体中文**. Chinese browser locales use Simplified Chinese and other locales use English. The page language does not affect this choice.

The panel, notifications, menu, confirmation and CSV headings change together. The preference is saved separately from paper history. Article titles, author names and JSON keys stay unchanged. The menu update uses the [Tampermonkey 5.0+ menu ID option](https://www.tampermonkey.net/documentation.php?q=GM_registerMenuCommand).

## Find a paper again

Open an article page and complete any verification. In **Saved papers**, click a title to follow its DOI in a new tab, or its saved webpage if there is no DOI. The close button or `Esc` closes the focused panel.

**Received**, **Accepted** and **Published** appear when available. The publication date can differ from the date the article first appeared online. Late metadata does not add a visit. If an older entry shows a hostname, revisit the article after verification to repair its title.

| Action for the same paper | Count |
| --- | --- |
| First detection, even on a reload | Starts at 1 |
| Same tab and local day: refresh or recover a discarded tab | Unchanged |
| First reload in that tab on another local day | +1 |
| Open a new tab, including after closing the old one | +1 |

A DOI is normalized before matching. Two sites without a shared DOI or canonical URL may produce separate entries. A PDF link alone is not a recorded visit. Open the publisher's article page if a PDF viewer does not expose metadata.

## Organize history

- **Sort by** last open, open count or journal and choose ascending or descending. The initial view is newest first, without groups. **Group by** publication year, journal, publisher or author; missing values go last. Each coauthor gets a group, but the paper is stored only once.
- Expand the last-opened line for earlier known visits in local time. Older records only have first and last timestamps. Missing visits cannot be reconstructed. Reopen papers to fill in available journal, publisher and author details.
- Export first if you need a copy. The trash button asks for confirmation with the paper title. Deleting removes that paper from all groups. It is not a permanent block: a future page load may record the paper again. There is no undo or import.

## Author profiles

Click a byline to see the matching papers **in your history**, not a bibliography fetched from elsewhere. **All papers** returns to the previous sort and grouping. A name without reliable evidence shows only that byline.

Paper Trail reads author-specific markup and structured metadata for profile links, ORCID, email and affiliations. If you visit a Google Scholar, ORCID, ResearchGate or supported university profile, the script can add aliases, position, research interests and source links to a unique match. It does not visit unrequested pages. A profile visit is not a paper open.

Matching requires a checksum-valid ORCID, an exact supported personal profile identifier or an individual email plus the same full name. Names, initials, transliterations, university names and shared directories alone never link people. Conflicting identifiers or multiple possible matches stop automatic enrichment. Not all sites expose these fields, and markup can change.

## Privacy and storage

- `@match *://*/*` covers top-level HTTP(S) pages, not frames. Detection reads page metadata and text locally. The script has no telemetry, remote enrichment service, API key or fee. Following a link contacts the destination site.
- `GM_getValue` / `GM_setValue` store history, author details and language. `GM_getTab` / `GM_saveTab` keep per-tab visit days. `GM_registerMenuCommand` opens the panel. If these storage APIs are unavailable, the site-local fallback omits author profiles and does not share records across sites.
- The panel uses a closed shadow DOM, not a security boundary. Open it on trusted pages. Restrict site access or disable the script in Tampermonkey and reload affected tabs to stop collection there.
- The oldest entries by last counted visit drop off beyond 5,000. **Export CSV** includes journal, publisher and known open times (ISO timestamps). **Export JSON** also includes author contacts, profile sources and URLs that may have private query parameters. Keep exports private.

## Update or clear

Export first. Update the existing **Paper Reading Tracker** entry in place, save and reload. Tampermonkey can check GitHub's latest release for updates; its update settings control these requests. This does not send your reading list. The icon is embedded.

**Clear history** asks for confirmation and deletes the entire list, not your language preference. There is no undo or built-in JSON import. An export is an external copy, not an automatic restore point.
