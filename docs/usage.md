# Using Paper Trail

**English** · [简体中文](usage.zh-CN.md) · [Installation](../README.md)

## Language

Open the blue document-and-clock button or choose **View saved papers** in Tampermonkey. Set **Language** to **Follow browser** (default), **English** or **简体中文**. Chinese browser locales use Simplified Chinese and other locales use English. The page language does not affect this choice.

The panel, notifications, menu, confirmation and CSV headings change together. The preference is saved separately from paper history. Article titles, author names and JSON keys stay unchanged. The menu update uses the [Tampermonkey 5.0+ menu ID option](https://www.tampermonkey.net/documentation.php?q=GM_registerMenuCommand).

## Find a paper again

Open an article page, not just a search result. Complete any verification, then open **Saved papers**. The most recently counted visits come first. Click a DOI or URL to open the paper in a new tab. The close button or `Esc` closes the focused panel.

**Received**, **Accepted** and **Published** appear when available. The publication date can differ from the date the article first appeared online. Late metadata does not add a visit. If an older entry shows a hostname, revisit the article after verification to repair its title.

| Action for the same paper | Count |
| --- | --- |
| First detection, even on a reload | Starts at 1 |
| Same tab and local day: refresh or recover a discarded tab | Unchanged |
| First reload in that tab on another local day | +1 |
| Open a new tab, including after closing the old one | +1 |

A DOI is normalized before matching. Two sites without a shared DOI or canonical URL may produce separate entries. A PDF link alone is not a recorded visit. Open the publisher's article page if a PDF viewer does not expose metadata.

## Privacy and storage

- `@match *://*/*` covers top-level HTTP(S) pages, not frames. Detection reads page metadata and text locally. The script has no telemetry, remote enrichment service, API key or fee. Following a link contacts the destination site.
- `GM_getValue` / `GM_setValue` store history and language. `GM_getTab` / `GM_saveTab` keep per-tab visit days. `GM_registerMenuCommand` opens the panel. Without these storage APIs, the fallback is site-local browser storage, which page scripts can access.
- The panel uses an open shadow DOM. Page scripts may read displayed entries. Closing the panel removes its list from the DOM but cannot undo earlier access. Restrict site access or disable the script in Tampermonkey and reload affected tabs to stop collection there.
- The oldest entries by last counted visit drop off beyond 5,000. **Export CSV** saves a table. **Export JSON** includes source URLs, which may contain private query parameters. Keep exports private.

## Update or clear

Export first. Update the existing **Paper Reading Tracker** entry in place, save and reload. Tampermonkey can check GitHub's latest release for updates; its update settings control these requests. This does not send your reading list. The icon is embedded.

**Clear history** asks for confirmation and deletes the entire list, not your language preference. There is no undo or built-in JSON import. An export is an external copy, not an automatic restore point.
