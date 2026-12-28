# Paper Trail

<img align="right" src="../assets/icon.svg" width="76" alt="">

[English](../README.md) · **简体中文**

**把你在不同网站打开过的论文记在本地，按 DOI 去重，方便随时找回。**

`Tampermonkey 5.0+` · `Google Chrome` · [最新发布](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[安装 Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [快速上手](#快速上手) · [使用指南](usage.zh-CN.md) · [更新日志](../CHANGELOG.md)

![中文记录面板，展示两篇论文的作者、日期、DOI 链接和打开次数](demo/panel-zh.png)

*面板中的两篇论文均为虚构示例。切换语言无需刷新网页。*

## 安装

1. 在 Chrome 中安装 [Tampermonkey](https://www.tampermonkey.net/)，并允许它运行用户脚本。
2. 点击上方“安装 Paper Trail”，在 Tampermonkey 中确认 **Paper Reading Tracker**。保留这个原始脚本名，是为了让老用户能直接覆盖更新。
3. 如果 Chrome 直接下载了文件，请用文本编辑器打开 `paperTrail.user.js`，将完整内容粘贴到原脚本或新建的 Tampermonkey 脚本中，保存后刷新论文标签页。不要同时安装两份。

## 快速上手

1. 打开出版社的论文网页。如果出现人机验证，请先完成验证，再查看“已记录”提示。
2. 点击右下角蓝色的文稿时钟图标，按标题找到论文，点击 DOI 或已保存的网址即可重新打开。
3. 在面板顶部选择 **语言 → 跟随浏览器**、**简体中文** 或 **English**。默认情况下，浏览器首选语言是中文时显示简体中文，其他语言显示英文。
4. 点击“导出 CSV”可用表格查看；点击“导出 JSON”可保存完整记录。

同一标签页当天刷新不会增加打开次数。新标签页打开或本地跨日后首次刷新会增加一次访问，不会新增一篇论文。没有 DOI 时按规范化网址匹配。Chrome 内置 PDF 阅读器可能无法提供论文信息。

Paper Trail 在顶层 HTTP(S) 网页中运行，最多在本地保存 5,000 条记录，不上传阅读清单。网页脚本可能读取面板中显示的记录，请只在可信网站打开面板。

[权限与存储](usage.zh-CN.md#隐私与存储) · [脚本源码](../paperTrail.user.js) · [开发与发布](release-notes.md#开发与发布) · [反馈问题](https://github.com/pasiooooo/chrome-paperTrail/issues)
