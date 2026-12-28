# Paper Trail

<img align="right" src="../assets/icon.svg" width="76" alt="">

[English](../README.md) · **简体中文**

**把你在不同网站打开过的论文记在本地，按 DOI 去重，方便随时找回。**

`Tampermonkey 5.0+` · `Google Chrome` · [最新发布](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[安装 Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [快速上手](#快速上手) · [使用指南](usage.zh-CN.md) · [更新日志](../CHANGELOG.md)

![悬浮面板中的对齐筛选栏、高亮置顶的当前论文和红色 Zotero 条目链接](demo/panel-zh.png)

*深色模式演示，使用虚构论文和模拟的 Zotero 匹配结果。*

## 安装

1. 在 Chrome 中安装 [Tampermonkey](https://www.tampermonkey.net/)，并允许它运行用户脚本。
2. 首次安装点击上方“安装 Paper Trail”，确认 **Paper Trail**。从 **Paper Reading Tracker** 升级时，请先导出记录，更新原条目。若管理器提示另装一份，请取消，改在原脚本编辑器中覆盖更新。
3. 如果 Chrome 直接下载了文件，请用文本编辑器打开 `paperTrail.user.js`，将完整内容粘贴到原脚本或新建的 Tampermonkey 脚本中，保存后刷新论文标签页。不要同时安装两份。

## 快速上手

1. 打开论文或支持的 ScienceDirect 图书章节。完成网站验证后，脚本记录访问并默认自动展开面板。缺少日期时，脚本可能自动展开一次文章信息区的 **Show more**。
2. 带图钉和底色的“当前论文”就是本标签页正在看的文章。点击题名打开 DOI 或原网页，展开“最近打开”查看访问时间。点击河流图标可收起或重新展开面板，拖动它可更换位置。
3. 默认只展开当前论文的发表时间线。折叠后仍显示已知的收稿到接受时长和发布日期。可按时长、打开时间、打开次数或期刊排序。蓝底 `†` 表示第一作者，绿底 `*` 表示通讯作者，`†*` 表示兼任。
4. 点击期刊、出版社或作者查看历史中的相关论文。[作者页](usage.zh-CN.md#作者资料)可继续访问个人主页、单位和地点。单位页显示官网、所在地和已记录学者；地点页显示当地单位和学者。有可靠译名时，校名和地名跟随界面语言。
5. 拖动悬浮面板左上角可调整大小，刷新后恢复默认尺寸和图标位置。若不希望面板遮挡正文，点**齿轮**关闭“自动展开”，需要时用**最大化按钮**在新标签页打开[独立论文库](usage.zh-CN.md#独立论文库)。在库页按 `Ctrl+K` 搜索。
6. **这篇论文存进 Zotero 了吗？** 保持 Zotero 桌面端运行，在其“设置 → 高级”中启用本地 API。匹配成功后，河流图标和置顶题名旁会出现红色 **Z**，点击即可在 Zotero 中选中对应条目。[Zotero 核对](usage.zh-CN.md#zotero-核对)默认只在个人库中查当前论文，可点齿轮加入群组库、立即核对或关闭。
7. **跨设备阅读**：Tampermonkey 的“脚本同步”不包含阅读数据。如需[WebDAV 同步](usage.zh-CN.md#webdav-同步)，请先备份各端记录，再在每台设备的“独立论文库 → 设置”中连接同一个私有 HTTPS 文件夹。删除和清空也会同步。

请在原条目中更新脚本并刷新已打开的标签页。Tampermonkey 可能会提示新增本机连接权限，用于只读核对，无需访问 Zotero 云端或填写 API 密钥。重访论文页可纠正旧日期和资料，无需删除记录。

同一标签页当天刷新不会增加打开次数。新标签页打开或本地跨日后首次刷新会增加一次访问，不会新增一篇论文。没有 DOI 时按规范化网址匹配。Chrome 内置 PDF 阅读器可能无法提供论文信息。

最多在本地保存 5,000 篇论文。只有主动开启 WebDAV 后才会上传阅读历史。同步文件和 JSON 导出可能含作者联系方式和私人网址，请妥善保管。在线校徽默认开启。学校出现在可见区域时，脚本会按需向 ROR 查询学校名，再将官网域名发送给 Google 站点图标服务。ROR 还可提供官网和中英文校名，成功图标缓存 90 天。可在“设置”中关闭查询。

[权限与存储](usage.zh-CN.md#隐私与存储) · [脚本源码](../paperTrail.user.js) · [开发与发布](release-notes.md#开发与发布) · [反馈问题](https://github.com/pasiooooo/chrome-paperTrail/issues)
