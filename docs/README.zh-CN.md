# Paper Trail

<img align="right" src="../assets/icon.svg" width="76" alt="">

[English](../README.md) · **简体中文**

**把你在不同网站打开过的论文记在本地，按 DOI 去重，方便随时找回。**

`Tampermonkey 5.0+` · `Google Chrome` · [最新发布](https://github.com/pasiooooo/chrome-paperTrail/releases/latest)

**[安装 Paper Trail](https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js)** · [快速上手](#快速上手) · [使用指南](usage.zh-CN.md) · [更新日志](../CHANGELOG.md)

![中文记录面板，展示排序、分组、可点击的题名、期刊和打开时间](demo/panel-zh.png)

*图为旧版面板，使用虚构论文演示。新版还会置顶当前论文，标注作者角色，期刊和出版社也可以点击。*

## 安装

1. 在 Chrome 中安装 [Tampermonkey](https://www.tampermonkey.net/)，并允许它运行用户脚本。
2. 点击上方“安装 Paper Trail”，在 Tampermonkey 中确认 **Paper Reading Tracker**。保留这个原始脚本名，是为了让老用户能直接覆盖更新。
3. 如果 Chrome 直接下载了文件，请用文本编辑器打开 `paperTrail.user.js`，将完整内容粘贴到原脚本或新建的 Tampermonkey 脚本中，保存后刷新论文标签页。不要同时安装两份。

## 快速上手

1. 打开出版社的论文网页。如果出现人机验证，请先完成验证，再查看“已记录”提示。
2. 点击右下角的蓝色河流图标。每个标签页会把正在看的论文单独置顶。点击题名打开 DOI 或原网页，展开“最近打开”可查看已知访问时间。
3. 按打开时间、打开次数或期刊排序，按发布年份、期刊、出版社或作者分组。还可以筛选第一作者、通讯作者或一作兼通讯。
4. 点击**期刊或出版社**，查看你读过的相关论文。来源提供网址时，可另开网站。点击署名可查看[严格匹配的作者资料](usage.zh-CN.md#作者资料)。逐级返回会恢复原来的列表位置。
5. 新增记录、补全资料或确认删除后，其他已打开的标签页会自动同步。“语言”默认跟随浏览器，也可选“简体中文”或“English”。CSV 适合表格查看，JSON 保留完整记录。

升级时如有提示，请确认新增的 `GM_addValueChangeListener` 权限，并把原来打开的标签页刷新一次。[哪些数据会同步](usage.zh-CN.md#整理记录)

同一标签页当天刷新不会增加打开次数。新标签页打开或本地跨日后首次刷新会增加一次访问，不会新增一篇论文。没有 DOI 时按规范化网址匹配。Chrome 内置 PDF 阅读器可能无法提供论文信息。

Paper Trail 在顶层 HTTP(S) 页面运行，最多在本地保存 5,000 篇论文，不上传阅读清单，不在后台爬取主页。JSON 可能含有作者联系方式、打开时间和来源网址，请妥善保管。

[权限与存储](usage.zh-CN.md#隐私与存储) · [脚本源码](../paperTrail.user.js) · [开发与发布](release-notes.md#开发与发布) · [反馈问题](https://github.com/pasiooooo/chrome-paperTrail/issues)
