# Paper Trail

<img align="right" src="../assets/icon.svg" width="76" alt="">

[English](../README.md) · **简体中文**

**把你在不同网站打开过的论文记在本地，按 DOI 去重，方便随时找回。**

`Tampermonkey 5.0+` · `Google Chrome` · [最新发布](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[安装 Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [快速上手](#快速上手) · [使用指南](usage.zh-CN.md) · [更新日志](../CHANGELOG.md)

![浅色模式下的 Paper Trail 悬浮面板，显示筛选栏、置顶论文、发表时间线和红色 Zotero 链接](demo/panel-zh.png)

*浅色模式演示，使用虚构论文和模拟的 Zotero 匹配结果。*

## 安装

1. 在 Chrome 中安装 [Tampermonkey](https://www.tampermonkey.net/)，并允许它运行用户脚本。
2. 首次安装点击上方“安装 Paper Trail”，确认 **Paper Trail**。升级时请先导出记录，即使旧版名称不同，也要更新原条目。若管理器提示另装一份，请取消，改在原脚本编辑器中覆盖更新。
3. 如果 Chrome 直接下载了文件，请用文本编辑器打开 `paperTrail.user.js`，将完整内容粘贴到原脚本或新建的 Tampermonkey 脚本中，保存后刷新论文标签页。不要同时安装两份。

## 快速上手

1. 打开论文或支持的 ScienceDirect 图书章节。完成网站验证后，脚本记录访问并默认自动展开面板。缺少日期时，脚本可能自动展开一次文章信息区的 **Show more**。
2. 点击 Orbit Phase 轨道图标可收起或展开面板，拖动可换位置。默认显示开放轨道，首次记录的论文会显示火花。带图钉和底色的“当前论文”就是本标签页正在看的文章。点击题名打开 DOI 或原网页，展开“最近打开”查看访问时间。
3. 默认只展开当前论文的发表时间线。折叠后仍显示已知的收稿到接受时长和发布日期。可按时长、打开时间、打开次数或期刊排序。蓝底 `†` 表示第一作者，绿底 `*` 表示通讯作者，`†*` 表示兼任。
4. 点击期刊、出版社或作者可浏览相关论文，打开出版社的作者卡片可补充[作者资料](usage.zh-CN.md#作者资料)。访问 ResearchGate、Google Scholar 或 ORCID 个人主页后，即使还没记录过这位学者的论文，也能在本机的**独立论文库 → 学者**中找到主页。作者页和论文页一样，向下滚动收起面板，回到顶部恢复。
5. 从面板上边缘、左边缘或无标记的左上角拖动可调整大小。刷新后恢复默认尺寸和图标位置。若不希望面板遮挡正文，点**齿轮**关闭“自动展开”，用**最大化按钮**打开[独立论文库](usage.zh-CN.md#独立论文库)。在库页按 `Ctrl+K` 搜索。
6. **Zotero**：保持 Zotero 桌面端运行并开启本地 API。闭合轨道和中心勾选表示已匹配。点击顶部红色 **Z** 或按住 `Shift` 单击轨道图标，即可打开对应条目。完整连接状态在齿轮设置中查看。选择“导出 → Zotero”，确认后可批量创建尚未入库的论文。
7. **跨设备阅读**：Tampermonkey 的“脚本同步”不包含阅读数据。如需[WebDAV 同步](usage.zh-CN.md#webdav-同步)，请先备份各端记录，再在每台设备的“独立论文库 → 设置”中连接同一个私有 HTTPS 文件夹。删除和清空也会同步。
8. **[导出阅读历史](usage.zh-CN.md#导出)**：点击左下角的托盘箭头，选择 **Excel**、**CSV** 或 **JSON**。Excel 分为论文、作者、单位和访问记录四张表，CSV 每篇论文一行，JSON 保留原始字段和解析后的单位信息。
9. **删除论文**：勾选题名右侧的复选框，或点击底栏的虚线方框全选当前结果。点击右下角垃圾桶，核对题名或篇数后确认删除。如需保留副本，请先导出。

请在原条目中更新脚本并刷新已打开的标签页。Tampermonkey 可能会提示新增本机连接权限，用于只读核对。只有选择“导出 → Zotero”并确认后，脚本才会申请本机写入授权；不访问 Zotero 云端，也不需要 API 密钥。重访论文页可纠正旧日期和资料，无需删除记录。

同一标签页当天刷新不会增加打开次数。新标签页打开或本地跨日后首次刷新会增加一次访问，不会新增一篇论文。没有 DOI 时按规范化网址匹配。Chrome 内置 PDF 阅读器可能无法提供论文信息。

最多在本地保存 5,000 篇论文。只有主动开启 WebDAV 后才会上传阅读历史。同步文件和三种导出文件都可能含作者联系方式和私人网址，请妥善保管。在线校徽默认开启。学校出现在可见区域时，脚本会按需向 ROR 查询学校名，再将官网域名发送给 Google 站点图标服务。ROR 还可提供官网和中英文校名，成功图标缓存 90 天。可在“设置”中关闭查询。

[权限与存储](usage.zh-CN.md#隐私与存储) · [脚本源码](../paperTrail.user.js) · [开发与发布](release-notes.md#开发与发布) · [反馈问题](https://github.com/pasiooooo/chrome-paperTrail/issues)
