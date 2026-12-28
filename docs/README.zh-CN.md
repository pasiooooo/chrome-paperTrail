# Paper Trail

[English](../README.md)

用 Chrome 浏览论文时，Paper Trail 会自动在本地记录你打开过的论文。它是一个 Tampermonkey 用户脚本，在不同网站打开同一 DOI 的论文，列表里仍然只有一条。

**开发版：0.1.5** · [从 main 安装](https://raw.githubusercontent.com/pasiooooo/chrome-paperTrail/main/paperTrail.user.js) · [查看源码](../paperTrail.user.js) · [使用指南](usage.zh-CN.md) · [更新记录](../CHANGELOG.md)

## 快速上手

1. 安装 [Tampermonkey](https://www.tampermonkey.net/)，在 Chrome 中允许它运行用户脚本。
2. 点击上面的安装链接，确认安装 **Paper Reading Tracker**。如果浏览器只显示源码，在 Tampermonkey 中新建脚本，粘贴完整源码并保存。无需构建，也没有单独的正式发布包。
3. 重新加载论文页面。如果网站要求人机验证，请先完成验证。看到“已记录”提示后，点击右下角 **📚**，查看标题、作者、日期、DOI 或网页链接和打开次数。面板界面为简体中文。
4. 当天在同一标签页刷新，打开次数应保持不变。点击“导出 CSV”可用表格查看，点击“导出 JSON”可保存完整记录。

![Paper Trail 记录面板，展示两篇虚构论文的三类日期、DOI 链接和导出按钮](demo/panel.png)

## 记录范围

- **统计打开次数，不判断是否读完。** 在新标签页打开相同 DOI，次数增加，论文不重复。没有 DOI 时按规范化网页链接去重。
- **只记录能提取的信息。** 缺失日期留空。脚本不解析 Chrome 内置 PDF 阅读器中的文件，也不会绕过人机验证。
- **本地保存。** 脚本在顶层 HTTP(S) 页面运行，最多保留 5,000 条记录，不上传阅读清单。面板中的记录会出现在网页 DOM 中，请只在可信网站打开面板。[权限和限制](usage.zh-CN.md#隐私与存储)

## 参与开发

脚本源码即安装文件。在干净的仓库副本中，用 Node.js 24 或更高版本运行 `node --check paperTrail.user.js`、`node --test` 和 `node scripts/check-public.mjs`。无需安装 npm 依赖。测试使用合成页面，不能替代 Tampermonkey 实机验证。

[脚本提交历史](https://github.com/pasiooooo/chrome-paperTrail/commits/main/paperTrail.user.js)按开发顺序还原了使用 Git 之前的各次修改。这些开发快照不是 GitHub 正式发布版。
