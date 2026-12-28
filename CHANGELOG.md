# Changelog

## [Unreleased]

### English

These are development snapshots, not releases. The first six commits preserve the original 0.1.0 and 0.1.5 files and reconstruct the intervening versions from recorded edits. Commit dates reflect the import.

#### Upgrade Notes

Export your history before updating **Paper Reading Tracker** in place. Reload open tabs. Existing counts are kept; inflated counts from older versions are not recalculated.

#### Development history

- **0.1.5** — Complete partial author lists and dates as article metadata arrives, without counting another visit.
- **0.1.4** — Skip verification screens and URL-only DOI matches. Replace saved hostname placeholders when the real title is available.
- **0.1.3** — Use tab state to distinguish a same-day refresh from a new visit. Count the first reload on a new local day.
- **0.1.2** — Read ScienceDirect bylines from the article header when author metadata is missing, including late arrivals.
- **0.1.1** — Exclude social profiles and stop treating arbitrary outgoing DOI links as the current article.
- **0.1.0** — Record article metadata locally, deduplicate by DOI or normalized URL, and export CSV or JSON from the history panel.

### 简体中文

以下是开发快照，不是正式发布版。最初六次提交保留了 0.1.0 和 0.1.5 的原文件，中间版本按已有修改记录还原。提交日期为导入日期。

#### 升级说明

先导出历史记录，再在 **Paper Reading Tracker** 原条目中更新并刷新已打开的页面。原有次数会保留，旧版因刷新多计的次数不会倒推重算。

#### 开发历程

- **0.1.5** — 论文元数据分批加载时，补齐作者名单和日期，不重复计数。
- **0.1.4** — 跳过人机验证页及仅在网址中出现 DOI 的页面；拿到真实标题后，替换历史记录中的域名占位标题。
- **0.1.3** — 按标签页区分同日刷新和新访问，本地跨日后首次刷新计数一次。
- **0.1.2** — ScienceDirect 作者元数据缺失时，从文章署名区提取，支持延迟加载。
- **0.1.1** — 排除社交平台个人主页，不再把任意外链中的 DOI 当作当前论文的 DOI。
- **0.1.0** — 本地记录论文信息，按 DOI 或规范化网址去重，可从面板导出 CSV 和 JSON。
