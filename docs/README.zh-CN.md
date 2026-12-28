# Paper Trail

<img align="right" src="../assets/icon.svg" width="76" alt="">

[English](../README.md) · **简体中文**

**把你在不同网站打开过的论文记在本地，按 DOI 去重，方便随时找回。**

`Tampermonkey 5.0+` · `Google Chrome` · [最新发布](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[安装 Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [快速上手](#快速上手) · [使用指南](usage.zh-CN.md) · [更新日志](../CHANGELOG.md)

![中文记录面板，展示排序、分组、可点击的题名、期刊和打开时间](demo/panel-zh.png)

*图为旧版面板，使用虚构论文演示。新版面板增加了设置齿轮，作者角色改用上标符号。*

## 安装

1. 在 Chrome 中安装 [Tampermonkey](https://www.tampermonkey.net/)，并允许它运行用户脚本。
2. 点击上方“安装 Paper Trail”，在 Tampermonkey 中确认 **Paper Reading Tracker**。保留这个原始脚本名，是为了让老用户能直接覆盖更新。
3. 如果 Chrome 直接下载了文件，请用文本编辑器打开 `paperTrail.user.js`，将完整内容粘贴到原脚本或新建的 Tampermonkey 脚本中，保存后刷新论文标签页。不要同时安装两份。

## 快速上手

1. 打开论文或支持的 ScienceDirect 图书章节。完成网站验证后，查看“已记录”提示。缺少日期时，脚本可能自动展开一次文章信息区的 **Show more**。
2. 点击右下角的蓝色河流图标。每个标签页会把正在看的论文单独置顶。点击题名打开 DOI 或原网页。时钟旁的数字是打开次数，展开“最近打开”可按本地 ISO 时间查看历次访问。
3. 在发表时间线上查看各阶段间隔，可按收稿到接受、打开时间、打开次数或期刊排序，按年份、期刊、出版社或作者分组。蓝底 `†` 表示第一作者，绿底 `*` 表示通讯作者，`†*` 表示兼任。筛选包含共同一作和共同通讯。
4. 点击期刊、出版社或作者查看历史中的相关论文。[作者页](usage.zh-CN.md#作者资料)可继续访问个人主页、单位和地点。单位页显示官网、所在地和已记录学者；地点页显示当地单位和学者。有可靠译名时，校名和地名跟随界面语言。
5. 点击面板右上角齿轮，或在 Tampermonkey 的 **Paper Reading Tracker** 菜单选择“设置”，统一调整外观、语言和在线校徽。外观和语言默认跟随浏览器。论文列表保留 CSV 和 JSON 导出。

请在 **Paper Reading Tracker** 原条目中更新，刷新已打开的标签页一次。重访论文页可纠正旧日期和资料，无需删除记录。已有历史和偏好会保留。[权限与缓存](usage.zh-CN.md#隐私与存储)

同一标签页当天刷新不会增加打开次数。新标签页打开或本地跨日后首次刷新会增加一次访问，不会新增一篇论文。没有 DOI 时按规范化网址匹配。Chrome 内置 PDF 阅读器可能无法提供论文信息。

最多在本地保存 5,000 篇论文，不上传阅读清单。在线校徽默认开启。学校出现在可见区域时，脚本会按需向 ROR 查询学校名，再将官网域名发送给 Google 站点图标服务。ROR 还可提供官网和中英文校名，成功图标缓存 90 天。可在“设置”中关闭查询。JSON 可能含作者联系方式和来源网址，请妥善保管。

[权限与存储](usage.zh-CN.md#隐私与存储) · [脚本源码](../paperTrail.user.js) · [开发与发布](release-notes.md#开发与发布) · [反馈问题](https://github.com/pasiooooo/chrome-paperTrail/issues)
