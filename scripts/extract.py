"""Read the pinned K-apt weekly release and export just the fields needed by the map.

The workbook stores inline strings and claims its sheet dimensions are A1 even
though it contains 21,828 data rows. Stream every row from the worksheet XML.
No third-party packages are required. The input file is never altered.
"""
import argparse
import collections
import datetime
import decimal
import hashlib
import json
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

SHA256 = "f462caf5beb8d7e1206a1d358381301e62e75a690f1e4f137e2db79a77183893"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
FIELDS = {
    "province": "시도", "district": "시군구", "eup": "읍면", "dong": "동리",
    "code": "단지코드", "name": "단지명", "address": "법정동주소", "road": "도로명주소",
    "raw": "시공사", "date": "사용승인일", "units": "세대수",
}
REGIONS = ("서울특별시", "경기도", "인천광역시")


def read_rows(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA256:
        raise ValueError("원본 SHA-256이 2026-12-11 공개본과 다릅니다.")
    with zipfile.ZipFile(path) as book, book.open("xl/worksheets/sheet1.xml") as data:
        for _, element in ET.iterparse(data):
            if element.tag != NS + "row":
                continue
            row = {}
            for cell in element:
                col = re.sub("[0-9]+$", "", cell.get("r"))
                if cell.get("t") == "inlineStr":
                    row[col] = "".join(cell.itertext())
                elif cell.find(NS + "v") is not None:
                    raise ValueError("Unexpected cell format " + cell.get("r"))
            element.clear()
            yield row


def prepare(source, output):
    rows = read_rows(source)
    next(rows)  # 1행은 안내문
    header = {name: col for col, name in next(rows).items()}
    selected = []
    by_type = collections.Counter()
    total = 0
    codes = set()
    for row in rows:
        total += 1
        province = row[header["시도"]]
        category = row.get(header["단지분류"], "")
        if province not in REGIONS:
            continue
        by_type[province, category] += 1
        if category not in ("아파트", "주상복합"):
            continue
        item = {key: row.get(header[field], "") for key, field in FIELDS.items()}
        item["category"] = category
        if not item["code"] or item["code"] in codes:
            raise ValueError("단지코드 누락 또는 중복 " + item["code"])
        codes.add(item["code"])
        units = decimal.Decimal(item["units"])
        if units < 0 or int(units) != units:
            raise ValueError("세대수 오류 " + item["code"])
        item["units"] = int(units)
        item["date"] = datetime.datetime.strptime(item["date"], "%Y%m%d").date().isoformat()
        selected.append(item)
    print("전국", total, "수도권 아파트·주상복합", len(selected))
    for region in REGIONS:
        for category in ("아파트", "주상복합"):
            local = [r for r in selected if r["province"] == region and r["category"] == category]
            print(region, category, len(local), "단지", sum(r["units"] for r in local), "가구",
                  "0가구 단지", sum(r["units"] == 0 for r in local))
        print({k or "미분류": n for (p, k), n in by_type.items() if p == region})
    if total != 21828 or collections.Counter(r["category"] for r in selected) != {"아파트": 8905, "주상복합": 729}:
        raise ValueError("예상한 원본 건수와 일치하지 않습니다.")
    output.write_text(json.dumps(selected, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path, nargs="?", default=Path("kapt-20261211.xlsx"))
    parser.add_argument("output", type=Path, nargs="?", default=Path("capital.json"))
    args = parser.parse_args()
    prepare(args.source, args.output)
