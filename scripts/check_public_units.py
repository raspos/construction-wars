"""Recount homes from MOLIT's 2026-01 public housing records. No prices are saved.

Download the original ZIP from https://www.data.go.kr/data/3073746/fileData.do
Run: python scripts/check_public_units.py path/to/zip
"""
import argparse
import collections
import csv
import hashlib
import json
from pathlib import Path
import zipfile

SHA256 = "f390e310b10b777ea2c456cb61682a656e94313bcfac99d6e910f4b07a8e87a6"
TOTAL = 15_851_336
BASE = Path(__file__).resolve().parent


def require(condition, issue):
    if not condition:
        raise ValueError(issue)


def scan(stream, roads):
    """Select complete CSV lines by the road column, without extracting the 3.5 GB file."""
    fields = next(csv.reader([stream.readline().decode("utf-8-sig")]))
    require(len(fields) == 21 and fields[17:20] == ["단지코드", "동코드", "호코드"], fields)
    end = b""
    n = 0
    needles = [b',"' + road.encode() + b'",' for road in roads]
    while chunk := stream.read(8 * 1024 * 1024):
        block, _, end = (end + chunk).rpartition(b"\n")
        n += block.count(b"\n") + 1
        if b'"2026","01","41' not in block and b'"2026","01","28' not in block:
            continue
        for needle in needles:
            i = block.find(needle)
            while i >= 0:
                start = block.rfind(b"\n", 0, i) + 1
                stop = block.find(b"\n", i)
                if stop == -1:
                    stop = len(block)
                values = next(csv.reader([block[start:stop].decode().strip()]))
                require(len(values) == len(fields), "Unexpected record")
                yield dict(zip(fields, values))
                i = block.find(needle, stop)
    require(not end and n == TOTAL, f"Source row count {n}")


def check(zip_path):
    digest = hashlib.sha256()
    with zip_path.open("rb") as src:
        for block in iter(lambda: src.read(1024 * 1024), b""):
            digest.update(block)
    require(digest.hexdigest() == SHA256, "Expected MOLIT January 2026 ZIP")
    reviews = json.loads((BASE / "unit-reviews.json").read_text(encoding="utf-8"))
    targets, seen, counted = {}, set(), collections.defaultdict(collections.Counter)
    per_home = set()
    for code, doc in reviews.items():
        if "recheck" not in doc:
            continue
        for group in doc["recheck"]["publicRecords"]["groups"]:
            key = (group["road"], group["complex"])
            require(key not in targets, key)
            targets[key] = code, group
    require(len(targets) == 13, len(targets))
    with zipfile.ZipFile(zip_path) as archive:
        csv_file = max(archive.infolist(), key=lambda e: e.file_size)
        with archive.open(csv_file) as src:
            for r in scan(src, {road for road, _ in targets}):
                key = r["도로명주소"], r["단지코드"]
                require(key in targets, key)
                code, group = targets[key]
                require((r["법정동코드"], r["본번"], r["부번"], r["단지명"]) ==
                        (group["legal"], group["lot"], group["sub"], group["name"]), key)
                token = (key[1], r["동코드"], r["호코드"])
                home = (code, r["동명"].removesuffix("동"), r["호명"])
                require(token not in seen and home not in per_home, f"Duplicate in {code}")
                seen.add(token)
                per_home.add(home)
                counted[key][r["동명"]] += 1
    for key, (code, group) in targets.items():
        require(counted[key] == group["buildings"], key)
    for code in sorted({c for c, _ in targets.values()}):
        units = sum(sum(counted[k].values()) for k, (c, _) in targets.items() if c == code)
        require(units == reviews[code]["units"], code)
        print(code, units)
    require(len(per_home) == 4543, len(per_home))
    print(f"{len(targets)} groups, {len(per_home)} distinct homes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", type=Path)
    check(parser.parse_args().zip)
