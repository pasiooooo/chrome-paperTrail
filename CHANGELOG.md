# Changelog

[0.21.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.21.0
[0.20.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.20.0
[0.19.1]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.19.1
[0.19.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.19.0
[0.18.3]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.18.3
[0.18.2]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.18.2
[0.18.1]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.18.1
[0.18.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.18.0
[0.17.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.17.0
[0.16.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.16.0
[0.15.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.15.0
[0.14.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.14.0
[0.13.2]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.13.2
[0.13.1]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.13.1
[0.13.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.13.0
[0.12.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.12.0
[0.11.1]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.11.1
[0.11.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.11.0
[0.10.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.10.0
[0.9.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.9.0
[0.8.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.8.0
[0.7.0]: https://github.com/pasiooooo/chrome-paperTrail/releases/tag/v0.7.0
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

## [0.21.0] - 2026-12-31

### English

- Canonicalize DOI, resolver URLs and source URLs without merging ambiguous identifiers; keep author identity tied to reliable personal evidence and preserve paper-specific roles and affiliations.
- Rebase history, profile and delete writes on the latest shared snapshot, recover safely from first-write and WebDAV metadata failures, and prevent stale tabs from resurrecting or clearing newer records. Failed tracking remains retryable without adding a visit.
- Align author, institution and location filters with the exact matching byline, preserve scoped detail navigation and focus, and make select-all, deletion and export use the same complete result set.
- File and Zotero exports now show **Selected papers → Current results → All papers** with counts. Zotero pagination requires a complete read, excludes deleted/child items, removes unsafe URL parameters, and reports confirmed, failed, unknown and unattempted batch results.
- Add short local undo for selected deletions when WebDAV is disconnected; keep synced deletion tombstones and full-library clear semantics distinct. No new permissions or storage keys were introduced.

### 简体中文

- 统一 DOI、解析器网址和来源网址的规范化规则，不合并含糊标识；学者身份只按可靠个人证据关联，论文署名角色和单位仍严格属于具体论文。
- 记录、主页资料和删除写入都基于最新共享快照，首次写入失败和 WebDAV 元数据失败可安全恢复，旧标签页不会复活或清空新记录。跟踪失败可重试且不会多计访问。
- 作者、机构和地点筛选严格对应命中的同一位署名，详情导航保留范围、查询、角色、滚动位置和焦点；全选、删除、导出共用完整结果集合。
- 文件和 Zotero 导出显示“已选论文 → 当前结果 → 全部论文”及篇数。Zotero 必须完整读完分页，排除删除/子条目，移除不安全网址参数，并区分已确认、失败、未确认和未执行的批次结果。
- 未连接 WebDAV 时，删除所选提供短时本地撤销；同步删除标记与全库清空保持不同语义。未新增权限或存储键。

## [0.20.0] - 2026-12-31

### English

- In **Library → Scholars**, choose **First or corresponding** to see authors credited with either role, including shared credit. You can also filter by each role separately or require both on the same paper.
- Counts and groups use matching bylines. Open a scholar to see the matching papers, then go back without losing your filter or search. Choose **All roles** to include other authors and profiles without linked papers.
- Reload the Library tab after updating. No new permissions or data migration are required.

### 简体中文

- 在“独立论文库 → 学者”选择“一作或通讯”，即可只看担任过任一角色的作者，包括共同一作和共同通讯。也可以分别筛选第一作者、通讯作者，或只看在同一篇论文中兼任两种角色的作者。
- 人数、论文数和分组按符合条件的署名统计。点进学者可直接查看相应论文，返回后保留目录筛选和搜索。切回“全部角色”即可恢复其他作者和没有关联论文的主页。
- 更新后刷新论文库标签页即可，无需新增权限或迁移数据。

## [0.19.1] - 2026-12-31

### English

- Google Scholar organization links and ResearchGate profile headers now supply clickable institutions. The profile view keeps departments separate from the school name and excludes verification badges and research interests.
- Find these schools in **Institutions** and **Scholars → By institution**, even with zero saved papers. Only published affiliations count toward paper totals. If a missing affiliation can be inferred from a known personal homepage domain, the profile labels that clue separately.
- Reload the Library and revisit profiles missing details. Saved affiliation text works without a migration. No new permissions are required.

### 简体中文

- 修复 Google Scholar 机构链接和 ResearchGate 主页页头的单位漏识别。校名可点击，院系单独显示，验证徽标和研究兴趣不会混入单位。
- 即使没有关联论文，也能在“单位”和“学者 → 按单位”中找到这些学校。论文数只按实际署名统计。缺少明确单位时，如果能从已知的个人主页域名判断学校，会单独标明来源。
- 更新后刷新论文库，重新打开缺少资料的学者主页。已保存的单位文字无需迁移即可识别，无需新增权限。

## [0.19.0] - 2026-12-31

### English

- Find ResearchGate, Google Scholar and ORCID profiles you visit under **Library → Scholars**, even if you have not saved any of their papers. Later papers appear when a byline matches unambiguously. Profile visits never count as paper opens.
- Author pages now follow the same panel settings as papers: scroll down to hide the panel, return to the top to restore it, or close it manually to keep it closed on that page.
- Check one or more papers and use the trash icon at the bottom to delete them after confirmation. **Select all** covers every result matching the current filters, including papers not yet displayed. Each paper counts once across groups. Deletions also sync if WebDAV is enabled.
- The floating panel and Library now use icon buttons with hover labels. The export menu offers **Excel**, **CSV**, **JSON** and **Zotero**. All four still use the full paper history, not the checked papers.
- Independent profiles stay on this device. They are separate from paper exports, WebDAV sync and clearing paper history. To remove a profile, use the trash icon beside the name. Author details already attached to papers still travel with them.
- Update the existing Tampermonkey entry and reload open paper, profile and Library tabs. No new permissions or history migration are required.

### 简体中文

- 访问 ResearchGate、Google Scholar 或 ORCID 个人主页后，即使还没保存过这位学者的论文，也能在**独立论文库 → 学者**中找回主页。以后记录到能唯一匹配的论文时会自动关联。访问主页不计入论文打开次数。
- 作者页与论文页共用面板设置：下滑收起，回顶恢复。手动关闭后，本页不再自动弹出。
- 勾选一篇或多篇论文，点击底栏垃圾桶并确认即可删除。“全选”覆盖当前筛选结果，包括尚未显示的论文。同一篇论文跨组只计一次。启用 WebDAV 后，删除也会同步到其他设备。
- 悬浮面板和独立论文库的底栏改用图标，悬停可查看用途。导出菜单提供 **Excel**、**CSV**、**JSON** 和 **Zotero**，四项仍导出全部论文，不受勾选影响。
- 独立学者主页仅保存在本机，不随论文导出、同步到 WebDAV 或在清空论文时移除。点击姓名旁的垃圾桶可单独移除主页。已附在论文上的署名资料仍随论文导出和同步。
- 请在 Tampermonkey 原条目中更新脚本，再刷新已打开的论文、学者主页和论文库标签页。无需新增权限或迁移历史记录。

## [0.18.3] - 2026-12-31

### English

- The Library tab now requests `document-start` and can show your papers before the GitHub text page finishes loading. This reduces the `robots.txt` flash, though you may still see it briefly if the extension starts late.
- Visible papers load first. Switching views, searching or sorting cancels pending batches. WebDAV setup opens directly, and a failed history read offers a reload button instead of a blank page.
- Reopen the Library tab after updating. Article detection still waits for the page to be ready. No new permissions or history migration are required.

### 简体中文

- 论文库现在请求在 `document-start` 阶段启动，无需等 GitHub 文本页加载完毕就能显示论文，减少了打开时 `robots.txt` 原文闪现的情况。如果扩展注入较晚，原文仍可能短暂出现。
- 优先显示首屏论文，切换视图、搜索或排序会取消尚未显示的旧批次。WebDAV 设置可直接打开。历史读取失败时会提供重新加载按钮，避免白屏。
- 更新后请重新打开论文库标签页。普通论文页仍在页面就绪后开始识别。无需新增权限或迁移历史记录。

## [0.18.2] - 2026-12-30

### English

- Orbit Phase replaces the river icon and its notification dot. The orbit is open by default, breaks into a spark on a first visit, and closes around a check when Zotero finds an exact match. The match takes priority, even when the panel is collapsed.
- The same 32 px button still supports dragging, hover previews and `Shift`-click or `Shift+Enter` to open a matched item. Reload open article tabs after updating. No new permissions or history migration are required.

### 简体中文

- Orbit Phase 取代河流图标和角标。默认显示开放轨道，首次记录论文时显示断轨火花，Zotero 精确匹配后显示闭环勾选。匹配状态优先，面板收起时也能看到。
- 仍使用原来的 32 像素按钮，支持拖动、悬停预览，以及 `Shift` 单击或 `Shift+Enter` 打开匹配条目。更新后请刷新已打开的论文标签页，无需新增权限或迁移历史记录。

## [0.18.1] - 2026-12-30

### English

- With **Open automatically** on, the floating panel now hides as you scroll down an article and restores your previous view at the top. Scrolling inside the panel does not hide it. If you close it manually, it stays closed when you return to the top.
- Hover over the blue river icon to preview the panel. Move into the panel to keep reading, move away from both to dismiss it, or click the icon to keep it open. Hover previews also work with automatic opening off.
- Reload open article tabs after updating. No new permissions or history migration are needed.

### 简体中文

- 开启“自动展开”后，向下滚动论文正文时悬浮面板会收起，回到页顶时恢复原来的视图。滚动面板内的列表不会将它收起。手动关闭后，回到页顶也不会自动重开。
- 鼠标悬停在蓝色河流图标上可临时预览。移入面板可继续阅读，移出图标和面板后预览收起，点击图标则保持展开。关闭“自动展开”后仍可悬停预览。
- 更新后请刷新已打开的论文标签页。无需新增权限或迁移历史记录。

## [0.18.0] - 2026-12-30

### English

- In the Library tab, group scholars by institution or location, and institutions by location. Choose country, state/region or city. Each group uses the affiliations on each paper and counts a paper only once per entry.
- Locations now opens as a collapsible country → state/province → city directory. Search reveals the path to a city. Use the arrow to toggle a branch or the name to open its papers. Back restores your place.
- Fixed Canada's missing flag and added offline SVG flags for all 249 supported country and territory codes, with no new permissions or flag requests.

### 简体中文

- 在论文库标签页中，学者可按单位或地点分组，单位可按地点分组。地点可选国家、州/省或地区、城市。分组以每篇论文的署名为准，同一条目在组内不重复计算同一篇论文。
- 地点改为可折叠的“国家 → 州/省 → 城市”目录。搜索城市会展开所属路径。点箭头收放分支，点名称查看论文，返回时恢复原来的位置。
- 修复加拿大缺旗问题，补齐全部 249 个受支持国家和地区代码的本地 SVG 旗帜，不新增权限，也不联网获取旗帜。

## [0.17.0] - 2026-12-30

### English

- City and first-level region links now require a match in the bundled geographic data. Campus and postal labels such as Penn State’s University Park remain visible without being counted or exported as cities. Existing addresses are rechecked locally, without a new visit or network permission.
- A folded map identifies states and provinces alongside the city skyline. Cities with the same name in different states have separate counts and detail pages.

- The Library tab can now batch-export saved papers to Zotero My Library. It reads existing top-level items to skip exact DOI/URL duplicates, asks for Zotero 10+ local write authorization only after confirmation, and sends journal-article metadata in batches of 50.

### 简体中文

- 城市和一级行政区须匹配内置地名数据才生成地点链接。宾州州立大学的 University Park 等校区邮寄名称保留原文，不计入城市，也不填入导出的城市列。旧地址在本机重新校验，不新增访问或网络权限。

- 州、省和相应地区使用折页地图图标，城市保留楼宇图标。不同州省的同名城市分别计数，详情页按所属行政区筛选。
- 独立论文库现在可以批量导出到 Zotero 个人库。脚本会先读取已有顶层条目并按 DOI/网址跳过重复项，确认后才申请 Zotero 10+ 本地写入授权，并按每批 50 篇发送论文元数据。


## [0.16.0] - 2026-12-29

### English

Paper Trail now keeps just one small river icon on the page, even when Zotero finds the paper. Update the existing userscript and reload open tabs. No new permissions or history migration are required.

#### Improved

- A dot on the river icon indicates a match through Zotero Desktop’s local API. `Shift`-click the icon or press `Shift+Enter` when focused to open the item. The header **Z** opens the item or, without a match, the settings. Full connection details remain in settings.
- Borderless filters keep their native keyboard controls. The unmarked upper-left corner still resizes the panel. First and corresponding authors stand out on the current paper, and a skyline icon distinguishes cities from regions and countries.
- Author summaries prefer fuller names and combine compatible addresses only when the location is unambiguous. Expand **As published** to see each paper’s original byline details. Conflicting identities and campuses stay separate, and newly collected profile affiliations do not overwrite paper affiliations.

### 简体中文

即使 Zotero 已匹配当前论文，网页上也只保留一个小河流图标。原位更新脚本并刷新已打开的标签页即可，无需新增权限或迁移阅读历史。

#### 改进

- 河流图标上的圆点表示 Zotero 桌面端本地 API 已匹配当前论文。按住 `Shift` 单击图标，或聚焦后按 `Shift+Enter`，即可打开条目。面板顶部的 **Z** 在匹配时打开条目，未匹配时打开设置。完整连接状态保留在设置中。
- 顶部筛选栏去掉常驻边框，保留原生键盘操作。左上角不再显示调整标记，仍可拖动调整面板大小。当前论文的一作和通讯作者更醒目，城市名称旁增加楼宇图标，便于与地区和国家区分。
- 作者汇总优先显示更完整的姓名，仅在地点能唯一对应时合并兼容的地址。展开“署名原文”可逐篇核对。身份或校区有冲突时分开显示，新采集的个人主页单位不覆盖论文署名单位。

## [0.15.0] - 2026-12-29

### English

**Paper Trail now separates author contacts, affiliations and publication dates more accurately across journal sites.** Update the existing userscript and reload article tabs. The new page rule covers the Chinese Journal of Geophysics HTML archive under `html.rhhz.net/dqwlxb/`. No storage migration is required.

#### Improved

- Bilingual journal pages use a single byline and follow numbered affiliations, including separate departments at the same campus. Printed author order, correspondence and personal email are checked separately.
- ScienceDirect uses an unambiguous shared address within an author group and keeps CRediT roles on the paper. Copernicus author dialogs and Annual Reviews notes distinguish correspondence from equal contributions.
- Test the local Zotero connection from a paper without repeating the search or changing the last match. JSON text replies are accepted as well as parsed arrays.
- Both README demos now show the panel in light mode. Your appearance preference is unchanged.

#### Fixed

- Wiley author cards now use personal account links instead of giving every correspondent the entire contact list. Oxford Academic and GeoScienceWorld flyouts must match the printed name and any linked panel ID. Author credits stay with the paper, and a duplicated address no longer adds a second institution.
- Linked equal-contribution notes in Science articles can identify joint first authors. Publication history distinguishes online dates from print or issue dates, including on PNAS and society journal pages. On Wiley, an accepted manuscript can appear online before the version of record; a contact-only envelope no longer implies corresponding authorship.
- Article titles no longer display inline formatting tags. Labeled submission and revision dates are read from collapsed headers. When metadata contains only a year or month, an unambiguous article header can supply the full publication date without adding a visit. Shared contact addresses are not assigned to everyone at an institution.

#### Validation

- The [publisher matrix](https://github.com/pasiooooo/chrome-paperTrail/blob/v0.15.0/docs/publisher-matrix.md) covers 52 article or abstract pages from 26 journals. Three SpringerLink journals returned HTTP 503; five Nature Portfolio journals were deferred.

### 简体中文

**Paper Trail 改进了多种期刊页面上的作者联系方式、单位归属和发表日期识别。** 请原位更新脚本并刷新论文标签页。新增的匹配规则覆盖 `html.rhhz.net/dqwlxb/` 下的《地球物理学报》旧版 HTML 正文，无需迁移存储。

#### 改进

- 双语期刊只取一份署名，按编号关联单位，保留同一校区内的不同院系。作者顺序、通讯身份和个人邮箱分别核对。
- ScienceDirect 识别同一作者组内明确共用的单位，并按论文保留 CRediT 贡献。Copernicus 作者弹窗和 Annual Reviews 脚注可区分通讯作者与同等贡献。
- 论文页可单独测试 Zotero 连接，不重复检索，也不改变上次匹配。兼容 JSON 文本与已解析的数组响应。
- 中英文首页演示图均改为浅色模式，不改变你的外观偏好。

#### 修复

- Wiley 作者卡按个人联系入口归属邮箱，不再把整份通讯名单分给每位通讯作者。Oxford Academic 和 GeoScienceWorld 的弹窗需与署名及已标明的目标 ID 一致。贡献保留在当前论文，重复地址不再新增机构。
- Science 文章可按关联的同等贡献脚注识别共同一作。PNAS 和学会期刊等页面分别读取上线日期与印刷或卷期日期。Wiley 的录用稿首次上线与正式版本上线分开记录；仅用于打开作者卡的信封图标不再单独认作通讯标记。
- 标题不再显示行内排版标签。折叠页头中的收稿和修回日期按标签读取。元数据只有年份或年月时，可按一致且唯一的文章页头日期补全到日，不新增访问。单位共用的联系邮箱不会分配给全体作者。

#### 验证

- [期刊复测矩阵](https://github.com/pasiooooo/chrome-paperTrail/blob/v0.15.0/docs/publisher-matrix.md)覆盖 26 本期刊的 52 篇正文或摘要页。另有 3 本 SpringerLink 期刊返回 HTTP 503，5 本 Nature Portfolio 期刊暂缓。

## [0.14.0] - 2026-12-29

### English

Choose **Export Excel** for a workbook with separate Papers, Authors, Institutions and Visits sheets. Update the existing userscript and reload the panel or library. No new permissions are needed.

#### Improved

- The four sheets use paper and author numbers to keep namesakes, multiple affiliations and corresponding authors distinct. Headers are frozen and filterable.
- CSV keeps the original 18 columns and adds numbered author and institution details. JSON preserves the record array with parsed units alongside the original affiliations. All three exports can contain author emails and private URLs; keep them private.
- All downloads use the local date and 24-hour time, for example `Paper Trail_2026-12-29 1133.xlsx`. Installation identity, history keys and WebDAV filenames are unchanged.

### 简体中文

选择“导出 Excel”，即可得到包含论文、作者、单位和访问记录四张表的工作簿。原位更新脚本并刷新面板或独立论文库即可，无需新增权限。

#### 改进

- 四张工作表通过论文编号和作者序号关联，区分同名作者、多单位和多位通讯作者。表头已冻结，可直接筛选。
- CSV 保留原 18 列，追加带编号的作者和单位明细。JSON 保留原始记录数组，在单位原文之外增加解析后的信息。三种格式都可能包含作者邮箱和私人网址，请妥善保管。
- 下载文件统一使用本地日期和 24 小时制时间，例如 `Paper Trail_2026-12-29 1133.xlsx`。脚本安装身份、历史存储键和 WebDAV 文件名保持不变。

## [0.13.2] - 2026-12-29

### English

The panel and library now show whether Paper Trail can reach Zotero Desktop. Update the existing script and reload open tabs. No new permissions are required.

#### Improved

- Click the Zotero status to see the last check time, retry or get help with local API access. A working connection and an exact paper match are separate: only a match shows the red **Z**.
- With lookup enabled, the library tab checks the connection using Zotero’s built-in item types, without searching personal or group items. On article pages, an ordinary lookup also confirms connectivity. Turning lookup off stops both checks.

### 简体中文

悬浮面板和独立论文库现在会显示 Paper Trail 能否连接本机 Zotero。原位更新脚本并刷新已打开的标签页即可，无需新增权限。

#### 改进

- 点击顶部 Zotero 状态可查看上次检测时间、重试或获取本地 API 排查提示。连接成功与论文匹配分开显示，只有精确匹配才显示红色 **Z**。
- 启用核对后，独立论文库通过 Zotero 内置条目类型检测连接，不检索个人或群组文献。论文页复用当前论文的核对结果判断连接状态。关闭核对会同时停止这两类检查。

## [0.13.1] - 2026-12-29

### English

Paper Trail now reads the **Authors Info & Affiliations** section on Science-family articles, including [this Science Advances example](https://www.science.org/doi/10.1126/sciadv.ady5201). Update the existing script and reload the paper to fill in missing details without deleting your history.

#### Fixed

- The byline now links to the correct contributor panels, including collapsed or late panels. Corresponding authors who share an asterisk are distinguished by their linked footnotes. Email links are read, not opened.
- Author details include available ORCIDs, publisher links, institutions and locations. Different departments on one campus retain their labels. Each author’s contribution stays with the selected paper rather than becoming a job title.

#### Validation

- A replay of the example’s public author markup with substituted names and emails identified the first and fifth authors as corresponding. Four ORCIDs and ten author–affiliation links matched Crossref. The simulated upgrade preserved visit times and preferences.

### 简体中文

Paper Trail 现在能读取 Science 系列论文的 **Authors Info & Affiliations** 资料区，包括[这篇 Science Advances 论文](https://www.science.org/doi/10.1126/sciadv.ady5201)。原位更新脚本并刷新论文页即可补全资料，无需删除历史。

#### 修复

- 按署名链接匹配作者资料，支持折叠和延迟加载的面板。多位通讯作者共用星号时，按各自指向的脚注区分。脚本只读取邮件链接，不会打开它。
- 作者页显示可用的 ORCID、出版社站内链接、单位和地点。同一校区的不同院系名称都会保留。作者贡献只属于所选论文，不会记为职务。

#### 验证

- 使用样例的公开署名结构替换姓名和邮箱后回放，识别出第 1、5 位为通讯作者。4 个 ORCID 和 10 条作者与单位的关联均与 Crossref 一致。模拟升级保留了访问时间和偏好设置。

## [0.13.0] - 2026-12-29

### English

On the [Wiley article](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2021JB023141) that exposed this bug, Paper Trail now shows two authors instead of eight and identifies the first as the corresponding author.

#### Upgrade Notes

Update the existing userscript and reload affected papers. No history reset is needed. Reloading in the same tab on the same local day or opening an author card does not add a visit.

#### Fixed

- Paper Trail reconciles the current article's byline, citation metadata, structured data, footnotes and author cards. The same rules cover common Wiley/Atypon, Taylor & Francis, Springer Nature, PMC and ScienceDirect layouts.
- A card that appears late or opens manually can supply an ORCID, email address, role or affiliation. Masked addresses, conflicting identifiers and ambiguous shared cards do not justify a match. Paper Trail does not follow email links or submit forms.
- A flattened copy of an address no longer creates an extra institution. Departments and research groups retain their labels, and different campus locations remain separate.
- If a late DOI matches a saved paper, its provisional URL record now merges into that paper. The 5,000-paper limit compares visit times across time zones.

#### Validation

- Both ORCIDs on the live Wiley page matched Crossref. An isolated upgrade from the previous release repaired the repeated list and preserved both visits and settings. Other publisher layouts were tested offline.
- 121 Node tests and 14 offline DOM tests passed. Z3 proved 27 properties of abstract models, not the entire userscript. It found counterexamples for choosing the longest list and treating a timestamp as a unique visit.
- On a synthetic four-copy page, median extraction after warm-up went from 16.7 to 12.0 ms. With 500 unchanged records, repeated author-index and institution queries took less than 0.01 ms each on cache hits, versus 1.6 and 31.2 ms before. These timings exclude page loading and rendering.

### 简体中文

在复现问题的 [Wiley 论文](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2021JB023141)上，Paper Trail 现在显示 2 位作者，不再重复显示 8 条，并能识别第一位是通讯作者。

#### 升级说明

原位更新脚本，再刷新受影响的论文页，无需清空历史。同一标签页在本地当天刷新，或打开作者卡片补充资料，都不增加访问次数。

#### 修复

- 综合当前论文的署名、引文元数据、结构化数据、脚注和作者卡片核对归属。Wiley/Atypon、Taylor & Francis、Springer Nature、PMC 和 ScienceDirect 的常见布局共用这些规则。
- 延迟加载或手动打开的卡片可补入 ORCID、邮箱、角色和单位。掩码邮箱、冲突标识和归属不明的共享卡片不作为匹配依据。脚本不会点击邮件链接或提交表单。
- 同一地址去掉分隔符的副本不再生成额外单位。院系和研究组名称会保留，不同校区的地点仍分开记录。
- 延迟出现的 DOI 若命中已有论文，会将临时网址记录合入该论文。超过 5,000 篇时，按实际访问时间比较不同时区的记录。

#### 验证

- Wiley 实页的两位作者 ORCID 均与 Crossref 一致。隔离升级模拟修复了旧版重复名单，并保留两次访问和用户偏好。其他出版社布局使用离线样本验证。
- 121 项 Node 测试和 14 项离线 DOM 测试通过。Z3 证明了抽象模型的 27 项性质，并非整个脚本的形式化证明。另找到两个反例：选最长名单可能重复计人，时间戳相同的访问也可能相互独立。
- 在包含四份重复署名的合成页面上，预热后提取耗时中位数从 16.7 降至 12.0 毫秒。500 条记录不变时，重复查询作者索引和机构的缓存命中耗时均低于 0.01 毫秒，旧版分别为 1.6 和 31.2 毫秒。测量不含页面加载和渲染。

## [0.12.0] - 2026-12-29

### English

Sync reading history between devices through your own private WebDAV folder. Tampermonkey’s built-in Script Sync still handles the script itself, not its stored records.

#### Upgrade Notes

Update the existing script and reload your tabs. WebDAV is **off by default**. Back up each device first. Under **Library → Settings → WebDAV sync**, enter an existing HTTPS folder, username and app password. Confirm **Enable and sync** on one device, then connect the others to the same folder. Allow only the WebDAV host in Tampermonkey.

#### Added

- Merge papers by DOI or matching URL, combine known visits, and sync language, appearance and automatic opening. Deleting papers and clearing history also affect connected devices. The 5,000-paper limit still applies.
- A visible supported page checks after edits and about every five minutes. **Sync now** runs a manual check. **Disconnect** removes this device’s credentials without deleting either history.

#### Privacy and compatibility

- The private folder holds `paper-trail-v1.json` (plain JSON, up to 64 MiB). It may contain author contacts and private URLs. Credentials, Zotero settings and the school icon cache are not in the file. Protect full Tampermonkey backups because they can include credentials.
- Requires HTTPS, Basic authentication, strong ETags and conditional PUT. Tested with a local HTTPS WebDAV server and two simulated script stores, not a hosted account.

### 简体中文

现在可以通过自己的私有 WebDAV 文件夹在设备间同步阅读历史。Tampermonkey 自带的“脚本同步”仍只负责脚本本身，不会自动带走阅读记录。

#### 升级说明

在原脚本中更新并刷新标签页。WebDAV **默认关闭**。请先备份各端记录，在“独立论文库 → 设置 → WebDAV 同步”填写已有的 HTTPS 文件夹、用户名和应用密码。先在一台设备确认“启用并同步”，再让其他设备连接同一目录。只需在 Tampermonkey 中放行该 WebDAV 主机。

#### 新增

- 按 DOI 或匹配网址合并论文和访问时间，同步语言、外观与自动展开。删除论文和清空历史也会同步到其他设备。仍保留最近 5,000 篇。
- 受支持的页面在前台时，修改后自动同步，空闲时约每 5 分钟检查一次。可点“立即同步”手动检查。“断开连接”会移除本机凭据，不删除两端历史。

#### 隐私与兼容性

- 私有目录保存 `paper-trail-v1.json`（明文 JSON，上限 64 MiB），可能包含作者联系方式和私人网址，不含连接凭据、Zotero 设置或校徽缓存。Tampermonkey 完整备份可能包含凭据，请妥善保管。
- 服务需支持 HTTPS、Basic 认证、强 ETag 和条件 PUT。已使用本机 HTTPS WebDAV 服务和两份模拟脚本存储验证，未连接真实网盘账号。

## [0.11.1] - 2026-12-28

### English

Paper Trail no longer changes the width of article pages.

#### Upgrade Notes

Update the existing script and reload open article tabs. The previous sidebar choice is ignored. Your history and automatic-opening preference are unchanged.

#### Removed

- Removed the in-page right sidebar and its layout selector. It could cover fixed content instead of resizing the browser viewport. The resizable floating panel and the separate library tab remain available.

### 简体中文

Paper Trail 不再修改论文网页的宽度。

#### 升级说明

在原脚本中更新并刷新已打开的论文标签页。旧的侧栏选择自动失效，不影响阅读历史和“自动展开”设置。

#### 移除

- 移除网页内右侧栏及展开方式选项。原方案无法缩小浏览器视口，可能遮挡固定布局的正文。保留可调尺寸的悬浮面板和独立论文库标签页。

## [0.11.0] - 2026-12-28

### English

Read a paper beside your history in a right sidebar, or keep a floating panel and resize it for the page.

#### Upgrade Notes

Update the existing script and reload open article tabs. **Open automatically** is on by default. Turn it off in Settings if you prefer to open the panel yourself. The default layout is **Floating panel**. No new permissions or history migration are required.

#### Added

- Choose **Panel layout → Right sidebar** for a full-height panel. Drag its left edge to change the width. The sidebar makes room for the article on wide pages and overlays it on narrow screens.
- Drag the river icon to move it together with the Zotero link. Resize the floating panel from its top, left edge or upper-left corner. Reloading resets size and position but keeps layout and automatic-opening preferences.

#### Improved

- A pin and a tinted background distinguish the current paper. The four filters now align in one row or a two-column grid depending on the panel width.
- **Locations** separates cities, states and regions, and countries. City entries also include localities stored alongside a state or province. Australia has a built-in vector flag. Missing artwork no longer falls back to letters such as **AU**.

#### Compatibility

This is an in-page sidebar, not a native Chrome panel. Fixed-width elements on some sites may overlap it. Close the sidebar or switch layouts to restore the page width.

### 简体中文

阅读论文时，可把记录停靠在网页右侧，也可继续用悬浮面板并自由调整尺寸。

#### 升级说明

在原脚本中更新，刷新已打开的论文标签页。**自动展开默认开启**，喜欢手动打开时可在设置中关闭。默认仍使用**悬浮面板**。无需新增权限或迁移历史记录。

#### 新增

- 选择“面板展开方式 → 右侧边栏”，面板将贴右全高显示，拖动左边缘可调整宽度。宽屏为正文留出空间，窄屏覆盖显示。
- 拖动河流图标可移动位置，Zotero 图标随之移动。拖动悬浮面板的上边缘、左边缘或左上角可调整大小。刷新网页后恢复默认尺寸和位置，保留面板展开方式及自动展开设置。

#### 改进

- 用图钉和独立底色突出当前论文。四个筛选项随面板宽度自动排成一行或两列，署名筛选不再单独挤到右下角。
- “地点”按城市、省州与地区、国家分组，补入与州省信息分开保存的城市。澳大利亚使用内置矢量国旗，缺少图案时不再显示 **AU** 等字母。

#### 兼容性

侧栏嵌在网页内，并非 Chrome 原生侧栏。部分网站的固定宽度元素可能仍被遮挡，关闭侧栏或切换展开方式即可恢复网页宽度。

## [0.10.0] - 2026-12-28

### English

See whether the current paper is already in Zotero and jump straight to the matching item.

#### Upgrade Notes

Back up your history, update the existing **Paper Trail** script and reload article tabs. Allow the new `127.0.0.1` connection if prompted. Keep Zotero Desktop running with the local API enabled under **Settings → Advanced**. Existing records and preferences stay in place.

#### Added

- A red **Z** beside the river icon and the pinned title opens the matching Zotero item. The lookup prefers an exact DOI and can also match a normalized page URL. No icon appears for an unconfirmed match.
- **Settings → Zotero lookup** checks My Library by default. Include groups, turn checks off or use **Check now** after saving a paper. The status distinguishes a missing match from an incomplete search, disabled API or connection failure.

#### Privacy and validation

- Read-only checks use the desktop API, not the Zotero cloud. No reading-list scan, API key or Zotero item key in history or exports. Only clicking the link opens Zotero.
- A synthetic DOI verified the local API’s empty response. Positive matches, group links and upgrades used simulated data, not a real personal item or Tampermonkey installation.

### 简体中文

在论文网页上查看是否已存入 Zotero，点击图标即可定位到匹配条目。

#### 升级说明

先备份记录，在 **Paper Trail** 原条目中更新并刷新论文标签页。如有提示，请允许新增的 `127.0.0.1` 本机连接。保持 Zotero 桌面端运行，在其“设置 → 高级”中启用本地 API。原有记录和偏好保留。

#### 新增

- 河流图标与置顶题名旁的红色 **Z** 可打开对应 Zotero 条目。优先精确匹配 DOI，也支持规范化网址。未确认匹配时不显示图标。
- “设置 → Zotero 核对”默认检查个人库。可以加入群组库、关闭核对，或在刚收藏后点“立即核对”。状态会区分未找到精确匹配、核对未完成、本地 API 未开启和连接失败。

#### 隐私与验证

- 只读访问本机接口，不访问 Zotero 云端，不扫描阅读清单，无需 API 密钥。历史与导出不保存 Zotero 条目标识。只有点击链接时才会唤起 Zotero。
- 使用虚构 DOI 验证了本机接口的空结果。匹配成功、群组跳转和升级使用模拟数据验证，未操作真实个人条目，也未实际安装或升级 Tampermonkey 脚本。

## [0.9.0] - 2026-12-28

### English

Paper Trail now has a full library workspace, stricter academic-page activation and faster no-op synchronization.

#### Upgrade Notes

Export and back up first. Update the original **Paper Reading Tracker** entry to **Paper Trail**, then reload open tabs. If offered a new installation, use the original editor instead. The namespace and storage keys are unchanged. Review the updated site rules if prompted.

#### Improved

- The expand button next to the gear opens the library in a separate tab. Browse papers, repeat visits, scholars, institutions, locations, journals, publishers and settings from the sidebar. Press `Ctrl+K` to search.
- The library loads a static text document from GitHub and renders locally. No paper or search information is placed in the URL. Opening the library is not a paper visit.
- Academic institution aliases include named campuses and common university families. University Park stays a place name. Australian compact addresses keep Crawley and split state, country and postal code correctly. Tongji University and Hong Kong Polytechnic University have local icon fallbacks.
- Non-current publication timelines stay collapsed by default. Received-to-accepted and publication dates remain visible; the full milestone gaps open independently from visit history.
- URL and metadata checks limit collection to academic pages. Unchanged tabs skip redundant parsing and history reads. Live updates and checks for late metadata remain enabled.

#### Validation

- Chromium layout checks with synthetic records covered 1440, 1050, 768 and 390 CSS pixels. The tests simulated Tampermonkey storage, not an actual userscript-manager upgrade.

### 简体中文

Paper Trail 现在有完整论文库、学术页面准入规则和更快的无变化同步。

#### 升级说明

先导出记录并备份。在 **Paper Reading Tracker** 原条目中更新为 **Paper Trail**，刷新已打开的标签页。若提示新装，请改在原条目编辑器中覆盖。原命名空间和存储键不变，若提示站点权限变化，请核对新的网址规则。

#### 改进

- 点击齿轮旁的最大化按钮，在新标签页打开论文库。侧栏直达全部论文、多次打开、学者、单位、地点、期刊、出版社和设置。按 `Ctrl+K` 搜索。
- 论文库加载 GitHub 的静态文本页，在本机渲染。网址不包含论文或搜索信息，打开论文库不计入阅读次数。
- 增加带校区名称的常见高校对照。University Park 保留为地名；澳大利亚紧凑地址会正确拆分 Crawley、州、国家和邮编；同济大学和香港理工大学提供本地校徽兜底。
- 非当前论文的投稿时间线默认折叠，收稿到接受和发布时间仍直接可见；完整阶段间隔与最近打开记录分开展开。
- 按网址和元数据筛选学术页面。内容未变时跳过重复解析和历史重读，保留跨标签实时更新和迟到资料复查。

#### 验证

- 使用合成记录在 Chromium 中核对了 1440、1050、768 和 390 CSS 像素布局。测试模拟了 Tampermonkey 存储，未在真实脚本管理器中升级。

## [0.8.0] - 2026-12-28

### English

Return to a paper to correct stale dates and metadata without deleting the record or losing its visit history.

#### Upgrade Notes

Update **Paper Reading Tracker** in place and reload open tabs once. Existing records and settings are retained. No new permissions are required. Only papers you revisit are rechecked.

#### Improved

- The current paper is compared with the saved record when you return to its tab. Complete dates can replace wrong dates. An incomplete date or a collapsed byline will not erase more complete information.
- Open **Settings** from the panel gear or Tampermonkey. The script menu now contains only **View saved papers** and **Settings**.
- Blue `†` and green `*` identify first and corresponding authors. The panel, filters and CSV include co-first and co-corresponding authors when the publisher provides clear evidence. Hover for the full role.
- Institution pages show available website links, locations, scholars and papers. Location pages link to local institutions and scholars. Long lists load in batches.

#### Privacy

When online icons are enabled, visible schools can trigger the existing anonymous school-name lookup with ROR and website-domain lookup with Google, including on location pages. Disable new lookups in **Settings**.

### 简体中文

切回论文页即可纠正旧日期和资料，不必删除记录，也不会丢失访问历史。

#### 升级说明

原位更新 **Paper Reading Tracker**，刷新已打开的标签页一次。保留历史和设置，不新增权限。只复查你重新访问的论文。

#### 改进

- 切回标签页时自动比对当前论文与已存记录。完整日期可以替换旧错值，残缺日期或折叠的署名不会清除更完整的资料。
- 点击面板齿轮或从 Tampermonkey 进入“设置”。脚本菜单只保留“查看已记录论文”和“设置”。
- 蓝底 `†` 表示第一作者，绿底 `*` 表示通讯作者。出版方提供明确证据时，面板、筛选和 CSV 均包含共同一作和共同通讯。悬停可看完整角色。
- 单位页展示可用的官网链接、所在地、学者及论文。地点页可进入当地单位和学者资料。长名单分批显示。

#### 隐私

开启在线校徽时，学校进入可见区域即可触发现有匿名查询，地点页也适用。仅向 ROR 查询学校名，向 Google 查询官网域名对应的图标。可在“设置”关闭新查询。

## [0.7.0] - 2026-12-28

### English

See how long a paper took to reach acceptance and revisit your reading history on two separate timelines.

#### Improved

- Recognized city and region abbreviations expand to full names. Cities, regions, countries and universities follow the interface language. Local aliases and labels from existing ROR icon lookups are used when available. Unmatched names stay in the original language.
- The publication timeline shows days between stages and highlights **Received to accepted**. Sort by **Time to acceptance** in either direction. Same-day acceptance is zero. Incomplete or invalid intervals sort last. A general publication date stays separate from online and version-of-record dates.
- The clock shows a numeric open count. Expand **Last opened** to see aligned local ISO times, newest first. Earlier records keep their actual count even if some timestamps are unavailable.
- CSV adds **Received to accepted (days)** as the last column. Unknown durations are blank.

#### Upgrade Notes

Update **Paper Reading Tracker** in place and reload open tabs once. Records, saved links and preferences are retained. There are no new permissions or separate translation requests.

### 简体中文

发表时间线展示论文从收稿到接受用了多久，访问时间线展示你何时打开过这篇论文。

#### 改进

- 能识别的城市和地区缩写自动展开为全称。城市、地区、国家和大学名称跟随界面语言。优先使用本地对照，复用已有 ROR 校徽查询返回的校名，缺少可靠译名时保留原文。
- 发表时间线标出各阶段间隔，突出**收稿到接受**的总天数，支持升序和降序排列。当天接受记为 0 天，日期不全或无效时排在最后。已有在线发表或正式版本日期时，常规发布日期单独展示。
- 时钟旁只显示打开次数的数字。展开“最近打开”后，所有已知时刻按本地 ISO 格式从新到旧对齐。旧记录即使缺少部分时间戳，也保留实际次数。
- CSV 末尾新增“收稿到接受天数”，未知时留空。

#### 升级说明

原位更新 **Paper Reading Tracker**，刷新已打开的标签页一次。保留记录、链接和偏好，不新增权限，也不单独请求翻译。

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
