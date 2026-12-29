# Development and releases

**English** · [简体中文](#开发与发布) · [Changelog](../CHANGELOG.md)

`paperTrail.user.js` is the entire installable file. Use Node.js 24 or later; no install or build step is needed. The README lists the **host** compatibility target. Keep `releases/latest/download/paperTrail.user.js` stable across versions.

1. Change `@version` for each release. Keep `@name` as **Paper Trail**, `@namespace` and the history key stable. Add a dated section below `## [Unreleased]` with a tag link, `### English` and `### 简体中文`. Preview with `node scripts/release-notes.mjs vX.Y.Z`.
2. Run `node --check paperTrail.user.js`, `node --test`, `node scripts/check-public.mjs` and `git diff --check`. The tests use simulated pages and Tampermonkey APIs. Check both languages, upgrade an existing installation and export sample records in a separate browser profile. Never commit real exports.
   For the separate offline checks, install the [CI versions](../.github/workflows/ci.yml) of `jsdom` and `z3-solver` outside the repository. Set `NODE_PATH` to the temporary `node_modules` and `PYTHONPATH` to the Python install directory. Run `node --test scripts/check-publisher-dom.cjs scripts/check-zotero-ui.cjs` and `python scripts/verify-invariants.py`. The solver checks a model, not the JavaScript implementation. After committing, run `node scripts/release-notes.mjs --history` before pushing.
3. Push to `main` and confirm [CI](../.github/workflows/ci.yml) passes for the exact commit. With release approval, tag that commit `vX.Y.Z` and push only that new tag. [Publishing](../.github/workflows/release.yml) checks the version and CI, creates **Paper Trail vX.Y.Z**, and downloads the attached script again for a byte comparison. A regular branch push never publishes.
4. Check the release page, latest download, checksum and installation. Do not move published tags or replace old assets. If already installed, update **Paper Trail** in place.

The first six versions predate CI. Their tags point to their individual script commits, not the later documentation commit. The intermediate snapshots were reconstructed from recorded edits. Their bilingual notes come from the current changelog. The dates indicate publication, not the original editing time.

## 开发与发布

[English](#development-and-releases) · **简体中文** · [更新日志](../CHANGELOG.md)

`paperTrail.user.js` 是完整安装文件，无需安装依赖或构建。使用 Node.js 24 或更高版本。README 只写**宿主**兼容范围，安装入口固定为 `releases/latest/download/paperTrail.user.js`。

1. 每版更新 `@version`，保留 `@name`、`@namespace` 和历史存储键。在 `## [Unreleased]` 下方新增日期、版本链接及中英文说明。用 `node scripts/release-notes.mjs vX.Y.Z` 预览。
2. 依次运行 `node --check paperTrail.user.js`、`node --test`、`node scripts/check-public.mjs` 和 `git diff --check`。自动化测试模拟页面和 Tampermonkey 接口。用独立浏览器配置检查双语切换、覆盖升级和样例导出，不要提交真实记录。
   另按 [CI 中的版本](../.github/workflows/ci.yml)，在仓库外临时安装 `jsdom` 和 `z3-solver`。将 `NODE_PATH` 指向临时 `node_modules`，将 `PYTHONPATH` 指向 Python 临时安装目录。运行 `node --test scripts/check-publisher-dom.cjs scripts/check-zotero-ui.cjs` 和 `python scripts/verify-invariants.py`。求解器验证的是抽象模型，并非 JavaScript 实现。提交后、推送前再运行 `node scripts/release-notes.mjs --history`。
3. 推送 `main`，确认对应提交的 [CI](../.github/workflows/ci.yml) 通过。获得发布授权后只给该提交推送一个新的 `vX.Y.Z` 标签。[发布流程](../.github/workflows/release.yml) 校验版本和 CI，创建 **Paper Trail vX.Y.Z**，回下载附件逐字节比对。普通分支推送不发版。
4. 核对发布页、最新下载链接、校验值和安装结果。不要移动已发布的标签或覆盖旧附件。已有用户应原位更新 **Paper Trail**。

最初六个版本早于 CI。各自的标签对应实际脚本提交，而非后来的文档提交。中间快照按当时的修改记录还原，双语说明从当前更新日志提取。日期为发布日，不代表最初编辑时间。
