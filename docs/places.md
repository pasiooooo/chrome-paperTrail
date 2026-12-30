# Geographic names · 地名数据

[English guide](usage.md#institutions-and-locations) · [中文指南](usage.zh-CN.md#单位和地点)

## Matching policy

The single userscript contains a country-scoped gazetteer. No download, account or geocoding service is needed at runtime. The address lookup builds indexes on demand and has no access to network APIs. The separate school-icon lookup has not changed.

- Address text and structured fields, including old `addressLocality` and `locations` values, are candidates, not proof of a city. City/town matches require a whole name within the selected country and, when available, its first-level subdivision. Punctuation, script variants, approved short forms and accents are handled separately from administrative identity. Unknown or conflicting text is not a geographic link. A city in another province is not a fallback.
- Province or state names, postal abbreviations and their translations are scoped by country. The US, Canada, China and Australia also have three-character postal prefixes mapping to a single subdivision in the source. These narrow or veto matches; they never generate a city from a post-office name. A prefix is not street-level validation. An omitted country can sometimes be resolved from a region and postal format, a matching region/city pair, or a Chinese administrative address. The institution name by itself never supplies a city.
- City counts and links distinguish the country and first-level subdivision. The directory can use the verified subdivision to distinguish two namesakes even if it was not printed as a separate address field. An abbreviated, missing, renamed or ambiguous place may stay unlinked. Same-named settlements **within** one first-level subdivision are not resolved to individual municipalities. These data describe present-day names, not historical boundaries.
- “City” includes verified towns and populated places, not a guarantee of legal city status. Regional levels differ between countries. A directly administered municipality printed once is not automatically duplicated at both levels. Postal districts, neighbourhoods and campus names may be visible in the address line without a city icon. The original affiliation stays available in the record and export. No existing history is rewritten just to render it.

[Penn State's editorial standards](https://brand.psu.edu/additional-resources/editorial-standards) distinguish the University Park postal substation from State College borough and the surrounding townships. `University Park, PA 16802` is not evidence for a city called University Park **or** State College. In Texas, the same name matches an incorporated place. The distinction comes from the state-specific table, not a school or publication exception.

## Sources and transformations

Snapshot assembled **2026-12-29**: 246 country/territory tables, 3,805 first-level entries, 161,698 city/town name rows, 3,486 postal-prefix hints. These are counts of generated rows, not distinct municipalities or accuracy estimates. Coverage varies by source and some territories have no supported towns. English, Chinese and local names are not all available everywhere.

- [GeoNames](https://www.geonames.org/), [geographic dump](https://download.geonames.org/export/dump/readme.txt) and [postal data](https://download.geonames.org/export/zip/readme.txt), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modified by filtering, joining, deduplicating and grouping. `admin1CodesASCII` supplies subdivision names and internal keys (not universally ISO codes). `cities1000` covers populated places with more than 1,000 people or selected administrative seats. Retain `PPL`, `PPLC`, `PPLG` and `PPLA` through `PPLA5`, not `PPLX` sections, historical or abandoned places. The preferred current names in `alternateNamesV2` supplement region and selected city labels. Postal datasets contribute only shared prefix-to-region information, never place names. Local short forms are paired with verified parent names.
- United States: [Census Bureau TIGERweb](https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Places_CouSub_ConCity_SubMCD/MapServer), ACS 2026 incorporated places and county subdivisions classified as towns (`LSADC=43`), joined with [state codes](https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/State_County/MapServer). Inactive entries are excluded. Short forms of consolidated government names are normalized. Non-incorporated postal communities and census-designated places are not treated as cities simply because they receive mail. Hawaiʻi's state and county seats use GeoNames.
- China: [Administrative-divisions-of-China](https://github.com/modood/Administrative-divisions-of-China/tree/c49d495b40ac73eb1a66f6eeae5f8fd10696f035), 2023-06-30 statistical division names (`pca-code.json`, WTFPL). Provincial codes are cross-walked to GeoNames. Prefecture- and county-level cities and municipalities ending in 市 are kept; districts, counties, autonomous prefectures and postal names do not become cities. Pinyin is generated with `pypinyin` and selected conventional spellings. Hong Kong and Macao can also be matched as special administrative regions in an explicitly Chinese address.
- India: [Dharwad district administration](https://dharwad.nic.in/en/about-district/) identifies the twin cities of Hubballi (Hubli) and Dharwad as separate names in Karnataka.

## Rebuild for maintainers

The installed userscript needs no build tools. To update the generated section, use Python 3.10+ and `pypinyin==0.55.0` in an isolated environment. Keep the input directory **outside** this repository. The first download is about 220 MB. Only the names, administrative hierarchy and prefix hints are embedded, not the original files.

```sh
python -m pip install pypinyin==0.55.0
python scripts/build-places.py ../place-input --download --write
python scripts/build-places.py ../place-input
node --check paperTrail.user.js
node --test
```

The second invocation checks byte-for-byte regeneration from the same inputs. Without `--write` the script never edits the userscript. `--download` only fetches missing files. GeoNames changes daily and the service layer IDs in TIGERweb may move when a new vintage appears. Before updating, use a new directory, verify layer titles and fields against the linked sources, inspect changed counts, update these notes and run the publisher/UI fixtures in [release checks](release-notes.md). The `BEGIN GENERATED PLACES` block is data, not a hand-maintained list. All other source, tests, and both guides remain hand-maintained.

## 中文口径

内置数据按国家和一级行政区查找，不上传地址，不请求定位权限。地名表包含美国人口普查局的建制地及镇、中国统计区划中以“市”结尾的市级地名，以及 GeoNames 的居民点和一级行政区。数据经过筛选、合并、转写和分组；来源、许可及各自的年份见上文。**数据条数不等于准确率**。行政区划会变化，尤其要留意中国区划表的版本。不同国家的层级并不完全相同，目录中的“城市”也包含城镇，不保证具有当地法律意义的市制。

地址里出现的地名，包括网页明确标为城市的字段，也要通过校验。省州码不能跨国套用；四国的部分邮编前缀仅用于行政区消歧，不能证明城市。缺少上级行政区而重名、信息相互冲突或数据未覆盖时，宁可保留文字，也不猜城市。同一一级行政区内的同名城镇不进一步区分到县。历史地址在使用时重读，不因浏览地点而改写署名或访问记录。

## Flags 旗帜

The userscript bundles the 3:2 SVGs for all 249 supported ISO 3166-1 entries from [country-flag-icons 1.6.22](https://www.npmjs.com/package/country-flag-icons/v/1.6.22). The copyright and MIT license are included with the artwork. No flag service or emoji font is needed. The set of flag codes is independent of the coverage of the city data.

脚本内置 249 个 ISO 3166-1 国家和地区代码对应的 3:2 SVG 旗帜，来源、版权和 MIT 许可随安装文件分发。显示旗帜不需要网络服务或表情字体；旗帜覆盖范围与城镇数据覆盖范围彼此独立。

To verify, download the [pinned npm archive](https://registry.npmjs.org/country-flag-icons/-/country-flag-icons-1.6.22.tgz) outside the repository. Run `python scripts/build-flags.py <archive.tgz>` to check the SHA-512 digest, static SVG shapes and generated block. Add `--write` only when regenerating that block.

复核时将上述归档下载到仓库外，运行 `python scripts/build-flags.py <archive.tgz>` 检查 SHA-512、静态图形及内嵌数据是否一致。只有重新生成旗帜数据块时才加 `--write`。
