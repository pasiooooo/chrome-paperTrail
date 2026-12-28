# Changelog

[0.6.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.6.0
[0.5.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.5.0
[0.4.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.4.0
[0.3.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.3.0
[0.2.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.2.0
[0.1.5]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.1.5
[0.1.4]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.1.4
[0.1.3]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.1.3
[0.1.2]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.1.2
[0.1.1]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.1.1
[0.1.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.1.0

## [Unreleased]

## [0.6.0] - 2026-12-28

### English

Author pages now group repeated affiliations and put profile icons next to the name. Appearance and language follow the browser by default.

#### Upgrade Notes

- Update **Paper Reading Tracker** in place and reload open tabs once. The Tampermonkey menu now contains Appearance, Language and Online school icons. Existing records and language choices are preserved.
- Icon lookup adds `GM_xmlhttpRequest` for `api.ror.org` and `t2.gstatic.com`. It is on by default. Opening an uncached detail can send the school name to ROR and the matched website domain to Google’s favicon service, not the reading list. Turn off lookups in the menu to use local icons only.

#### Improved

- School website icons are cached for 90 days. Misses and temporary errors are cached for shorter periods to avoid repeated requests.
- Multiple affiliations are numbered. Departments stay plain text. Links lead to the top-level institution, a city or region and the full country name. Country codes are normalized and flags shown where supported.
- Visiting a uniquely matched Scopus profile shows a notification and selects that author when you open the panel. Hover over a profile icon to see the identifier.
- The script now automatically opens recognized in-page email disclosures for individual authors. It skips send buttons, forms and ambiguous addresses. This does not add a visit.

### 简体中文

作者页合并重复单位，在姓名旁显示主页图标。外观和语言默认跟随浏览器。

#### 升级说明

- 原位更新 **Paper Reading Tracker**，刷新已打开的标签页一次。“外观”“语言”和“在线校徽”都在 Tampermonkey 的脚本菜单中。保留已有历史和语言选择。
- 校徽查询新增 `GM_xmlhttpRequest` 权限，仅连接 `api.ror.org` 和 `t2.gstatic.com`。默认开启，打开无缓存的相关详情时会向 ROR 查询学校名，向 Google 站点图标服务查询匹配的官网域名，不上传阅读清单。可在菜单关闭查询，仅使用本地图标。

#### 改进

- 学校官网图标缓存 90 天，未匹配和临时错误也会短期缓存，避免反复查询。
- 多个单位用上标编号，院系保留普通文字。仅顶层单位、城市或地区、国家全称可点击。国家代码统一转换，支持时显示国旗。
- 访问唯一匹配的 Scopus 主页会提示，打开面板时默认进入对应作者页。悬停在主页图标上可查看标识。
- 自动展开能确认作者归属的页内邮箱控件，跳过发送按钮、表单和归属不明的地址，不增加论文打开次数。

## [0.5.0] - 2026-12-28

### English

Browse saved papers by institution or location. Switching back to a tab checks both shared history and newly loaded article details without a page reload.

#### Upgrade Notes

- Update **Paper Reading Tracker** in place and reload previously open tabs once. No new permissions. Existing history, counts and language settings are preserved.

#### Added

- Click an institution or a place on an author page to see matching papers in your history. Follow related places and institutions, then go back to your reading position.
- When dates are incomplete, the script can open a recognized **Show more** control in article metadata once per page visit. It first reads hidden content. Expanding a section can cause the publisher to load more data.

#### Fixed

- Read ScienceDirect chapter bylines and match detached author cards, profile links and email addresses using page-local references. The script does not invent missing contacts or visit profiles in the background.
- Recheck delayed data on tab activation, page restoration and panel opening. Metadata changes and synchronization do not count as visits.

### 简体中文

现在能按单位和地点查看读过的论文。切回标签页时，脚本会同时检查共享历史和网页新加载的资料，无需手动刷新。

#### 升级说明

- 原位更新 **Paper Reading Tracker**，将已打开的标签页刷新一次。无需新增权限，保留历史、打开次数和语言设置。

#### 新增

- 在作者页点击单位或地点，查看历史中匹配的论文。单位和地点之间可以互相跳转，返回时恢复阅读位置。
- 先读取已在网页中的折叠内容。日期不全时，脚本可自动点击已识别的文章信息区 **Show more**，每次进入该页最多一次。展开后，出版社网站可能自行加载更多资料。

#### 修复

- 支持 ScienceDirect 章节署名，根据同一页面的作者标识关联独立卡片、主页链接和邮箱。不猜测缺失的联系方式，不在后台访问个人主页。
- 切回标签页、恢复网页或打开面板时复查延迟数据。补全资料和同步记录不增加打开次数。

## [0.4.0] - 2026-12-28

### English

Open tabs now share history without a reload. Click a journal or publisher to see the papers you have opened from that source, then return to your place in the list.

#### Upgrade Notes

- Update **Paper Reading Tracker** in place, approve `GM_addValueChangeListener` if prompted and reload existing tabs once. Your history and counts stay intact. Revisit older papers to fill in new fields.

#### Added

- Additions, metadata changes, deletions and clearing sync across tabs without counting visits. Each tab pins its current paper once, subject to your filters, and keeps its own view and sort order.
- Journal and publisher details show matching saved papers. A separate website link appears only if a source provided it. Back restores your previous view.
- See and filter first authors, corresponding authors and authors with both roles on a paper. CSV adds these author names and the revised, online and version-of-record dates.

#### Fixed

- Read each date next to its label instead of repeating the received date. Keep the general publication date separate. Read supported collapsed content when it is already present in the page or article data.
- Match affiliation markers, correspondence notes, emails and profile URLs to individual bylines. Information loaded only on interaction can be added when it appears. The script does not guess missing links or fetch profiles in the background.

### 简体中文

已打开的标签页无需刷新即可同步历史。点击期刊或出版社，可查看读过的相关论文，再返回原来的列表位置。

#### 升级说明

- 原位更新 **Paper Reading Tracker**，如有提示请确认 `GM_addValueChangeListener` 权限，再刷新已有标签页一次。保留原有记录和计数，重访旧论文可补齐新增字段。

#### 新增

- 新增、更新、删除和清空记录会跨标签页同步，同步不计访问。每个标签页在符合筛选条件时只置顶一次当前论文，保留自己的视图和排序。
- 期刊、出版社详情页列出历史中匹配的论文。只有来源提供了网址才显示独立网站链接，返回时恢复原视图。
- 标注并支持筛选第一作者、通讯作者和一作兼通讯。CSV 增加一作和通讯作者姓名，以及修回、在线发表和正式版本日期。

#### 修复

- 按各自标签读取日期，避免把收稿日期重复填入其他字段。单独保留常规发布日期。对于页面或文章数据中已有且能识别的折叠内容，无需手动展开。
- 按署名关联单位上标、通讯注释、邮箱和个人主页。仅在交互后加载的资料可在出现后补录。脚本不会猜测缺失的链接，也不在后台访问作者主页。

## [0.3.0] - 2026-12-28

### English

Find papers by when you opened them, where they appeared or who wrote them. Click a title to follow its DOI or saved URL, and an author to see their details and matching papers in your history.

#### Upgrade Notes

- Update **Paper Reading Tracker** in place and reload your tabs. Existing records and counts remain. Revisit articles to fill missing fields; past visits beyond the first and last cannot be reconstructed.

#### Added

- Open the blue river icon to sort by last open, count or journal and group by publication year, journal, publisher or author. The default is newest first, without grouping.
- Expand repeated visits for known timestamps. Delete a single paper from every group after confirming the title. CSV adds journal, publisher and open times.

#### Privacy

- When you visit supported academic profiles, the script uses identifiers, not names alone, to enrich a unique author match. No background profile requests. JSON may include email addresses, affiliations, ORCIDs and profile links. Keep it private.

### 简体中文

现在可以按打开时间、发表来源和作者查找论文。点击题名打开 DOI 或原网页，点击署名查看作者资料和历史中匹配到的论文。

#### 升级说明

- 原位更新 **Paper Reading Tracker** 并刷新标签页。保留已有记录和次数。重访论文可补齐缺失信息；旧版未保存的中间访问时间无法还原。

#### 新增

- 点击蓝色河流图标，按打开时间、次数或期刊排序，按发布年份、期刊、出版社或作者分组。默认最近打开在前，不分组。
- 展开多次访问查看已知时间。核对题名后，可从所有分组删除单条论文。CSV 增加期刊、出版社和打开时间记录。

#### 隐私

- 仅在你访问受支持的学术主页时，根据标识唯一匹配后补充作者资料，不凭姓名合并，不在后台请求主页。JSON 可能含邮箱、单位、ORCID 和主页链接，请妥善保管。

## [0.2.0] - 2026-12-28

### English

Paper Trail now follows your browser language. Chinese locales use Simplified Chinese, and other locales use English. Pick a different language in the panel without reloading.

#### Upgrade Notes

- Download `paperTrail.user.js` below. Update the existing **Paper Reading Tracker** entry in Tampermonkey and reload your tabs. The script identity and history keys are unchanged.
- The target is Chrome with Tampermonkey 5.0 or later. Tampermonkey can check the latest GitHub release for updates without sending your reading history.

#### Added

- The blue document-and-clock icon opens the history panel. The Tampermonkey menu also opens it directly.
- Choose **Follow browser**, **English** or **简体中文**. The selection persists and applies to the panel, prompts, menu and CSV headers. JSON keys and paper metadata are unchanged.

### 简体中文

Paper Trail 默认跟随浏览器语言。中文环境显示简体中文，其他环境显示英文。也可以在面板中切换语言，无需刷新。

#### 升级说明

- 下载下方的 `paperTrail.user.js`，在 Tampermonkey 中覆盖更新 **Paper Reading Tracker** 原条目并刷新标签页。脚本身份和历史记录存储键不变。
- 面向 Chrome 和 Tampermonkey 5.0 及以上版本。Tampermonkey 可从 GitHub 最新发布检查更新，不发送阅读历史。

#### 新增

- 点击蓝色文稿时钟图标可打开历史面板，也可直接从 Tampermonkey 菜单打开。
- 可选择“跟随浏览器”“English”或“简体中文”。偏好会保存，面板、提示、菜单和 CSV 表头同步切换。JSON 字段名和论文元数据不变。

## [0.1.5] - 2026-12-28

### English

When a publisher loads authors and dates in stages, Paper Trail adds the missing information to the same paper without counting a second visit.

### 简体中文

出版社分批加载作者或日期时，Paper Trail 会将缺失信息补到同一篇论文，不会重复计数。

## [0.1.4] - 2026-12-28

### English

Verification screens no longer create papers just because a DOI appears in the URL. Revisit an affected article after verification to replace a saved hostname with its title.

### 简体中文

网址含 DOI 的人机验证页不会再被提前记录。完成验证后重新访问受影响的文章，可将旧记录中的域名替换为真实题名。

## [0.1.3] - 2026-12-28

### English

Reloading or restoring a discarded tab on the same local day no longer increases the count. Opening a new tab or reloading after midnight counts another visit.

#### Upgrade Notes

- Allow `GM_getTab` and `GM_saveTab` for per-tab visit dates. Existing counts are preserved, not recalculated.

### 简体中文

同一标签页当天刷新或从内存回收中恢复，不再增加打开次数。新标签页打开或跨日后首次刷新计数一次。

#### 升级说明

- 允许 `GM_getTab` 和 `GM_saveTab` 保存各标签页的访问日期。沿用历史次数，不重新计算。

## [0.1.2] - 2026-12-28

### English

ScienceDirect articles without author metadata now use the visible byline. Reopen a paper to fill in missing names. Late bylines do not add another visit.

### 简体中文

ScienceDirect 缺少作者元数据时，改从页面署名区提取。重新打开论文可补全缺失的姓名，延迟加载署名不会额外增加访问次数。

## [0.1.1] - 2026-12-28

### English

Paper Trail skips common social profiles and no longer treats a DOI linked from an unrelated page as that page's identifier. Existing entries are not removed.

### 简体中文

跳过常见社交平台的个人主页，不再把普通网页引用的 DOI 当作该页的标识符。已有记录不会被删除。

## [0.1.0] - 2026-12-28

### English

Install `paperTrail.user.js` in Tampermonkey to keep a local list of papers you open. Entries include available author and publication information, grouped by DOI or normalized URL. Use the lower-right panel to export CSV or JSON.

### 简体中文

在 Tampermonkey 中安装 `paperTrail.user.js`，自动在本地记录打开的论文。按 DOI 或规范化网址去重，保存能提取到的作者和发表信息。可在右下角面板导出 CSV 或 JSON。
