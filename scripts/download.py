"""Download the dated public K-apt workbook using the K-apt board attachment form."""
import hashlib
import http.cookiejar
import re
import sys
import urllib.parse
import urllib.request
import zipfile
from io import BytesIO
from pathlib import Path


def fetch_workbook():
    base = "https://www.k-apt.go.kr"
    board = base + "/web/board/webReference/boardList.do"
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    with opener.open(board, timeout=30) as response:
        page = response.read().decode("utf-8")
    token = re.search(r'name="_csrf" value="([^"]+)"', page).group(1)
    # First attachment of "K-apt 관리비공개의무단지 기본정보(2026.12.11.)".
    request = urllib.request.Request(
        base + "/board/getFileDownload.do?seq=138134&boardType=03",
        data=urllib.parse.urlencode({"fileNum": "1", "_csrf": token}).encode(),
        headers={"Referer": board},
    )
    with opener.open(request, timeout=90) as response:
        data = response.read()
    if not zipfile.is_zipfile(BytesIO(data)):
        raise ValueError("K-apt did not return the XLSX workbook")
    return data


if __name__ == "__main__":
    target = Path(sys.argv[1] if len(sys.argv) > 1 else "kapt-20261211.xlsx")
    file_data = fetch_workbook()
    target.write_bytes(file_data)
    print(hashlib.sha256(file_data).hexdigest(), target)
