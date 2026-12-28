# Paper Trail

<img align="right" src="../assets/icon.svg" width="76" alt="">

[English](../README.md) · **简体中文**

**把你在不同网站打开过的论文记在本地，按 DOI 去重，方便随时找回。**

`Tampermonkey 5.0+` · `Google Chrome` · [最新发布](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[安装 Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [快速上手](#快速上手) · [使用指南](usage.zh-CN.md) · [更新日志](../CHANGELOG.md)

![中文记录面板，展示排序、分组、可点击的题名、期刊和打开时间](demo/panel-zh.png)

*图为旧版面板，使用虚构论文演示。新版的语言和外观设置都在 Tampermonkey 菜单内，不在面板中。*

## 安装

1. 在 Chrome 中安装 [Tampermonkey](https://www.tampermonkey.net/)，并允许它运行用户脚本。
2. 点击上方“安装 Paper Trail”，在 Tampermonkey 中确认 **Paper Reading Tracker**。保留这个原始脚本名，是为了让老用户能直接覆盖更新。
3. 如果 Chrome 直接下载了文件，请用文本编辑器打开 `paperTrail.user.js`，将完整内容粘贴到原脚本或新建的 Tampermonkey 脚本中，保存后刷新论文标签页。不要同时安装两份。

## 快速上手

1. 打开论文或支持的 ScienceDirect 图书章节。完成网站验证后，查看“已记录”提示。缺少日期时，脚本可能自动展开一次文章信息区的 **Show more**。
2. 点击右下角的蓝色河流图标。每个标签页会把正在看的论文单独置顶。点击题名打开 DOI 或原网页。时钟旁的数字是打开次数，展开“最近打开”可按本地 ISO 时间查看历次访问。
3. 在发表时间线上查看各阶段间隔和**收稿到接受**的总天数。可按收稿到接受、打开时间、打开次数或期刊排序，按发布年份、期刊、出版社或作者分组，也可筛选第一作者、通讯作者或一作兼通讯。
4. 点击期刊、出版社或作者，查看历史中的相关论文。[作者页](usage.zh-CN.md#作者资料)可继续查看单位和地点。能识别的城市和地区缩写会显示为全称，地名、国家和大学有可靠译名时随界面语言切换。鼠标停在姓名旁的平台图标上可查看作者标识。在匹配的 Scopus 个人主页打开面板，会直接显示对应作者。
5. 打开 Tampermonkey 的 **Paper Reading Tracker** 菜单设置“外观”和“语言”。两者默认都跟随浏览器，也可指定浅色、深色、简体中文或 English。“在线校徽”开关也在这里。面板保留 CSV 和 JSON 导出。

请在 **Paper Reading Tracker** 原条目中更新，刷新已打开的标签页一次。已有历史和偏好会保留。[权限与缓存](usage.zh-CN.md#隐私与存储)

同一标签页当天刷新不会增加打开次数。新标签页打开或本地跨日后首次刷新会增加一次访问，不会新增一篇论文。没有 DOI 时按规范化网址匹配。Chrome 内置 PDF 阅读器可能无法提供论文信息。

最多在本地保存 5,000 篇论文，不上传阅读清单。在线校徽默认开启，打开相关详情时按需向 ROR 查询学校名，再将官网域名发送给 Google 站点图标服务，成功图标缓存 90 天。脚本可复用同一次 ROR 查询返回的中英文校名，不另外请求翻译。可在脚本菜单关闭查询。JSON 可能含作者联系方式和来源网址，请妥善保管。

[权限与存储](usage.zh-CN.md#隐私与存储) · [脚本源码](../paperTrail.user.js) · [开发与发布](release-notes.md#开发与发布) · [反馈问题](https://github.com/pasiooooo/chrome-paperTrail/issues)
