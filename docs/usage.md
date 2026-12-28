# Using Paper Trail

[简体中文](usage.zh-CN.md) · [Installation](../README.md)

## Find a paper again

Open an article, not just a search result. Once the page shows a real title and scholarly metadata, select **📚**. The most recently counted visits come first. Select the DOI to open its resolver in a new tab, or the saved link if no DOI was found. **关闭** hides the panel.

**收到**, **接受** and **发布** mean received, accepted and published. Not every publisher exposes all three. The publication date can differ from the date the article first appeared online. Some fields arrive late; completing them does not add a visit. If an older record shows a hostname as its title, revisit the article after verification to repair it.

| Action for the same paper | Count |
| --- | --- |
| First detection, even on a reload | Starts at 1 |
| Same tab and local day: refresh or recover a discarded tab | Unchanged |
| First reload in that tab on another local day | +1 |
| Open a new tab, including after closing the old one | +1 |

A DOI is normalized before matching. Two sites without a shared DOI or canonical URL may produce separate entries. A PDF link alone is not a recorded visit. Open the publisher's article page if a PDF viewer does not expose metadata.

## Privacy and storage

- `@match *://*/*` covers top-level HTTP(S) pages, not frames. Detection reads page metadata and text locally. The script has no telemetry, remote enrichment service, API key or fee. Following a link contacts the destination site.
- `GM_getValue` / `GM_setValue` store the history. `GM_getTab` / `GM_saveTab` keep per-tab visit days. `GM_registerMenuCommand` adds a menu hint. Without these storage APIs, the fallback is site-local browser storage, which does not provide cross-site history and can be accessed by the site.
- The panel uses an open shadow DOM. Page scripts may read entries once rendered, even after hiding the panel. Open it only on trusted sites. Restrict site access or disable the script in Tampermonkey and reload affected tabs to stop collection there.
- The oldest entries by last counted visit drop off beyond 5,000. **导出 CSV** saves a table. **导出 JSON** also includes source URLs, which may contain private query parameters. Keep exports private.

## Update or clear

Export before updating or removing the script. Update the existing **Paper Reading Tracker** entry in place, save and reload. Keep its name and namespace; avoid installing a second copy. **清空记录** asks for confirmation and deletes the entire list. There is no undo or built-in JSON import. An export is an external copy, not an automatic restore point.
