"""Check or regenerate the userscript's offline SVG flags from the pinned npm tarball."""
import argparse
import base64
import hashlib
from pathlib import Path
import re
import tarfile
from xml.etree import ElementTree as ET


# https://registry.npmjs.org/country-flag-icons/-/country-flag-icons-1.6.22.tgz
INTEGRITY = 'yCKhjLWS/LOzwhhowiMDdjKqhCdWZSoF59NallmQdwqnidhmrrlFrPFgbu2GzhnuKqDtVhfFPwk14suoomsNvg=='
SHAPES = {'path', 'g', 'circle', 'ellipse'}
ATTRS = set('d cx cy r rx ry fill fill-rule clip-rule opacity stroke stroke-width stroke-linejoin stroke-miterlimit'.split())


def read(archive, path):
    member = archive.getmember('package/' + path)
    if not member.isfile():
        raise ValueError(path)
    return archive.extractfile(member).read().decode('utf8')


def flag(archive, code):
    raw = read(archive, f'3x2/{code}.svg')
    root = ET.fromstring(raw)
    if root.tag != '{http://www.w3.org/2000/svg}svg' or set(root.attrib) != {'viewBox'}:
        raise ValueError(code)
    for node in root.iter():
        if node is root:
            continue
        if node.tag.split('}')[-1] not in SHAPES:
            raise ValueError(code)
        for name, value in node.attrib.items():
            if name not in ATTRS | {'class'} or not re.fullmatch(r'[\w#.,+ -]+', value):
                raise ValueError(f'{code}: {name}')
    body = re.sub(r' class="[^"]*"', '', raw.partition('>')[2].split('</svg>')[0]).strip()
    if any(c in body for c in "'\\\r\n") or not re.fullmatch(r'[0-9. -]+', root.attrib['viewBox']):
        raise ValueError(code)
    return f'    {code}: \'<svg viewBox="{root.attrib["viewBox"]}">{body}</svg>\','


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('archive', type=Path)
    cli.add_argument('--write', action='store_true')
    args = cli.parse_args()
    if hashlib.sha512(args.archive.read_bytes()).digest() != base64.b64decode(INTEGRITY):
        raise SystemExit('Expected country-flag-icons 1.6.22 from npm.')
    script = Path(__file__).resolve().parents[1] / 'paperTrail.user.js'
    source = script.read_text(encoding='utf8')
    codes = [s[:2] for s in source.split('const regionPairs = `')[1].split('`;')[0].split()]
    with tarfile.open(args.archive, 'r:gz') as archive:
        # Keep the copyright holder and MIT grant in the standalone distribution.
        license_text = re.sub(r' <[^>]+>', '', read(archive, 'LICENSE')).splitlines()
        lines = ['  // country-flag-icons 1.6.22 (3x2)']
        lines.extend('  // ' + line.strip() for line in license_text if line.strip())
        lines.append('  const flagData = Object.freeze({')
        lines.extend(flag(archive, code) for code in codes)
        lines.append('  });')
    block = '\n'.join(lines)
    start, end = '  // BEGIN GENERATED FLAGS\n', '\n  // END GENERATED FLAGS'
    if source.count(start) != 1 or source.count(end) != 1:
        raise SystemExit('Missing or duplicate flag markers.')
    before, tail = source.split(start)
    current, after = tail.split(end)
    if current != block:
        if not args.write:
            raise SystemExit('Flag data differs. Inspect before using --write.')
        script.write_text(before + start + block + end + after, encoding='utf8', newline='\n')
    print(f'{len(codes)} offline SVGs, country-flag-icons 1.6.22')


if __name__ == '__main__':
    main()
