# Publisher regression matrix / 期刊复测矩阵

[English guide](usage.md#publisher-bylines-authors-and-affiliations) · [中文指南](usage.zh-CN.md#出版社署名作者与机构)

**2026-12-29 · Paper Trail v0.15.0 compatibility checks.** We checked two different article or abstract pages for each of 26 journals (52 DOIs). Three SpringerLink journals still returned HTTP 503 on recheck. Five Nature Portfolio titles were deferred. These are sample results, not a site-wide pass rate.

**Paper Trail v0.15.0 发布前复测。** 34 刊中暂缓 Nature Portfolio 5 刊。其余 29 刊中，26 刊各实测 2 篇正文或摘要页，共 52 个不同 DOI；3 刊复查仍返回 503。核对了 344 个署名位置、490 条作者—单位关联、48 个通讯作者标记、151 个带 ORCID 的署名位置及 122 条作者贡献记录。计数按论文和署名位置统计，不代表跨论文去重人数。

## Live article pages / 已取得论文页

The DOI links below point to the tested HTML pages. Each row has a matching DOI, title (ignoring inline formatting), journal and ordered byline. Both the userscript include pattern and the runtime page check matched. The extractor ran on loaded pages without starting the widget or writing history. This is not a Tampermonkey installation test.

DOI 链接指向实测落地页。各行已核对 DOI、标题（去除行内排版）、期刊、署名顺序，并检查 `@include` 与脚本内部页面判断。实页测试在浏览器调用读取逻辑，未启动组件或写入历史，不等同于实装测试。

- **N** = author slots / 署名人数。**C, E, O** = one-based positions with explicit correspondence, personally attributable email, and ORCID / 明确通讯、个人邮箱、ORCID 对应的作者序号，从 1 起算。`–` = no assignable value observed / 未观察到可归属的值，不表示作者没有该资料。
- **E**: `+` before the list means verified after opening the site's author cards. All 18 targeted ScienceDirect cards were checked (19 addresses; one author listed two). / 列首 `+` 表示打开站内作者卡后核验。ScienceDirect 的 18 张目标作者卡共 19 个邮箱，全部核对完成，其中一位作者列出两个邮箱。邮箱数量不等于通讯作者人数。
- **A** = author–address links before grouping departments / 按原始地址计算的作者—单位关联数，并非去重后的高校数。**R** = authors with article-specific CRediT roles / 有本文贡献记录的人数。
- **Online → publication** = separate source fields, not an inferred sequence / 上线与刊出分别照录，不按日期重排；只有年份时不补月日。Dates were compared as calendar dates, not UTC timestamps.
- **First author / 第一作者**: position 1 except where the linked note explicitly marks shared first authorship. In `10.1126/science.aef4193`, positions 1 and 2 share the role. / 该篇 Science 的第 1、2 位共同一作；其余按首位署名。
- **Wiley**: a personal contact icon alone is not a correspondence label. For `10.1029/2021jb023141`, the manuscript was accepted on 2022-02-17, first available on 2022-02-23 and posted as the version of record on 2022-03-15. The issue metadata lists 2022-03-01. / 录用、录用稿首发、卷期日期和正式版本上线分开记录，只有联系入口时不推定通讯身份。

| Publisher / site · journal | DOI → tested page | N | C | E | O | A | R | Online → publication |
|---|---|---:|---|---|---|---:|---:|---|
| Annual Reviews · Annual Review of Earth and Planetary Sciences | [10.1146/annurev-earth-040725-011102](https://www.annualreviews.org/content/journals/10.1146/annurev-earth-040725-011102) | 7 | – | – | – | 7 | 0 | 2026-12-16 → 2026-12-16 |
| Annual Reviews · Annual Review of Earth and Planetary Sciences | [10.1146/annurev-earth-040825-114444](https://www.annualreviews.org/content/journals/10.1146/annurev-earth-040825-114444) | 5 | – | – | – | 5 | 0 | 2026-12-15 → 2026-12-15 |
| Copernicus · Earth System Science Data | [10.5194/essd-18-9823-2026](https://essd.copernicus.org/articles/18/9823/2026/) | 9 | 2 | 2 | 2 | 32 | 0 | 2026-12-23 → 2026-12-23 |
| Copernicus · Earth System Science Data | [10.5194/essd-18-9809-2026](https://essd.copernicus.org/articles/18/9809/2026/) | 3 | 1 | 1 | 1 | 3 | 0 | 2026-12-23 → 2026-12-23 |
| Elsevier / ScienceDirect · Earth-Science Reviews | [10.1016/j.earscirev.2026.105723](https://www.sciencedirect.com/science/article/pii/S001282522600334X) | 7 | 7 | +7 | – | 10 | 0 | 2026-10-10 → 2026-12-01 |
| Elsevier / ScienceDirect · Earth-Science Reviews | [10.1016/j.earscirev.2026.105698](https://www.sciencedirect.com/science/article/pii/S0012825226003090) | 13 | 2 | +2 | – | 18 | 0 | 2026-09-25 → 2026-12-01 |
| Elsevier / ScienceDirect · Earth and Planetary Science Letters | [10.1016/j.epsl.2026.120562](https://www.sciencedirect.com/science/article/pii/S0012821X26007399) | 7 | 2,7 | +2,7 | 1,4 | 8 | 7 | 2026-12-26 → 2027-03-01 |
| Elsevier / ScienceDirect · Earth and Planetary Science Letters | [10.1016/j.epsl.2026.120555](https://www.sciencedirect.com/science/article/pii/S0012821X26007326) | 7 | 1 | +1 (×2) | 1,4,5 | 12 | 7 | 2026-12-26 → 2027-03-01 |
| Elsevier / ScienceDirect · International Journal of Rock Mechanics and Mining Sciences | [10.1016/j.ijrmms.2026.106833](https://www.sciencedirect.com/science/article/pii/S1365160926004387) | 6 | 2 | +2 | – | 6 | 6 | 2026-12-26 → 2027-02-01 |
| Elsevier / ScienceDirect · International Journal of Rock Mechanics and Mining Sciences | [10.1016/j.ijrmms.2026.106841](https://www.sciencedirect.com/science/article/pii/S1365160926004466) | 6 | 2 | +2 | 1 | 6 | 6 | 2026-12-26 → 2027-02-01 |
| Elsevier / ScienceDirect · Engineering Geology | [10.1016/j.enggeo.2026.109296](https://www.sciencedirect.com/science/article/pii/S0013795226007556) | 3 | 3 | +1,3 | – | 6 | 3 | 2026-12-24 → 2027-02-01 |
| Elsevier / ScienceDirect · Engineering Geology | [10.1016/j.enggeo.2026.109297](https://www.sciencedirect.com/science/article/pii/S0013795226007568) | 2 | 1 | +1,2 | – | 2 | 2 | 2026-12-23 → 2027-02-01 |
| Elsevier / ScienceDirect · Tectonophysics | [10.1016/j.tecto.2026.231431](https://www.sciencedirect.com/science/article/pii/S0040195126003653) | 5 | 1 | +1 | – | 5 | 5 | 2026-10-14 → 2026-12-02 |
| Elsevier / ScienceDirect · Tectonophysics | [10.1016/j.tecto.2026.231404](https://www.sciencedirect.com/science/article/pii/S0040195126003380) | 1 | – | +1 | 1 | 1 | 0 | 2026-10-06 → 2026-12-02 |
| KeAi / ScienceDirect · Earthquake Research Advances | [10.1016/j.eqrea.2025.100392](https://www.sciencedirect.com/science/article/pii/S2772467025000351) | 4 | 2 | +1,2,3,4 | 2 | 7 | 4 | 2025-05-06 → 2026-01-01 |
| KeAi / ScienceDirect · Earthquake Research Advances | [10.1016/j.eqrea.2026.100458](https://www.sciencedirect.com/science/article/pii/S2772467026000151) | 5 | 1 | +1 | 1 | 5 | 5 | 2026-03-11 → 2026-07-01 |
| equsci.org.cn · Earthquake Science | [10.1016/j.eqs.2026.08.004](https://www.equsci.org.cn/article/doi/10.1016/j.eqs.2026.08.004) | 5 | 2 | 2 | – | 16 | 0 | 2026-01-13 → 2025-12-12 |
| equsci.org.cn · Earthquake Science | [10.1016/j.eqs.2026.08.001](https://www.equsci.org.cn/article/doi/10.1016/j.eqs.2026.08.001) | 3 | 2 | 2 | – | 3 | 0 | 2026-03-02 → 2026-03-02 |
| HTML archive / 旧版全文 · 地球物理学报 | [10.6038/cjg2021p0063](https://html.rhhz.net/dqwlxb/2021-11-3893.htm) | 7 | 2 | 1,2 | – | 7 | 0 | – → 2021-11-10 |
| HTML archive / 旧版全文 · 地球物理学报 | [10.6038/cjg2021o0476](https://html.rhhz.net/dqwlxb/2021-10-3612.htm) | 3 | – | 1 | – | 3 | 0 | – → 2021-10-10 |
| rockmech.whrsm.ac.cn · 岩石力学与工程学报 | [10.3724/1000-6915.jrme.2026.0193](https://rockmech.whrsm.ac.cn/CN/abstract/abstract45806.shtml) | 2 | – | – | – | 2 | 0 | – → 2026 |
| rockmech.whrsm.ac.cn · 岩石力学与工程学报 | [10.3724/1000-6915.jrme.2026.0076](https://rockmech.whrsm.ac.cn/CN/abstract/abstract45808.shtml) | 7 | – | – | – | 14 | 0 | – → 2026 |
| dzxb.org · 地震学报 | [10.11939/jass.20250120](https://dzxb.org/article/doi/10.11939/jass.20250120) | 6 | 1 | 1 | – | 7 | 0 | 2026-04-28 → 2026-09-15 |
| dzxb.org · 地震学报 | [10.11939/jass.20260112](https://dzxb.org/article/doi/10.11939/jass.20260112) | 4 | 2 | 1,2 | – | 6 | 0 | 2026-11-06 → 2026-11-15 |
| dzdz.ac.cn · 地震地质 | [10.3969/j.issn.0253-4967.20260046](https://www.dzdz.ac.cn/CN/10.3969/j.issn.0253-4967.20260046) | 7 | – | 1 | – | 7 | 0 | 2026-11-11 → 2026-11-11 |
| dzdz.ac.cn · 地震地质 | [10.3969/j.issn.0253-4967.20260034](https://www.dzdz.ac.cn/CN/10.3969/j.issn.0253-4967.20260034) | 5 | 2 | 1,2 | – | 5 | 0 | 2026-11-11 → 2026-11-11 |
| AAAS · Science | [10.1126/science.aef4193](https://www.science.org/doi/10.1126/science.aef4193) | 24 | 24 | 24 | 1,2,3,4,5,7,8,9,10,11,12,13,14,15,16,17,18,20,21,22,23,24 | 51 | 24 | – → 2026-12-24 |
| AAAS · Science | [10.1126/science.aei0507](https://www.science.org/doi/10.1126/science.aei0507) | 6 | 2,6 | 2,6 | 1,2,3,4,5,6 | 9 | 6 | – → 2026-11-26 |
| AAAS · Science Advances | [10.1126/sciadv.aed7154](https://www.science.org/doi/10.1126/sciadv.aed7154) | 14 | 1,14 | 1,14 | 1,3,4,5,7,9,10,11,12,13,14 | 17 | 14 | – → 2026-12-18 |
| AAAS · Science Advances | [10.1126/sciadv.aaw0913](https://www.science.org/doi/10.1126/sciadv.aaw0913) | 6 | 1 | 1 | 1,2,4,5,6 | 7 | 0 | – → 2019-07-31 |
| AGU / Wiley · Reviews of Geophysics | [10.1029/2025rg000900](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2025RG000900) | 14 | 1 | 1 | 1,2,3,4,5,6,7,8,9,10,11,13,14 | 14 | 14 | 2026-10-26 → 2026-12-01 |
| AGU / Wiley · Reviews of Geophysics | [10.1029/2025rg000923](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2025RG000923) | 2 | 1 | 1 | 1,2 | 2 | 2 | 2026-10-12 → 2026-12-01 |
| AGU / Wiley · Geophysical Research Letters | [10.1029/2026gl128239](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2026GL128239) | 12 | 1 | 1 | 1,2,3,4,5,6,7,8,9,10,11 | 24 | 0 | 2026-12-28 → 2027-01-16 |
| AGU / Wiley · Geophysical Research Letters | [10.1029/2004gl021030](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2004GL021030) | 2 | – | 1 | – | 2 | 0 | 2004-11-11 → 2004-11-01 |
| AGU / Wiley · Journal of Geophysical Research: Solid Earth | [10.1029/2026jb034828](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2026JB034828) | 12 | 2,3 | 2,3 | 1,2,4,5,6 | 13 | 12 | 2026-12-23 → 2026-12-01 |
| AGU / Wiley · Journal of Geophysical Research: Solid Earth | [10.1029/2021jb023141](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2021JB023141) | 2 | 1 | 1 | 1,2 | 3 | 2 | 2022-02-23 → 2022-03-01 |
| AGU / Wiley · Water Resources Research | [10.1029/2025wr043094](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2025WR043094) | 3 | 3 | 3 | 3 | 3 | 3 | 2026-12-26 → 2027-01-01 |
| AGU / Wiley · Water Resources Research | [10.1029/2026wr044074](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2026WR044074) | 4 | 1,4 | 1,4 | 1,2,4 | 5 | 0 | 2026-12-26 → 2027-01-01 |
| NAS · Proceedings of the National Academy of Sciences (PNAS) | [10.1073/pnas.2618824124](https://www.pnas.org/doi/10.1073/pnas.2618824124) | 6 | 6 | 6 | 1,2,3,6 | 9 | 0 | 2026-12-28 → 2027-01-05 |
| NAS · Proceedings of the National Academy of Sciences (PNAS) | [10.1073/pnas.2618042124](https://www.pnas.org/doi/10.1073/pnas.2618042124) | 5 | 1,5 | 1,5 | 1,3,4,5 | 6 | 0 | 2026-12-28 → 2027-01-05 |
| OUP · Geophysical Journal International | [10.1093/gji/ggag550](https://academic.oup.com/gji/advance-article/doi/10.1093/gji/ggag550/9286294) | 4 | 2 | 2 | 1 | 7 | 0 | – → 2026-12-26 |
| OUP · Geophysical Journal International | [10.1093/gji/ggag557](https://academic.oup.com/gji/advance-article/doi/10.1093/gji/ggag557/9285651) | 3 | 2 | 2 | 1 | 4 | 0 | – → 2026-12-24 |
| GSA / GeoScienceWorld · Geology | [10.1130/g55477.1](https://pubs.geoscienceworld.org/gsa/geology/article-abstract/doi/10.1130/G55477.1/801759/Detecting-ultrahigh-pressure-metamorphism-with) | 7 | – | – | – | 8 | 0 | 2026-12-23 → 2026-12-23 |
| GSA / GeoScienceWorld · Geology | [10.1130/g55280.1](https://pubs.geoscienceworld.org/gsa/geology/article-abstract/doi/10.1130/G55280.1/801698/Synchronous-vertical-and-horizontal-tectonism) | 12 | – | – | – | 14 | 0 | 2026-12-21 → 2026-12-21 |
| SEG / GeoScienceWorld · Geophysics | [10.1190/geo-2025-0507](https://pubs.geoscienceworld.org/seg/geophysics/article-abstract/92/2/E59/800845/Adaptive-XGBoost-noise-suppression-method-based-on) | 8 | 4 | 4 | 1,4 | 18 | 0 | 2026-12-07 → 2027-03-01 |
| SEG / GeoScienceWorld · Geophysics | [10.1190/geo-2025-0293](https://pubs.geoscienceworld.org/seg/geophysics/article-abstract/92/2/D41/801485/Theoretical-and-simulation-research-on-in-situ) | 2 | 2 | 2 | 1,2 | 4 | 0 | 2026-12-13 → 2027-03-01 |
| SSA / GeoScienceWorld · The Seismic Record | [10.1785/0320260034](https://pubs.geoscienceworld.org/ssa/tsr/article/6/4/423/793543/Precise-Estimation-of-Source-Parameters-Using) | 5 | 1 | 1 | 1,2,4,5 | 6 | 0 | 2026-10-15 → 2026-10-01 |
| SSA / GeoScienceWorld · The Seismic Record | [10.1785/0320260023](https://pubs.geoscienceworld.org/ssa/tsr/article/6/4/463/799358/Distributed-Acoustic-Sensing-Beyond-Optical) | 12 | 1 | 1 | 1,3,4,5,6,7,8,9,10,11,12 | 12 | 0 | 2026-11-02 → 2026-10-01 |
| SSA / GeoScienceWorld · Bulletin of the Seismological Society of America | [10.1785/0120260179](https://pubs.geoscienceworld.org/ssa/bssa/article/doi/10.1785/0120260179/801745/Fault-Interaction-and-Slip-Mode-Variation-in-a) | 9 | 2 | 2 | 1,2,3,4,5,6,7,8,9 | 10 | 0 | 2026-12-24 → 2026-12-24 |
| SSA / GeoScienceWorld · Bulletin of the Seismological Society of America | [10.1785/0120260197](https://pubs.geoscienceworld.org/ssa/bssa/article/doi/10.1785/0120260197/801688/Fault-Trenching-and-Geomorphic-Reconstruction-of) | 11 | 1 | 1 | 1,2,3,4,5,6,8,9,10,11 | 11 | 0 | 2026-12-22 → 2026-12-22 |
| SSA / GeoScienceWorld · Seismological Research Letters | [10.1785/0220260304](https://pubs.geoscienceworld.org/ssa/srl/article-abstract/doi/10.1785/0220260304/801752/Geodetic-Constraints-on-the-Recurrence-Interval-of) | 7 | 1 | 1 | 1,2,4,7 | 7 | 0 | 2026-12-24 → 2026-12-24 |
| SSA / GeoScienceWorld · Seismological Research Letters | [10.1785/0220250435](https://pubs.geoscienceworld.org/ssa/srl/article-abstract/doi/10.1785/0220250435/801684/Multiphase-Multifault-Rupture-Process-of-the-2025) | 13 | 3 | 3 | 2,3,7,8,9,10,13 | 21 | 0 | 2026-12-22 → 2026-12-22 |

## No field verdict / 尚无字段结论

DOIs here are requested identifiers, not values read from error pages. / 下列 DOI 是请求标识，不是错误页的解析结果。

| Publisher / platform | Journal | DOI(s) | Status / 状态 |
|---|---|---|---|
| SpringerLink | Surveys in Geophysics | 10.1007/s10712-026-09970-7 | HTTP 503 |
| SpringerLink | Rock Mechanics and Rock Engineering | 10.1007/s00603-026-06188-2 | HTTP 503 |
| SpringerLink | Journal of Seismology | 10.1007/s10950-026-10483-4, 10.1007/s10950-026-10484-3 | HTTP 503 |

**Deferred / 暂缓，未计入 29 刊** — Nature Portfolio: Nature; Nature Reviews Earth & Environment; Nature Geoscience; Nature Communications; Communications Earth & Environment.

## How to retest / 复测方法

1. Start from public journal contents, Crossref or OpenAlex. Record the requested DOI, final article URL and extracted DOI separately. A redirect, challenge, server error or catalogue entry is not evidence about the article template. Verify the existing tab after a manual challenge; do not navigate away first.
2. Compare author names **in order**, not just counts. Match each printed index to its own address block, then check organization, department, locality and country where provided. For the second rock mechanics sample the address sets are `1,2 / 1,2 / 1,2 / 1,2 / 1,3 / 1,4 / 1,2`. The Chinese Journal of Geophysics results cover only the linked archive, not `geophy.cn`.
3. Confirm contact ownership against explicit labels, linked cards and ORCID links. Count author slots, not distinct people across papers. An institution-wide email is not a personal one. Equal contribution by authors 2–5 in the second Annual Reviews article is not shared first authorship. Do not assign a bare star, decode a masked address, or click a mail link.
4. Compare received, revised, accepted, online, publication and version-of-record dates when present. The first Earthquake Science page explicitly prints a publication date before availability. Do not swap the two. Recheck the same tab after a card opens; no extra visit may be created.
5. Keep browser captures and contact data out of the repository. Add a synthetic regression to `scripts/check-publisher-dom.cjs` for each new template, then run `node --test` and `node --test scripts/check-publisher-dom.cjs scripts/check-zotero-ui.cjs` with the CI jsdom version. Offline fixtures do not replace live verification.

复测时分别核对请求 DOI、最终页面和提取 DOI。人工验证后直接读取当前页。作者按顺序、地址按编号逐项核对，保留院系和地点；另查通讯说明、邮箱、ORCID 和各阶段日期。打开作者卡不应新增访问。地球物理学报只验证了旧版正文站；岩石力学与工程学报的裸星号不作通讯标记。真实联系方式和页面快照不入库，回归仅用虚构样例。
