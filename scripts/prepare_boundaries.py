"""Build browser-ready district boundaries. Requires Python 3.10+, shapely 2.1.2.

Source and licence: https://github.com/vuski/admdongkor/blob/master/LICENSE-DATA
The output is CC BY 4.0. Keep the original SGIS KOGL Type 1 attribution.
"""
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re
import sys
from urllib.request import urlopen

import shapely as sh
from shapely import affinity
from shapely.geometry import mapping, shape

DATE = "20261001"
REVISION = "078ef4ac13b8bfeb215d2eabace49f4fdea71d5e"
SHA256 = "843ece3a0b3429742cd4a1b699cc13987a88b5e5401f382e7fdaaa194ea5e605"
URL = f"https://raw.githubusercontent.com/vuski/admdongkor/{REVISION}/ver{DATE}/HangJeongDong_ver{DATE}.geojson"


def load():
    data = Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urlopen(URL, timeout=90).read()
    assert hashlib.sha256(data).hexdigest() == SHA256
    districts, names = defaultdict(list), {}
    for item in json.loads(data)["features"]:
        attrs = item["properties"]
        if attrs["sido"] not in ("11", "28", "41"):
            continue
        code = attrs["sgg"]
        assert code == attrs["adm_cd2"][:5]
        name = re.sub(r"시\s*(?=.+구$)", "시 ", attrs["sggnm"])
        names[code] = {"code": code, "sido": attrs["sidonm"], "name": name}
        geom = shape(item["geometry"])
        districts[code].append(geom if geom.is_valid else geom.buffer(0))
    codes = sorted(districts)
    assert [sum(code.startswith(prefix) for code in codes) for prefix in ("11","28","41")] == [25,11,47]
    return [names[c] for c in codes], [sh.union_all(districts[c]) for c in codes]


def label(g, code):
    # Select a point well inside the largest polygon, favouring the mainland
    # viewport for Ongjin-gun. Islands remain at their true coordinates.
    regions = list(sh.get_parts(g))
    if code == "28720":
        regions = [p for p in regions if p.centroid.x > 126.12]
    island = max(regions, key=lambda p: p.area)
    projected = affinity.scale(island, 88000, 111000, origin=(0, 0))
    x, y = sh.maximum_inscribed_circle(projected, tolerance=10).coords[0]
    return [round(x / 88000, 5), round(y / 111000, 5)]


def main():
    props, geoms = load()
    # Match nearby vertices along inconsistent shared edges before simplifying
    # all districts together. A 0.00004° limit is under 4.5 m in this area.
    merged = sh.set_precision(geoms, 0.00001)
    edge_points = sh.union_all(sh.coverage_invalid_edges(merged))
    merged = sh.snap(merged, edge_points, 0.00004)
    assert sh.coverage_is_valid(merged) and sh.is_valid(merged).all()
    simplified = sh.coverage_simplify(merged, tolerance=0.00075)
    simplified = sh.orient_polygons(sh.set_precision(simplified, 0.00001))
    assert sh.coverage_is_valid(simplified)
    errors = abs(sh.area(simplified) / sh.area(geoms) - 1)
    assert errors.max() < 0.005
    print("Districts:", len(props), "Max relative area error:", errors.max())
    print("Coordinates:", sh.get_num_coordinates(geoms).sum(), "->", sh.get_num_coordinates(simplified).sum())
    features = []
    for meta, g in zip(props, simplified):
        assert g.is_valid and not g.is_empty
        meta["center"] = label(g, meta["code"])
        assert sh.contains_xy(g, *meta["center"])
        features.append({"type": "Feature", "properties": meta, "geometry": mapping(g)})
    result = {
        "type": "FeatureCollection",
        "date": "2026-10-01",
        "source": "통계청 통계지리정보서비스(SGIS, https://sgis.kostat.go.kr) 행정동 경계 (공공누리 제1유형) · 가공 vuski/admdongkor (https://github.com/vuski/admdongkor) · 수도권 시군구 병합 및 단순화",
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "features": features,
    }
    dest = Path(sys.argv[2] if len(sys.argv) > 2 else "districts.geojson")
    dest.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(dest, dest.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
