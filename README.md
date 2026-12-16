# 건설삼국지 建設三國志

[지도 열기](https://raspos.github.io/construction-wars/) · [시군구별 시공사 대조](https://raspos.github.io/construction-wars/audit.html) · [데이터브루](https://databrew.co.kr/)

국토교통부 K-apt의 2026년 12월 11일 수도권 아파트·주상복합 9,634단지를 집계했습니다. 시군구, 법정동·읍면·리, 서울·경기·인천의 21개 권역과 수도권 1·2기 신도시 15곳에서 업체별 시공 가구 수와 점유율을 비교할 수 있습니다.

## 건설사 세력 지도와 맞대결

- [GS건설 세력 지도](https://raspos.github.io/construction-wars/?builder=GS건설)에서 회사명을 눌러 다른 건설사를 검색할 수 있습니다. 지도 색상 기준은 가구 수와 점유율 중에서 고릅니다. 시군구별 실적에서 점유율 상위 10곳, 가구 수 상위 10곳, 1위 지역을 보고 전체 명단도 펼칠 수 있습니다. 공동 1위를 포함합니다. ‘최초 승인’은 선택한 범위의 현존 단지 중 사용승인일이 가장 이른 단지입니다.
- [현대건설 대 삼성물산](https://raspos.github.io/construction-wars/?builder=현대건설&vs=삼성물산)에서 첫 번째 회사가 앞서면 붉은색, 두 번째 회사가 앞서면 파란색입니다. 두 회사 모두 실적이 있고 가구 수가 같으면 보라색, 모두 0가구면 회색입니다. 시군구별 우세 횟수는 두 회사만 비교합니다. 지역의 전체 1위 여부와는 다릅니다.
- [GS건설 대 대우건설](https://raspos.github.io/construction-wars/?builder=GS건설&vs=대우건설)에서 기간을 [최근 10년](https://raspos.github.io/construction-wars/?builder=GS건설&vs=대우건설&years=10)으로 바꾸면 우세한 회사가 달라집니다. ‘접전순’은 두 회사 모두 실적이 있는 곳을 가구 수 차이가 작은 순으로 정렬합니다. ‘전체’에는 실적 없는 곳도 나옵니다.
- [지도 색상](compare.mjs)은 선택 범위에서 최대값 대비 가구 수·점유율 또는 두 회사 간 가구 수 차이의 제곱근을 5단계로 나눕니다. 범위가 달라지면 색의 기준도 달라집니다. 신도시나 인천 권역은 해당 경계 안의 단지만 합산합니다. 다른 동네는 시군구 경계 위에 선택한 동네의 통계를 표시합니다.
- [집계](battle.mjs)는 기본 순위와 같은 주택 유형·기간·가구 수 보정·공동시공 배분을 적용합니다. 두 업체가 함께 참여한 단지는 각 업체가 인정받은 물량만 반영합니다. 점유율의 분모에는 시공사 미확인·공동시공 미배분 물량이 포함됩니다.
- 결과 공유 링크에는 회사, 지역, 주택 유형, 기간, 색상 기준과 정렬 조건을 담습니다. 모바일은 지원되는 기기에서 공유 창을 열고, PC에서는 링크를 복사합니다.

## 자료 범위

[국토교통부 공동주택 단지 기본 정보](https://www.data.go.kr/data/15073271/fileData.do)에서 연결하는 [K-apt 자료실](https://www.k-apt.go.kr/web/board/webReference/boardList.do) 기본정보 탭의 **K-apt 관리비공개의무단지 기본정보(2026.12.11.)**를 사용했습니다. 게시물 번호 138134의 첫 번째 엑셀 첨부 파일입니다. 원본 SHA-256은 `f462caf5beb8d7e1206a1d358381301e62e75a690f1e4f137e2db79a77183893`입니다.

전국 21,828행에서 시도가 서울특별시·경기도·인천광역시이고 단지분류가 ‘아파트’인 8,905단지와 ‘주상복합’ 729단지를 골랐습니다. 주상복합의 원자료는 서울 369곳 116,338가구, 경기 304곳 102,755가구, 인천 56곳 24,015가구입니다. 단지 기본정보의 ‘세대수’를 썼고 상가 수는 더하지 않았습니다. 미등록 소규모 단지와 도시형 생활주택(주상복합) 43곳 등 별도 분류는 제외했습니다. [아파트만 집계](https://raspos.github.io/construction-wars/?housing=apt)할 수도 있습니다. 기준일에 남아 있는 단지는 해당 주의 등록 명단으로 판단했습니다. 실제 철거 여부나 등기 현황은 독립 조사하지 않았습니다. 원자료는 관리 주체가 입력하므로 변경 반영이 늦거나 실제 시공 계약과 다를 수 있습니다.

| 지역 | 단지 수 | 기본정보 가구 수 | 보정 후 가구 수 | 시공사 확인 단지 | 단지 확인율 | 미확인 가구 | 미배분 공동시공 가구 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 서울 | 3,110 | 1,745,123 | 1,745,849 | 2,894 | 93.05% | 161,205 | 38,869 |
| 경기 | 5,415 | 3,544,983 | 3,550,486 | 5,200 | 96.03% | 167,602 | 96,076 |
| 인천 | 1,109 | 768,602 | 764,423 | 1,053 | 94.95% | 53,214 | 10,449 |
| 수도권 | 9,634 | 6,058,708 | 6,060,758 | 9,147 | 94.94% | 382,021 | 145,394 |

미확인·미배분은 보정 후 가구 수입니다. [기본정보 집계](data/coverage.json)와 [보정 후 집계](data/coverage-reviewed.json)를 분리했습니다. 원래 가구 수는 `apartments.json`의 `units`에 남습니다. 지도와 공공기관 대조 화면에서는 `reviewedRows()`가 가구 수 검토 기록을 적용합니다.

단지코드는 9,634개 모두 고유합니다. 다른 코드로 등록된 유사 단지는 별도로 유지했으므로 중복 등록 가능성이 있습니다. 세대수 0인 서울 4곳과 경기 2곳 중 2곳을 추가로 확인했습니다. 나머지 4곳은 단지 수에만 반영했습니다. 법정동리 공란은 읍면, 도로명주소 공란은 법정동주소로 조회할 수 있습니다.

주상복합은 기존 아파트 공공기관 대조와 분리해 [5개 단지의 표기](scripts/mixed-reviews.json)를 별도 검토했습니다. 단지 정보가 일치해도 두 포털이 같은 정보를 사용할 수 있습니다. 고잔주공6단지처럼 대조 자료와 가구 수가 다를 때는 단지 기본정보의 가구 수를 유지했습니다.

## 2026년 12월 16일 공공기관 명의 시공사 대조

기존 순위에서 공공기관 명의로 집계한 333개 단지 335,163가구를 추렸습니다. LH 134곳, 대한주택공사 138곳, SH 40곳과 기타 공사·공단·지자체 사업부서 21곳입니다. ‘주택공사’처럼 불완전한 명칭, 지자체명, 복수 기관·업체 등 관련 기록 52곳 51,897가구도 별도로 대조했습니다. 법률상 공공기관 지정 여부를 판정한 목록은 아닙니다.

1. 원본 단지코드로 시공사와 시행사를 함께 읽고, 두 항목의 순서를 임의로 바꾸지 않았습니다. [네이버 단지번호 후보를 찾는 데 쓴 색인](https://github.com/APT-Rank/realrankus_241023/tree/237eb628e59587a17ca0a3867e69c66ee600bf69/theme/202612)은 공공기관 시공사 대조에서 위치 확인에만 사용했습니다. 네이버페이 부동산 단지정보·임대공고와 KB부동산 단지정보는 단지별 링크에서 확인할 수 있습니다.
2. 공공기관 333곳 중 네이버페이에서 후보를 확인한 곳은 265곳, KB는 261곳, 양쪽 후보가 있는 곳은 260곳입니다. 가구 수나 주소가 달라 배제한 후보도 포함합니다. 자료가 없는 임대 단지 등에는 검색 미확인으로 표시했습니다. 모집공고는 해당 회차 공급량과 단지 총가구 수를 구별했습니다.
3. 주소·가구 수·사용승인일을 대조했습니다. 날짜 차이가 작은 건과 분양·임대 합산 단지는 근거를 별도로 표시했습니다. 포털끼리 정보가 같아도 공동시공이나 다른 회사가 참여했다는 근거가 있으면 단독 실적으로 잡지 않았습니다. 공사 지분은 담당 가구 수로 바꾸지 않았습니다.
4. [판정 목록](scripts/contractors.json)에 단지코드별 시공사 원문과 시행사, 보정 전후 값, 분류 이유, 대조 상태와 참고 링크를 저장했습니다. ‘자료 확인’에는 공고문·발주 자료·기업 공시·당시 보도 등을 썼습니다. ‘포털 일치’는 두 서비스가 같은 정보를 쓸 수 있으므로 잠정치입니다. 사업주체와 실제 시공사를 구분하기 어려운 경우는 ‘보류’하고 미확인으로 처리했습니다. 컨소시엄이 확인된 경우는 공동시공을 유지합니다.
5. [비교 화면](https://raspos.github.io/construction-wars/audit.html?view=changed)에서 보류 건에 종전 집계를 적용하는 선택란을 켜면 확인한 단지의 보정 효과만 비교할 수 있습니다. 지도는 발주처의 직접 시공을 입증하지 못한 물량을 개별 회사 순위에서 제외합니다. 두 경우 모두 전체 가구 수와 점유율 분모는 같습니다.

### 보류 단지 재조사

최초 보정본 `866ba9f`에서 유보한 SH 14곳과 경기·인천 8곳의 사업 자료를 다시 확인했습니다. [추가 확인한 10개 단지](https://raspos.github.io/construction-wars/audit.html?review=new)의 12,322가구를 미확인에서 개별 회사 및 공동시공으로 옮겼습니다. SH 명의 40개 단지 중 18곳은 개별 업체, 10곳은 공동시공, 12곳은 미확인입니다. 현재 균등 추정과 주상복합을 적용한 상태에서 아파트 공공기관 대조 효과를 비교하면 전체 기간 13곳, 최근 10년 2곳의 1위가 달라집니다. 보류 단지를 원래대로 집계하면 전체 기간 9곳입니다. 아파트만 선택하면 전체 기간 13곳, 최근 10년 0곳입니다. 보정 전후에 같은 주택 유형을 사용하고 시공사 대조에서 새로 확인한 참여사는 보정 후에만 반영합니다.

공공기관 명의 333곳 중 41곳 38,135가구는 추가 자료를 확인했습니다. 147곳 128,541가구는 포털 일치에 따른 잠정 집계이며 145곳 169,217가구는 보류했습니다. 보정 후 공공기관 명의 단지는 335,893가구입니다. [안산 그린빌11단지](https://raspos.github.io/construction-wars/?apt=A42586606)는 34가구에서 876가구로 수정하고 [KB부동산](https://kbland.kr/se/c/12311)과 네이버페이 기존 대조 기록에 일치하는 제이알종합건설로 잠정 집계했습니다. 네이버페이 원문은 재접속 시 열리지 않았습니다. 최근 10년 준공 19곳 16,111가구는 모두 추가 자료가 있습니다. 이 중 양주회천 A18·화성능동 B-1·시흥장현 A-12는 공동시공 집계가 유지되며 근거를 보강했습니다.

인천 포레시안은 대한주택공사와 체결한 [서희건설 1공구](https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20071130900017), [진흥기업 2공구](https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20071130800003), [동양건설산업 3공구](https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20071204800245)의 계약 공시를 확인했습니다. 공구별 가구 수는 [라비채 납품 실적](https://laviche1.cafe24.com/shopinfo/result3.html)에서 각각 963·1,208·1,037가구로 확인했습니다. 합계는 3,208가구입니다. 1공구는 [건설사 실적](https://www.seohee.co.kr/home/seohees/base/v2.seohee.sub02/v2.seohee.sub01.v5.php)으로도 검증했습니다. 2·3공구 가구 수는 납품사 기록에 의존합니다. 별도 4공구는 합산하지 않았습니다.

## 가구 수 대조

[2026년 10월 관리비 공개표](https://www.k-apt.go.kr/cmmn/introMmentPop.do?bjdCode=41&searchOccuDate=202610&upYn=Y)에서 단지명과 사용승인일이 일치하고 주소에 시군구와 동리가 포함되는 단지를 대조했습니다. 9,609개 단지가 일대일로 연결됐고 25곳은 대조할 수 없었습니다. [가구 수가 다른 79곳](scripts/unit-checks.json) 중 차이가 200가구 이상이거나 기본정보가 0가구인 단지를 우선 살폈습니다. 처음 24곳을 고친 뒤 나머지 55곳을 검토했습니다. [단지별 판정](scripts/unit-reviews.json) 79건 중 66곳의 가구 수를 수정하고 13곳의 원래 값을 유지했습니다. 주상복합은 보정 후 242,099가구입니다.

### 추가 55곳 검토

[단지별 대조표와 출처 내려받기](data/unit-comparison.csv)에서 단지코드·기본정보·관리비 표·네이버 연계 자료·KB·최종 집계·판정 근거를 비교할 수 있습니다. 55곳의 기본정보는 26,905가구입니다. 42곳을 보정하고 13곳을 유지해 26,230가구로 675가구 줄었습니다. `88d3497`과 비교하면 전체·최근 10년 모두 83개 시군구의 1위가 그대로입니다.

- KB부동산에서 52곳을 확인했습니다. 해당 단지를 특정할 수 없었던 임대 단지 3곳은 공공임대 자료를 대조했습니다. 네이버페이 부동산의 원문 접속이 제한돼 45곳은 [단지번호 연계 색인](https://github.com/APT-Rank/realrankus_241023/tree/237eb628e59587a17ca0a3867e69c66ee600bf69/theme/202612)과 과거 자료 등으로 비교했습니다. 나머지 10곳은 네이버 가구 수를 확인하지 못했습니다. 단지번호만 확인한 곳에는 가구 수를 입력하지 않았습니다.
- 지번과 사용승인일을 대조하고 분양·임대 분리 관리, 주택 유형 및 여러 관리코드를 확인했습니다. 홍제유원하나는 전체 704가구 중 별도 등록된 임대 150가구를 빼고 554가구를 반영했습니다. [테헤란로대우아이빌](https://raspos.github.io/construction-wars/?apt=A13528005)은 두 포털 쪽 자료에서 371가구로 나오지만 관리비 표와 서울시·건축물 자료에 맞춰 372가구로 집계했습니다.
- 원래 값은 보존하고 지도·랭킹·출처 화면에서 같은 판정을 적용합니다. 추가 검토에서 시공사를 확인한 경우 근거를 함께 남겼습니다. 공공기관의 직접 시공 근거가 없고 실제 업체가 불명확하면 미확인으로 남겼습니다.

### 2026년 12월 17일 포털 미확인 단지 재검증

네이버페이 부동산에서 가구 수를 확인하지 못한 10곳 중 3곳은 KB부동산에서도 확인되지 않았습니다. [10곳의 대조표](data/unit-recheck.csv)에 두 포털의 확인 여부와 단지별 근거를 구분해 실었습니다. 기본정보 4,526가구, 10월 관리비 공개표 4,582호, 검증한 주택 수는 **4,543가구**입니다. 10곳 모두 앞선 보정 결과와 일치해 추가 변경은 없습니다.

[국토교통부 2026년 1월 1일 기준 공동주택 호별 공시자료](https://www.data.go.kr/data/3073746/fileData.do) 15,851,336행에서 도로명주소와 공시 단지코드로 대상을 추출했습니다. 법정동코드·지번·단지명까지 확인하고 동·호 명칭과 공시 동·호 코드를 각각 검사했습니다. 10곳에 도로명주소와 공시 단지코드 조합이 13개입니다. 분당목련1은 도로명주소 2개에 걸쳐 기존·증축 단지코드 2개가 각각 존재합니다. 시흥장현19는 도로명주소, 단지명, LH 공고가 일치하고 K-apt 지번과 공시 지번이 다릅니다. 공시자료와 K-apt의 기준일이 달라 이미 사용승인을 받은 이 10곳만 확인했습니다.

| 단지 | 네이버 | KB | 기본정보 | 관리비 표 | 공시 주택 수 | 공시 단지코드 |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| [야탑분당목련1](https://raspos.github.io/construction-wars/?apt=A10027088) | 미확인 | 미확인 | 1,460 | 1,494 | **1,460** | 255512 · 20346653 |
| [엘에이치 시흥장현19단지](https://raspos.github.io/construction-wars/?apt=A10024619) | 미확인 | 미확인 | 675 | 671 | **671** | 20412396 |
| [화성향남서봉마을2단지](https://raspos.github.io/construction-wars/?apt=A44592107) | 미확인 | 미확인 | 702 | 704 | **704** | 20305306 |
| [비버리씨티관리](https://raspos.github.io/construction-wars/?apt=A10021815) | 미확인 | 124 | 143 | 124 | **124** | 20299448 |
| [베르우스M](https://raspos.github.io/construction-wars/?apt=A10025436) | 미확인 | 201 | 230 | 201 | **201** | 20385424 |
| [서정트인자리애2차](https://raspos.github.io/construction-wars/?apt=A10026698) | 미확인 | 180 | 202 | 180 | **180** | 20357247 |
| [오산랜드마크원](https://raspos.github.io/construction-wars/?apt=A44770906) | 미확인 | 168 | 168 | 172 | **168** | 20164520 |
| [휴먼시아꽃뫼마을1단지](https://raspos.github.io/construction-wars/?apt=A46501306) | 미확인 | 748 | 638 | 748 | **748** | 20113240 |
| [스위트홈아파트](https://raspos.github.io/construction-wars/?apt=A10025935) | 미확인 | 168 | 189 | 168 | **168** | 20346682 |
| [여주월드타워](https://raspos.github.io/construction-wars/?apt=A10021475) | 미확인 | 119 | 119 | 120 | **119** | 20357816 |

- [주택관리공단 상가 목록](https://www.kohom.or.kr/moffice/0215001/MM002004.do?page=1)의 분당목련1 상가 34실과 주택 1,460가구를 더하면 관리비 표 1,494호가 됩니다. [하남풍산1단지와 2단지](https://www.kohom.or.kr/branch/322000/index.do)는 각각 748가구와 638가구입니다. 수치가 일치해도 원래 입력 경위는 단정할 수 없습니다.
- 이번 검증의 범위는 주택 수입니다. 시흥장현19단지는 [LH가 공개한 6공구 수급자](https://lh.or.kr/boardDownload.es?bid=0033&list_no=644905&seq=1#page=1)가 새한건설로 K-apt의 대광건영과 다릅니다. 공시자료로는 실제 회사별 담당 물량을 구별할 수 없어 시공사 집계에는 손대지 않았습니다. 분당목련1의 증축 220가구도 단지 단위 최초 승인일과 시공사 원문이 적용됩니다.
- 공공데이터포털의 원본 ZIP을 내려받아 `python scripts/check_public_units.py 원본경로.zip`으로 [재검산](scripts/check_public_units.py)할 수 있습니다. 원본 SHA-256은 `f390e310b10b777ea2c456cb61682a656e94313bcfac99d6e910f4b07a8e87a6`입니다. 저장소에는 호별 원자료 대신 공시 단지코드와 동별 합계만 보존합니다.

### 앞선 보정 결과

`c7bae91`에서 `88d3497`로 갱신할 때는 전체 기간 83개 시군구 중 두 곳에서 1위가 바뀌었습니다.

- [인천 미추홀구](https://raspos.github.io/construction-wars/?region=28177)는 주안 더월드스테이트의 벽산건설·풍림산업 2개사에 각각 1,580가구를 추정 배분하고 관교풍림 300가구를 확인해 풍림산업이 SK에코플랜트를 앞섰습니다.
- [인천 영종구](https://raspos.github.io/construction-wars/?region=28155)는 영종화성파크드림2차가 기본정보에 4,990가구로 기재됐으나 [정부 특별공급 안내](https://mss.go.kr/common/board/Download.do?bcIdx=1018356&cbIdx=246&streFileNm=7635d166-04e7-4f7e-b29a-4c2a097c4a1d.pdf#page=1)와 [KB부동산](https://kbland.kr/se/c/49322), 관리비 표에서 499가구로 확인됐습니다. 화성개발에서 대우건설로 바뀌었고 최근 10년에도 결과가 같습니다.

## 순위와 해석

초기 공동시공 미배분 189곳 중 39곳 43,762가구는 참여사를 확인해 균등 배분하고, 4곳 1,072가구는 원문에 함께 적힌 조합을 제외하고 KB부동산에서 확인한 건설사에 배정했습니다. 균등 추정 가구를 전부 미배분으로 돌릴 때와 비교하면 주상복합 포함 기준 1위가 전체 기간 11곳, 최근 10년 8곳에서 달라집니다. 순위 위의 ‘1위 비교’에서 비교할 수 있습니다.


- 전체는 원자료 사용승인일 최솟값인 1968.05.30부터 기준일까지입니다. 최근 10년은 2016.12.12부터 2026.12.11까지 양 끝 날짜를 포함해 2,158단지 1,736,123가구입니다. 동일한 명단에 사용승인일 필터를 적용합니다.
- [집계 코드](stats.mjs)는 선택한 지역·기간에서 개별 시공사별 가구 수를 내림차순으로 정렬하고 동률이면 같은 순위로 표시합니다. 대표 단지는 해당 시공사의 시공 가구 수가 가장 많은 단지입니다. 점유율은 미확인과 미배분 공동시공까지 포함한 전체 가구 수 기준입니다.
- [시공사 원문](data/apartments.json)의 `raw` 필드에 [표기 정리](scripts/normalize.mjs)를 적용한 뒤 코드별 대조 결과를 반영했습니다. 단지명·브랜드·시행사로 시공사를 추론하지 않습니다. 개인명 한 곳을 가렸습니다.
- [공동시공·미확인 검토 목록](scripts/classification.json)은 이 스냅숏의 원문과 정확히 일치시키며 공백, 조합·브랜드 단독 표기, 날짜·숫자, 회사를 특정하기 어려운 약칭은 미확인으로 처리합니다. 확인율은 미확인 단지를 뺀 단지 수 ÷ 전체 단지 수입니다. 공동시공으로만 확인된 단지도 포함합니다.
- 수서가람은 동원건설과 두산건설에 각 248가구를, 포레시안은 위의 공구별 실적을 적용했습니다. [성산시영의 시공사별 가구 수](https://www.hankyung.com/article/202309117862i)는 유원건설 1,260가구, 선경건설 1,120가구, 대우건설 1,330가구로 반영했습니다.
- [원문별 명단 검토](scripts/joint-raw.json)와 [단지별 근거](scripts/joint-sources.json)를 반영했습니다. 참여사만 식별되는 469단지 618,547가구는 2개사에 각 1/2, 3개사에 각 1/3 등 1/n씩 추정했습니다. n은 확인된 참여사 수입니다. 실제 분담 실적과 다를 수 있습니다. 업체별 합산은 공통분모의 정수로 계산하고 순위와 점유율을 정한 뒤 화면에서만 소수 둘째 자리로 반올림합니다.
- 업체명·참여 범위가 모호하거나 ‘외 2개사’ 등 전체 명단을 알 수 없는 147단지 145,394가구는 ‘공동시공 미배분’으로 한 번만 셌습니다. 공구·동 개수나 도급 지분율을 가구 수로 바꾸지 않았습니다.
- 법인 표기, 공백, 영문·한글 표기, 명백한 오기와 일부 사명 변경을 통합했습니다. 예시는 [럭키개발에서 LG건설로 변경](https://www.lge.co.kr/upload/IRCSR/2001_ConsolidatedAuditReport_Korean.pdf#page=15), [GS건설](https://www.gsenc.com/data/news/2018_4.pdf#page=76), [포스코이앤씨](https://www.poscoenc.com/ko/newsroom/times.aspx?s=54), [SK에코플랜트](https://news.skecoplant.com/board/1420), [DL건설](https://kind.krx.co.kr/external/2021/08/12/000461/20210812001159/11012.htm), [금호건설](https://kind.krx.co.kr/external/2024/03/18/001082/20240318004711/11011.htm)입니다. [한국토지주택공사 통합](https://www.lh.or.kr/menu.es?mid=a10702030100)과 [현대산업개발 분할](https://hdc-dvp.com/resource/file/index/privacy.pdf)처럼 법인이 달라진 경우는 원자료에 기재된 이름으로 구분합니다. 법인번호가 없어 모든 동명이사나 약칭을 식별할 수는 없습니다.

## 지도

[통계청 통계지리정보서비스(SGIS)](https://sgis.kostat.go.kr)에서 공공누리 제1유형으로 개방한 행정동 경계를 [vuski/admdongkor](https://github.com/vuski/admdongkor/tree/078ef4ac13b8bfeb215d2eabace49f4fdea71d5e/ver20261001)가 가공한 2026년 10월 1일 자료를 사용했습니다. 데이터브루가 수도권 83개 시군구로 병합하고 경계를 단순화했습니다. [경계 이용 조건](data/LICENSE-DATA) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

서울 25곳, 경기 47곳, 인천 11곳입니다. 경기 일반구는 상위 시를 함께 표시하고 인천은 개편된 구 이름을 사용합니다. 지도는 시군구 단위이며 더 작은 동네를 검색하면 해당 시군구를 강조하고 순위는 동네에 한정합니다. 옹진군 서쪽 먼 섬은 지도를 동쪽으로 끌면 보입니다.

## 권역과 신도시

지도 위에서 분류를 고르고 **1위 비교**를 누르면 전체 기간과 최근 10년의 1위를 함께 볼 수 있습니다. 아래 표는 주상복합 포함 기준입니다. 권역과 신도시의 [구성 지역·단지코드·근거](data/groups.json)를 공개합니다.

- 서울은 마용성·강남3구·한강라인·노도강·금관구와 [서울시 생활권계획](https://urban.seoul.go.kr/view/html/PMNU3040000001)의 5개 권역입니다. 한강라인은 마포·용산·성동·동작·광진·양천·영등포입니다. 강남4구로 검색하면 동남권이 나옵니다.
- 경기는 수용성(수원·용인·성남)과 [한국부동산원](https://www.reb.or.kr/reb/cm/cntnts/cntntsView.do?cntntsId=1033&mi=10333&statId=S234820263)의 7개 권역입니다. 일반구를 둔 시는 해당 시의 모든 구를 합칩니다. 인천은 송도동·청라동·영종구의 행정구역 기준입니다. 경제자유구역 경계와 차이가 있습니다. 권역은 겹치므로 서로 더하면 중복될 수 있습니다.
- 국토부의 [1기 신도시](https://www.molit.go.kr/USR/NEWS/m_71/lst.jsp/dtl.jsp?id=95090410&lcmspage=25) 5곳 383단지 284,214가구와 [수도권 2기 신도시](https://www.molit.go.kr/USR/policyData/m_34681/dtl.jsp?id=524) 10곳 573단지 492,034가구입니다. 중복 없이 총 956단지 776,248가구입니다. 1기 합산 1위는 BS한양 13,469가구, 2기 합산 1위는 대우건설 23,595가구입니다. 최근 10년에는 1기 8단지, 2기 346단지만 포함됩니다.
- 위례는 서울 송파구·성남시 수정구·하남시의 해당 지구를 합쳤습니다. [동탄 합산](https://raspos.github.io/construction-wars/?region=dongtan)과 양주의 [옥정](https://raspos.github.io/construction-wars/?region=okjeong)·[회천](https://raspos.github.io/construction-wars/?region=hoecheon) 세부 보기는 2기 합계에 중복 반영하지 않습니다. 운정은 운정1·2·3지구로 한정하고 교하지구와 내부 제외지를 뺐습니다.
- [국토교통부 택지정보 지구경계](https://www.data.go.kr/data/15072165/fileData.do)의 2026년 10월 고시 자료를 바탕으로 [지도용 경계](data/towns.geojson)를 만들었습니다. 725곳은 단지 좌표를, 231곳은 주소 대표점·지번·분리관리 자료 등을 대조했습니다. 대표점과 필지 전체의 포함 여부가 다를 수 있습니다. 사업계획의 공급 물량과 달리 기준일 K-apt 등록 단지만 셌습니다.

| 분류 | 권역·신도시 | 단지 | 가구 | 전체 1위 | 최근 10년 1위 |
| --- | --- | ---: | ---: | --- | --- |
| 서울 권역 | [마용성](https://raspos.github.io/construction-wars/?region=mayongseong) | 338 | 168,260 | 삼성물산 | GS건설 |
| 서울 권역 | [강남3구](https://raspos.github.io/construction-wars/?region=gangnam3) | 542 | 352,071 | 삼성물산 | 삼성물산 |
| 서울 권역 | [한강라인](https://raspos.github.io/construction-wars/?region=hangang) | 860 | 416,132 | 삼성물산 | GS건설 |
| 서울 권역 | [노도강](https://raspos.github.io/construction-wars/?region=nodogang) | 386 | 259,865 | 한신공영 | 롯데건설 |
| 서울 권역 | [금관구](https://raspos.github.io/construction-wars/?region=geumgwanggu) | 292 | 152,610 | 벽산건설 | 롯데건설 |
| 서울 권역 | [도심권](https://raspos.github.io/construction-wars/?region=central) | 154 | 67,201 | 삼성물산 | GS건설 |
| 서울 권역 | [동북권](https://raspos.github.io/construction-wars/?region=northeast) | 970 | 569,260 | 삼성물산 | GS건설 |
| 서울 권역 | [서북권](https://raspos.github.io/construction-wars/?region=northwest) | 377 | 186,734 | 현대건설 | GS건설 |
| 서울 권역 | [서남권](https://raspos.github.io/construction-wars/?region=southwest) | 930 | 471,278 | 현대건설 | 롯데건설 |
| 서울 권역 | [동남권](https://raspos.github.io/construction-wars/?region=southeast) | 679 | 451,376 | 삼성물산 | 삼성물산 |
| 경기 권역 | [수용성](https://raspos.github.io/construction-wars/?region=suyongseong) | 1,223 | 784,445 | GS건설 | 대우건설 |
| 경기 권역 | [경부1권](https://raspos.github.io/construction-wars/?region=gyeongbu1) | 700 | 481,500 | GS건설 | GS건설 |
| 경기 권역 | [경부2권](https://raspos.github.io/construction-wars/?region=gyeongbu2) | 1,017 | 645,020 | GS건설 | 대우건설 |
| 경기 권역 | [서해안권](https://raspos.github.io/construction-wars/?region=westcoast) | 1,548 | 1,085,280 | 대우건설 | GS건설 |
| 경기 권역 | [동부1권](https://raspos.github.io/construction-wars/?region=east1) | 651 | 402,735 | 대우건설 | GS건설 |
| 경기 권역 | [동부2권](https://raspos.github.io/construction-wars/?region=east2) | 149 | 63,938 | 현대건설 | GS건설 |
| 경기 권역 | [경의권](https://raspos.github.io/construction-wars/?region=gyeongui) | 813 | 574,510 | GS건설 | GS건설 |
| 경기 권역 | [경원권](https://raspos.github.io/construction-wars/?region=gyeongwon) | 474 | 277,205 | 대방건설 | 대방건설 |
| 인천 권역 | [송도권](https://raspos.github.io/construction-wars/?region=songdo) | 77 | 69,107 | 포스코이앤씨 | 포스코이앤씨 |
| 인천 권역 | [청라권](https://raspos.github.io/construction-wars/?region=cheongna) | 43 | 29,997 | 호반건설 | 제일건설 |
| 인천 권역 | [영종권](https://raspos.github.io/construction-wars/?region=yeongjong) | 57 | 41,925 | 대우건설 | 대우건설 |
| 1기 신도시 | [분당신도시](https://raspos.github.io/construction-wars/?region=bundang) | 125 | 93,964 | 현대산업개발 | 금호건설 |
| 1기 신도시 | [일산신도시](https://raspos.github.io/construction-wars/?region=ilsan) | 101 | 60,785 | 요진건설 | 순위 없음 |
| 1기 신도시 | [평촌신도시](https://raspos.github.io/construction-wars/?region=pyeongchon) | 57 | 42,368 | BS한양 | 순위 없음 |
| 1기 신도시 | [산본신도시](https://raspos.github.io/construction-wars/?region=sanbon) | 42 | 42,407 | BS한양 | 순위 없음 |
| 1기 신도시 | [중동신도시](https://raspos.github.io/construction-wars/?region=jungdong) | 58 | 44,690 | 경일건설 | 대우건설/현대엔지니어링 |
| 2기 신도시 | [판교신도시](https://raspos.github.io/construction-wars/?region=pangyo) | 43 | 26,337 | 남양건설 | 순위 없음 |
| 2기 신도시 | [동탄1신도시](https://raspos.github.io/construction-wars/?region=dongtan1) | 47 | 34,413 | 경남기업 | 순위 없음 |
| 2기 신도시 | [동탄2신도시](https://raspos.github.io/construction-wars/?region=dongtan2) | 127 | 105,118 | 반도건설 | 반도건설 |
| 2기 신도시 | [김포한강신도시](https://raspos.github.io/construction-wars/?region=gimpo) | 59 | 53,680 | 반도건설 | 금성백조주택 |
| 2기 신도시 | [파주운정신도시](https://raspos.github.io/construction-wars/?region=unjeong) | 84 | 83,210 | HL디앤아이한라 | 대우건설 |
| 2기 신도시 | [광교신도시](https://raspos.github.io/construction-wars/?region=gwanggyo) | 41 | 29,281 | 호반건설 | 중흥건설 |
| 2기 신도시 | [양주신도시](https://raspos.github.io/construction-wars/?region=yangju) | 48 | 49,872 | 대방건설 | 대방건설 |
| 2기 신도시 | [위례신도시](https://raspos.github.io/construction-wars/?region=wirye) | 44 | 37,781 | GS건설 | GS건설 |
| 2기 신도시 | [평택고덕신도시](https://raspos.github.io/construction-wars/?region=godeok) | 35 | 27,279 | 제일건설 | 제일건설 |
| 2기 신도시 | [인천검단신도시](https://raspos.github.io/construction-wars/?region=geomdan) | 45 | 45,063 | 대방건설 | 대방건설 |

## 실행과 검증

빌드된 JSON과 경계가 포함돼 있습니다. 저장소 루트에서 `python -m http.server 8000 --bind 127.0.0.1`을 실행한 뒤 브라우저에서 `http://127.0.0.1:8000/`을 여세요. 운영본은 main 브랜치 루트를 GitHub Pages가 제공합니다.

데이터 재현에는 Python 3.10 이상과 Node.js 22 이상을 사용합니다. 엑셀과 개인명 가리기 전 중간 파일은 버전 관리에서 제외합니다.

```sh
python scripts/download.py
python scripts/extract.py
node scripts/build.mjs capital.json
node --test
```

관리비 표 대조를 새로 실행하려면 위 관리비 공개표 주소의 bjdCode를 서울 11, 경기 41, 인천 28로 바꿔 받은 HTML을 별도 폴더에 각각 11.html, 41.html, 28.html로 저장한 뒤 `python scripts/check_units.py 폴더경로`를 실행합니다. 현재 주차 단지 목록을 사용하므로 첫 빌드 뒤 실행하며, 변경된 검토 기록을 확인한 뒤 빌드를 반복합니다.

경계 재생성은 Shapely 2.1.2를 설치한 환경에서 `python scripts/prepare_boundaries.py`로 수행합니다. 출력한 districts.geojson을 data에 복사합니다. 새 주차로 갱신할 때는 게시물·해시·날짜·경계·시공사 원문 분류·테스트 기대값을 함께 재검토해야 합니다.

브라우저 검증은 Playwright와 Chrome을 사용할 수 있는 환경에서 `node scripts/smoke.cjs`와 `node scripts/battle-smoke.cjs`로 실행합니다. 배포본은 URL을 첫 번째 인자로 넘깁니다. 캡처는 test-results에 저장됩니다.
