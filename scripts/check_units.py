"""Cross-check the 2026-12-11 K-apt unit counts against the October disclosure tables.

Run from the repository root with a folder of K-apt HTML files as argument.
For 11.html, 41.html and 28.html, use the matching bjdCode in
https://www.k-apt.go.kr/cmmn/introMmentPop.do?bjdCode=11&searchOccuDate=202610&upYn=Y
"""
import html
import json
import re
import sys
from collections import defaultdict
from pathlib import Path


def compact(text):
    return re.sub(r'\s+', '', text)


def table(path):
    rows = defaultdict(list)
    content = path.read_text(encoding='utf-8')
    for row in re.findall(r'<tr[^>]*>(.*?)</tr>', content, re.S):
        cells = [html.unescape(c).strip() for c in re.findall(r'<td[^>]*>(.*?)</td>', row, re.S)]
        if len(cells) == 6:
            rows[compact(cells[0]), cells[3]].append(cells)
    if not rows:
        raise ValueError(f'Empty disclosure table: {path}')
    return rows


def check(rows, apartments):
    used = set()
    conflicts = {}
    for apt in apartments:
        matches = [row for row in rows[compact(apt['name']), apt['date']]
                   if apt['district'] in row[5] and apt['dong'] and apt['dong'] in row[5]]
        if len(matches) != 1 or not matches[0][2].replace(',', '').isdigit():
            continue
        row = matches[0]
        if tuple(row) in used:
            raise ValueError(f"Duplicate match: {apt['code']}")
        used.add(tuple(row))
        units = int(row[2].replace(',', ''))
        if units != apt['units']:
            conflicts[apt['code']] = [apt['units'], units]
            if compact(row[5]) not in compact(apt['address']):
                print('Check address', apt['code'], apt['address'], row[5])
    return {'matched': len(used), 'unmatched': len(apartments) - len(used), 'conflicts': conflicts}


if __name__ == '__main__':
    data = json.loads(Path('data/apartments.json').read_text(encoding='utf-8'))
    result = {}
    for area in ('11', '41', '28'):
        apts = [r for r in data if r['area'].startswith(area)]
        records = table(Path(sys.argv[1], area + '.html'))
        result[area] = part = check(records, apts)
        print(area, part['matched'], part['unmatched'], len(part['conflicts']))
    Path('scripts/unit-checks.json').write_text(json.dumps(result, indent=1) + '\n', encoding='utf-8')
