"""Rebuild Paper Trail's country-scoped place tables. See docs/places.md.

Inputs and downloads belong outside the repository. Never reads browser data.
"""
import argparse
from collections import defaultdict
import io
import json
from pathlib import Path
import re
from urllib.request import urlopen
from zipfile import ZipFile

from pypinyin import lazy_pinyin

ROOT = Path(__file__).resolve().parents[1]
GN = 'https://download.geonames.org/export/dump/'
TIGER = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/'
PLACES = TIGER + 'Places_CouSub_ConCity_SubMCD/MapServer/'
SOURCES = {f: GN + f for f in ('cities1000.zip', 'admin1CodesASCII.txt', 'alternateNamesV2.zip', 'countryInfo.txt')}
SOURCES.update({cc + '.zip': f'https://download.geonames.org/export/zip/{cc}.zip' for cc in ('AU','CA','CN','US')})
SOURCES.update({
    'us-states.json': TIGER + 'State_County/MapServer/2/query?where=1%3D1&outFields=STATE%2CSTUSAB%2CNAME&returnGeometry=false&f=json',
    'us-places.json': PLACES + '11/query?where=1%3D1&outFields=STATE%2CBASENAME%2CLSADC%2CFUNCSTAT&returnGeometry=false&f=json',
    'us-towns.json': PLACES + '8/query?where=LSADC%3D%2743%27&outFields=STATE%2CBASENAME%2CLSADC%2CFUNCSTAT&returnGeometry=false&f=json',
    'pca-code.json': 'https://raw.githubusercontent.com/modood/Administrative-divisions-of-China/c49d495b40ac73eb1a66f6eeae5f8fd10696f035/dist/pca-code.json',
})

# Mainland GB/T 2260 prefixes mapped to GeoNames ADM1 codes (not ISO numbers).
CN = dict(pair.split(':') for pair in '''11:22 12:28 13:10 14:24 15:20 21:19 22:05 23:08
31:23 32:04 33:02 34:01 35:07 36:03 37:25 41:09 42:12 43:11 44:30 45:16 46:31
50:33 51:32 52:18 53:29 54:14 61:26 62:15 63:06 64:21 65:13'''.split())
SPELLING = dict(pair.split(':') for pair in '''呼和浩特:Hohhot 鄂尔多斯:Ordos 呼伦贝尔:Hulunbuir 巴彦淖尔:Bayannur 乌兰察布:Ulanqab
哈尔滨:Harbin 齐齐哈尔:Qiqihar 重庆:Chongqing 朝阳:Chaoyang 漯河:Luohe 吕梁:Lüliang 六安:Lu'an 西安:Xi'an 延安:Yan'an 泰安:Tai'an 淮安:Huai'an 马鞍山:Ma'anshan 吉安:Ji'an 雅安:Ya'an 广安:Guang'an
拉萨:Lhasa 日喀则:Shigatse 昌都:Chamdo 林芝:Nyingchi 那曲:Nagqu 乌鲁木齐:Urumqi 克拉玛依:Karamay 吐鲁番:Turpan 喀什:Kashgar 库尔勒:Korla 伊宁:Yining 石河子:Shihezi 博乐:Bole 阿克苏:Aksu
阿勒泰:Altay 和田:Hotan 阿拉尔:Aral 霍尔果斯:Khorgos 格尔木:Golmud 德令哈:Delingha 二连浩特:Erenhot 满洲里:Manzhouli 沈阳:Shenyang 珲春:Hunchun 乐清:Yueqing'''.split())
REGION_ALIASES = {
    'CN.13': ['Xinjiang Uygur Autonomous Region', 'Xinjiang Uyghur Autonomous Region'],
    'CN.16': ['Guangxi Zhuang Autonomous Region'], 'CN.20': ['Inner Mongolia Autonomous Region', 'Nei Mongol'],
    'CN.21': ['Ningxia Hui Autonomous Region'], 'CN.14': ['Xizang', 'Tibet Autonomous Region'],
    'DE.16': ['Berlin'], 'KR.05': ['Chungbuk', 'Chungcheongbuk-do'], 'KR.17': ['Chungnam', 'South Chungcheong'],
    'KR.13': ['Gyeonggi'], 'DE.02': ['Bayern'], 'DE.05': ['Hessen'], 'DE.07': ['Nordrhein-Westfalen'],
    'CA.10': ['Québec'], 'CH.ZH': ['Zürich'], 'GB.SCT': ['Scotland'], 'NL.07': ['Noord-Holland'], 'NL.11': ['Zuid-Holland'],
}
# Postal/ISO short forms for countries where ADM1 uses different numeric codes.
for country, mapping in {
    'BR': '01AC 02AL 03AP 04AM 05BA 06CE 07DF 08ES 11MS 13MA 14MT 15MG 16PA 17PB 18PR 20PI 21RJ 22RN 23RS 24RO 25RR 26SC 27SP 28SE 29GO 30PE 31TO',
    'DE': '01BW 02BY 03HB 04HH 05HE 06NI 07NW 08RP 09SL 10SH 11BB 12MV 13SN 14ST 15TH 16BE',
    'IN': '01AN 02AP 03AS 05CH 07DL 09GJ 10HR 11HP 12JK 13KL 14LD 16MH 17MN 18ML 19KA 20NL 21OD 22PY 23PB 24RJ 25TN 26TR 28WB 29SK 30AR 31MZ 33GA 34BR 35MP 36UP 37CG 38JH 39UK 40TS 41LA 52DH',
}.items():
    for pair in mapping.split():
        REGION_ALIASES.setdefault(country + '.' + pair[:2], []).append(pair[2:])


def fetch(directory):
    directory.mkdir(parents=True, exist_ok=True)
    for filename, url in SOURCES.items():
        dest = directory / filename
        if dest.exists():
            continue
        tmp = dest.with_suffix('.partial')
        with urlopen(url, timeout=120) as response, tmp.open('wb') as output:
            while block := response.read(1024 * 1024):
                output.write(block)
        tmp.replace(dest)


def census(directory, name):
    data = json.loads((directory / ('us-' + name + '.json')).read_text(encoding='utf8'))
    if data.get('error') or data.get('exceededTransferLimit') or not data.get('features'):
        raise ValueError('Incomplete TIGERweb response: ' + name)
    return [row['attributes'] for row in data['features']]


def america(directory, regions, cities):
    states = {p['STATE']: 'US.' + p['STUSAB'] for p in census(directory, 'states')}
    if not all(key in states.values() for key in regions if key.startswith('US.')):
        raise ValueError('US state table mismatch')
    for row in census(directory, 'places') + census(directory, 'towns'):
        key, name = states.get(row['STATE']), row['BASENAME']
        if key not in regions or row['FUNCSTAT'] == 'I':
            continue
        # Consolidated governments include a descriptive suffix in BASENAME.
        name = name.removesuffix(' (balance)')
        if row['FUNCSTAT'] == 'F':
            name = re.split(r'[-/]| (?:city|metropolitan|unified|consolidated) ', name + ' ')[0].strip()
        if name in ('Lexington-Fayette', 'Macon-Bibb County'):
            name = name.split('-')[0]
        if (key, name) == ('US.ID', 'Boise City'):
            name = 'Boise'
        cities[key][name] = []
    if sum(len(rows) for k, rows in cities.items() if k.startswith('US.')) < 19000:
        raise ValueError('Incomplete US place list')


def china(directory, regions, cities):
    def descendants(entry):
        if entry['name'].endswith('市'):
            yield entry['name'][:-1]
        for child in entry.get('children', []):
            yield from descendants(child)

    provinces = json.loads((directory / 'pca-code.json').read_text(encoding='utf8'))
    if {entry['code'] for entry in provinces} != CN.keys():
        raise ValueError('Unexpected province codes')
    for entry in provinces:
        key = 'CN.' + CN[entry['code']]
        name = entry['name']
        short = re.sub(r'(?:(?:维吾尔|壮族|回族)?自治区|省|市)$', '', name)
        regions[key] = [regions[key][0], name, short]
        for city in descendants(entry):
            roman = ''.join(lazy_pinyin(city, v_to_u=True)).capitalize()
            canonical = SPELLING.get(city, roman)
            cities[key].setdefault(canonical, []).extend([city, roman])
    for abbr, full, zh, other in [('HK', 'Hong Kong', '香港', 'Hong Kong SAR'), ('MO', 'Macao', '澳门', 'Macau')]:
        regions['CN.' + abbr] = [full, zh, zh + '特别行政区', other]


def names(directory):
    languages = {}
    for line in (directory / 'countryInfo.txt').read_text(encoding='utf8').splitlines():
        if line and not line.startswith('#'):
            row = line.split('\t')
            languages[row[0]] = row[15].split(',')[0].split('-')[0]
    regions, cities, aliases = {}, defaultdict(dict), {}
    for line in (directory / 'admin1CodesASCII.txt').read_text(encoding='utf8').splitlines():
        code, name, ascii_name, gid = line.split('\t')
        cc, _ = code.split('.')
        regions[code] = [name, ascii_name]
        if cc not in {'US', 'CN', 'AU', 'CA'}:
            aliases[gid.encode()] = (cc, regions[code])
    america(directory, regions, cities)
    china(directory, regions, cities)
    with ZipFile(directory / 'cities1000.zip') as z, z.open('cities1000.txt') as lines:
        for line in io.TextIOWrapper(lines, encoding='utf8'):
            row = line.split('\t')
            gid, name, ascii_name = row[:3]
            kind, cc, adm = row[7], row[8], row[10]
            if cc == 'CN' or not re.fullmatch('PPL(?:C|G|A[2-5]?)?', kind):
                continue
            if cc == 'US' and not (adm == 'HI' and kind in ('PPLA', 'PPLA2')):
                continue
            code = cc + '.' + adm
            if code not in regions:
                code = cc + '.-'
            if not name or not re.search(r'[^\W\d_]', name):
                continue
            extra = cities[code].setdefault(name, [])
            extra.append(ascii_name)
            if kind in {'PPLA', 'PPLC', 'PPLA2'} or int(row[14]) >= 50000:
                aliases[gid.encode()] = (cc, extra)
    # Only current preferred names. Never index the untyped alternate-name column:
    # it also contains airport codes, informal names and historical settlements.
    with ZipFile(directory / 'alternateNamesV2.zip') as z, z.open('alternateNamesV2.txt') as lines:
        for line in lines:
            _, gid, rest = line.split(b'\t', 2)
            if gid not in aliases:
                continue
            cc, extra = aliases[gid]
            lang, alias, preferred, _, informal, old, _, end = rest.decode().rstrip('\r\n').split('\t')
            if old or informal or end or not preferred or lang not in {'en', 'zh', 'zh-CN', languages.get(cc)}:
                continue
            if len(alias) > 2 or not alias.isascii():
                extra.append(alias)
    # This municipal pair shares an administration, not a name. See the
    # Karnataka district directory: https://dharwad.nic.in/en/about-district/
    cities['IN.19'].setdefault('Dharwad', [])
    cities['IN.19']['Hubballi'].append('Hubli')
    for code, values in REGION_ALIASES.items():
        regions[code].extend(values)
    return regions, cities


def postal_prefixes(directory, regions):
    # A postal place is not necessarily a municipality. Keep no delivery names.
    index = defaultdict(list)
    for cc in ('AU', 'CA', 'CN', 'US'):
        codes = {terms[0]: key for key, terms in regions.items() if key.startswith(cc + '.')}
        with ZipFile(directory / (cc + '.zip')) as z, z.open(cc + '.txt') as stream:
            for line in io.TextIOWrapper(stream, encoding='utf8'):
                row = line.split('\t')
                key = cc + '.' + row[4] if cc in ('US', 'CN') else codes.get(row[3])
                prefix = row[1][:3]
                if len(prefix) == 3 and prefix.isalnum():
                    index[cc, prefix].append(key)
    result = defaultdict(list)
    for (_, prefix), options in sorted(index.items()):
        if len(set(options)) == 1 and options[0] in regions:
            result[options[0]].append(prefix)
    return result


def pack(terms):
    names = dict.fromkeys(s.strip() for s in terms if s and s.strip() and not re.search(r'[|;:\t\r\n<>@\\\u2028\u2029]', s))
    return '|'.join(names)


def generate(directory):
    regions, cities = names(directory)
    prefixes = postal_prefixes(directory, regions)
    countries = defaultdict(list)
    for key in sorted(regions.keys() | cities.keys()):
        country, code = key.split('.')
        if not re.fullmatch('[A-Z]{2}', country) or not re.fullmatch('[a-zA-Z0-9-]+', code):
            raise ValueError('Unexpected geographic code: ' + key)
        region = pack(regions.get(key, []))
        if not region and code != '-':
            raise ValueError('Missing ADM1 label: ' + key)
        towns = [pack([name, *extra]) for name, extra in sorted(cities[key].items())]
        countries[country].append(':'.join([code, region, ';'.join(filter(None, towns)), ','.join(prefixes[key])]))
    out = ['  function placeRows(country) {', '    switch (country) {']
    for country, rows in sorted(countries.items()):
        out.append(f"      case '{country}': return [")
        for row in rows:
            chunks = [json.dumps(row[i:i+780], ensure_ascii=False) for i in range(0, len(row), 780)]
            out.append('        ' + ' +\n        '.join(chunks) + ',')
        out.append('      ];')
    out += ['      default: return [];', '    }', '  }']
    print(f'{len(countries)} country/territory tables, {len(regions)} ADM1 rows, {sum(map(len, cities.values()))} city/town rows')
    return '\n'.join(out)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('directory', type=Path)
    cli.add_argument('--download', action='store_true', help='fetch missing public input files')
    cli.add_argument('--write', action='store_true', help='regenerate only the marked data block')
    args = cli.parse_args()
    if args.directory.resolve().is_relative_to(ROOT):
        cli.error('Keep source data outside the repository')
    if args.download:
        fetch(args.directory)
    script = ROOT / 'paperTrail.user.js'
    text = script.read_text(encoding='utf8')
    start, end = '  // BEGIN GENERATED PLACES\n', '\n  // END GENERATED PLACES'
    if text.count(start) != 1 or text.count(end) != 1:
        raise ValueError('Missing or duplicate generation markers')
    before, tail = text.split(start)
    current, after = tail.split(end)
    data = generate(args.directory)
    if data != current:
        if not args.write:
            raise SystemExit('Place data differs. Inspect inputs before using --write.')
        if script.read_text(encoding='utf8') != text:
            raise SystemExit('Source changed during generation')
        script.write_text(before + start + data + end + after, encoding='utf8', newline='\n')


if __name__ == '__main__':
    main()
