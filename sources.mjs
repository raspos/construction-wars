import { AS_OF, SINCE, coverage, shortName } from './stats.mjs'

const number = n => n.toLocaleString('ko-KR')
const date = value => value.replaceAll('-', '.')
const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`

export const sourceLink = `국토교통부 ${link('https://www.k-apt.go.kr/web/board/webReference/boardList.do', 'K-apt 자료실')} · 기본정보 탭의 ‘K-apt 관리비공개의무단지 기본정보(${date(AS_OF)}.)’`

export function about(rows) {
  const areas = coverage(rows.map(r=>r.unitReview?{...r,units:r.originalUnits}:r))
  const total = coverage(rows).at(-1)
  const reviewed = rows.filter(r => r.unitReview && r.units !== r.originalUnits)
  const rechecked = rows.filter(r=>r.unitReview?.recheck).sort((a,b)=>Number(!!a.unitReview.kb.units)-Number(!!b.unitReview.kb.units))
  const difference = r => Math.abs(r.monthlyUnits - (r.originalUnits??r.units))
  const conflicts = rows.filter(r => r.monthlyUnits != null).sort((a,b) => difference(b)-difference(a))
  return `
    <h3>어떤 아파트를 셌나요?</h3>
    <p>${date(AS_OF)} 기준 K-apt 관리비 공개 의무단지 중 서울·경기·인천에서 ‘아파트’ 8,905곳과 ‘주상복합’ 729곳을 셌습니다. 주상복합은 주거 가구 수를 기준으로 삼고, 상가·오피스텔을 구분할 수 있으면 제외했습니다. ‘주상복합 포함’을 끄면 아파트만 남습니다. 도시형 생활주택(주상복합) 등 다른 분류와 미등록 단지는 빠집니다. 기준일의 등록 현황을 이용했고 철거 여부를 따로 조사하지는 않았습니다.</p>
    <p>아래 표는 주상복합을 포함한 전체 기간 기본정보 원본입니다. 지도와 순위는 ${reviewed.length}곳의 가구 수를 보정한 ${number(total.units)}가구 기준입니다.</p>
    <table aria-label="수도권 전체 기간 수집 규모와 단지별 시공사 확인율">
      <thead><tr><th scope="col">지역</th><th scope="col">단지 수</th><th scope="col">가구 수</th><th scope="col">확인율</th></tr></thead>
      <tbody>${areas.map(({ area, count, units, rate }) => `
        <tr><th scope="row">${area === '수도권' ? area : shortName(area)}</th><td>${number(count)}</td><td>${number(units)}</td><td>${rate.toFixed(2)}%</td></tr>`).join('')}
      </tbody>
    </table>
    <p>확인율은 전체 단지 중 ‘시공사 미확인’을 뺀 비율입니다. 공동시공으로만 확인된 단지도 포함합니다. 보정 후에도 0가구로 남은 ${total.zeroUnits}곳은 단지 수에만 반영했습니다.</p>
    <details class="unit-checks">
      <summary>관리비 공개표와 가구 수가 다른 ${conflicts.length}곳 보기</summary>
      <p>2026년 10월 K-apt 관리비 공개표와 이름·사용승인일·시군구·동리가 일치하는 9,609단지를 대조했습니다. 차이가 큰 순서입니다. 주소·사용승인일과 주택 유형을 대조하고, 같은 단지가 여러 코드로 나뉜 경우 해당 코드의 가구 수만 셌습니다. 먼저 24곳을 고쳤고, 추가 검토한 55곳 중 42곳을 고치고 13곳을 유지했습니다. 단지명을 누르면 자료별 수치와 판단 근거가 나옵니다.</p>
      <p>추가 55곳 중 KB부동산에서 52곳을 확인했고, 나머지 3곳은 공공임대 자료를 확인했습니다. 네이버페이 부동산 원문 접속이 제한돼 단지번호와 연결된 색인·과거 자료 등으로 45곳의 가구 수를 대조했습니다. 나머지 10곳은 네이버 수치를 확인하지 못했습니다.</p>
      <table aria-label="자료별 가구 수 차이"><thead><tr><th>단지명</th><th>기본정보</th><th>관리비</th><th>집계</th></tr></thead>
      <tbody>${conflicts.map(r=>`<tr><th scope="row"><a href="./?apt=${encodeURIComponent(r.code)}">${r.name.replaceAll('&','&amp;').replaceAll('<','&lt;')}</a></th><td>${number(r.originalUnits??r.units)}</td><td>${number(r.monthlyUnits)}</td><td><b>${number(r.units)}</b></td></tr>`).join('')}</tbody></table>
      <a download href="./data/unit-comparison.csv">추가 대조 55개 단지와 출처 내려받기 (CSV)</a>
    </details>
    <details class="unit-checks" id="portal-checks">
      <summary>포털에서 가구 수를 확인하지 못한 10곳의 추가 검증</summary>
      <p>네이버페이 부동산에서 가구 수를 확인하지 못한 10곳 중 3곳은 KB부동산에서도 단지를 특정하지 못했습니다. ‘미확인’은 해당 포털의 조회 결과입니다. 아래 10곳은 다른 자료로 주택 수를 확인해 기존 집계 ${number(rechecked.reduce((n,r)=>n+r.units,0))}가구를 유지했습니다.</p>
      <table aria-label="포털 미확인 단지 추가 검증"><thead><tr><th>단지명</th><th>네이버</th><th>KB</th><th>집계</th></tr></thead>
      <tbody>${rechecked.map(r=>`<tr><th scope="row"><a href="./?apt=${encodeURIComponent(r.code)}">${r.name.replaceAll('&','&amp;').replaceAll('<','&lt;')}</a></th><td>미확인</td><td>${r.unitReview.kb.units==null?'미확인':number(r.unitReview.kb.units)}</td><td><b>${number(r.units)}</b></td></tr>`).join('')}</tbody></table>
      <a download href="./data/unit-recheck.csv">10곳의 주소·검증 근거와 출처 내려받기 (CSV)</a>
    </details>
    <h3>순위와 점유율은 어떻게 계산하나요?</h3>
    <p>‘전체’는 기준일에 등록된 모든 대상 단지, ‘최근 10년 준공’은 사용승인일이 ${date(SINCE)}부터 ${date(AS_OF)}까지인 단지입니다.</p>
    <p>선택한 지역과 기간에서 시공사별 가구 수를 더해 순위를 매깁니다. 가구 수가 같으면 공동 순위입니다. 대표 단지는 각 회사가 가장 많은 가구를 지은 곳입니다.</p>
    <p>점유율은 업체별 집계 가구 수를 지역 전체 가구 수로 나눈 값입니다. 미배분 공동시공과 시공사 미확인도 분모에 포함합니다.</p>
    <p>지도 색은 시·군·구별 1위 시공사를 나타냅니다. 동네를 검색해 선택하면 순위만 해당 동네 기준으로 바뀝니다.</p>
    <h3>수도권 권역과 신도시의 범위</h3>
    <p>서울은 마용성 등 5개 묶음과 ${link('https://urban.seoul.go.kr/view/html/PMNU3040000001','서울시 생활권계획')}의 5대 권역을 보여줍니다. 한강라인은 마포·용산·성동·동작·광진·양천·영등포 7개 구입니다. 경기는 수용성과 ${link('https://www.reb.or.kr/reb/cm/cntnts/cntntsView.do?cntntsId=1033&amp;mi=10333&amp;statId=S234820263','한국부동산원')}의 7개 권역, 인천은 송도동·청라동·영종구를 기준으로 삼았습니다. 여러 권역에 속하는 단지는 수도권 합계에 한 번만 들어갑니다.</p>
    <p>수도권 1기 5곳과 2기 10곳의 신도시는 ${link('https://www.data.go.kr/data/15072165/fileData.do','국토교통부 택지정보 지구경계')}의 2026년 10월 고시 범위를 사용했습니다. 956단지 중 725곳은 단지 좌표, 나머지 231곳은 주소·지번·분리관리 자료 등을 대조했습니다. 위례처럼 시군구를 넘는 신도시는 경계 안 단지를 함께 셌습니다. ‘범위 보기’에서 지역별 근거를 확인할 수 있습니다.</p>
    <p>‘1위 비교’의 신도시 합계는 개별 지구의 가구 수를 건설사별로 모두 더한 순위입니다. 동탄1·2는 별도 지구로, 옥정과 회천은 양주 한 곳으로 셌습니다. 동탄 합산과 양주 세부 지구는 비교 합계에 중복해서 넣지 않았습니다.</p>
    <h3>시공사는 어떻게 확인했나요?</h3>
    <p>2026.12.16 공공기관 명의 아파트 333곳과 관련 단지 52곳의 시공사·시행사 원문을 검토했습니다. 공공기관 명의 333곳 중 네이버페이 부동산과 KB부동산에서 모두 후보를 찾은 곳은 260곳입니다. 가구 수나 주소가 달라 제외한 후보도 포함합니다. 단지명·브랜드·시행사명만으로 추정하지 않았습니다.</p>
    <p>공고문·공시·보도 등 추가 자료가 있으면 함께 검토했습니다. 동일 단지에서 두 포털의 건설사가 일치해 반영한 경우는 잠정 집계입니다. 두 포털은 같은 자료를 사용할 수 있으며, 공동시공사가 누락될 수 있습니다. 공공기관의 직접 시공 여부와 실제 업체를 가리지 못한 가구는 시공사 미확인으로 처리합니다.</p>
    <p><a href="./audit.html">시군구별 보정 전후 1위 및 조사 근거 →</a></p>
    <p>띄어쓰기, 법인 표기, 한글·영문 표기와 일부 옛 상호를 통일했습니다. 예를 들어 ${link('https://www.lge.co.kr/upload/IRCSR/2001_ConsolidatedAuditReport_Korean.pdf#page=15','럭키개발·LG건설')}과 지에스건설은 GS건설로 합쳤습니다. 대한주택공사와 한국토지주택공사, 현대산업개발과 HDC현대산업개발처럼 통합·분할로 법인이 달라진 경우는 구분했습니다. 단지 상세에서 원문을 볼 수 있으며 개인 이름 1건은 가렸습니다.</p>
    <p>주상복합 729곳은 기존 아파트 전수 대조 대상에 포함되지 않습니다. 이 가운데 5곳은 별도 자료를 대조해 단지 상세에 근거를 첨부했습니다.</p>
    <h3>공동시공은 어떻게 나눴나요?</h3>
    <p>참여사만 확인된 ${number(total.equal)}개 단지 ${number(total.equalUnits)}가구는 회사 수로 나눴습니다. 2개사는 각 50%, 3개사는 정확히 3분의 1씩입니다. 도급 지분이나 실제 담당 가구 수와 다를 수 있습니다. 순위표 위 ‘1위 비교’에서 추정치를 뺐을 때의 1위와 비교할 수 있습니다. 조합과 업체가 나란히 적힌 4곳은 KB부동산에서 시공사로 확인한 업체에만 배정했습니다. 순위와 점유율은 반올림 전에 계산하고 가구 수 표시는 소수 둘째 자리까지 반올림합니다.</p>
    <p>담당 가구 수의 근거가 있는 세 단지는 해당 수치를 우선했습니다. <a href="./?apt=A12185004">성산시영</a>은 유원건설 1,260가구, 선경건설 1,120가구, 대우건설 1,330가구입니다. <a href="./?apt=A13523003">수서가람</a>은 원자료에 따라 동원건설과 두산건설에 각각 248가구를 배정했습니다. <a href="./?apt=A40574201">인천 포레시안</a>은 3개사의 공구별 계약 공시와 납품사 실적표를 대조해 서희건설 963가구, 진흥기업 1,208가구, 동양건설산업 1,037가구를 배정했습니다. 참여 명단이나 역할이 불분명한 곳은 ‘공동시공 미배분’으로 한 번만 셌습니다(${number(total.joint)}단지, ${number(total.jointUnits)}가구).</p>
    <p>시공사란이 비었거나 브랜드·조합명만 적혀 업체를 특정하기 어려운 경우 등은 ‘시공사 미확인’으로 분류했습니다(${number(total.missing)}단지, ${number(total.missingUnits)}가구).</p>
    <h3>원자료와 집계 코드</h3>
    <p>${sourceLink}<br>${link('https://www.data.go.kr/data/15073271/fileData.do', '공공데이터포털 · 국토교통부 공동주택 단지 기본 정보')}</p>
    <p>${link('https://sgis.kostat.go.kr', '통계청 통계지리정보서비스(SGIS)')}가 ${link('https://www.kogl.or.kr/info/license.do?lCode=1', '공공누리 제1유형')}으로 개방한 행정동 경계를 ${link('https://github.com/vuski/admdongkor', 'vuski/admdongkor')}가 가공했습니다. 2026.10.01 기준 경계를 시·군·구별로 합치고 단순화했습니다. 경계 데이터는 ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}으로 배포합니다.</p>
    <p>${link('https://github.com/raspos/construction-wars', 'GitHub · 집계 코드와 시공사 분류 기준')}</p>`
}
