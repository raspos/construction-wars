import { AS_OF, SINCE, coverage, shortName } from './stats.mjs'

const number = n => n.toLocaleString('ko-KR')
const date = value => value.replaceAll('-', '.')
const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`

export const sourceLink = `국토교통부 ${link('https://www.k-apt.go.kr/web/board/webReference/boardList.do', 'K-apt 자료실')} · 기본정보 탭의 ‘K-apt 관리비공개의무단지 기본정보(${date(AS_OF)}.)’`

export function about(rows) {
  const areas = coverage(rows)
  const total = areas.at(-1)
  return `
    <h3>어떤 아파트를 셌나요?</h3>
    <p>${date(AS_OF)} 기준 K-apt 관리비 공개 의무단지 중 서울·경기·인천에서 ‘아파트’로 분류된 단지를 셌습니다. 주상복합, 도시형 생활주택, 미등록 단지는 빠집니다. 기준일의 등록 현황을 이용했고 철거 여부를 따로 조사하지는 않았습니다.</p>
    <table aria-label="수도권 전체 기간 수집 규모와 단지별 시공사 확인율">
      <thead><tr><th scope="col">지역</th><th scope="col">단지 수</th><th scope="col">가구 수</th><th scope="col">확인율</th></tr></thead>
      <tbody>${areas.map(({ area, count, units, rate }) => `
        <tr><th scope="row">${area === '수도권' ? area : shortName(area)}</th><td>${number(count)}</td><td>${number(units)}</td><td>${rate.toFixed(2)}%</td></tr>`).join('')}
      </tbody>
    </table>
    <p>확인율은 전체 단지 중 ‘시공사 미확인’을 뺀 비율입니다. 공동시공으로만 확인된 단지도 포함합니다. 원자료에 0가구로 기록된 ${total.zeroUnits}곳은 단지 수에만 반영했습니다.</p>
    <h3>순위와 점유율은 어떻게 계산하나요?</h3>
    <p>‘전체’는 기준일에 등록된 모든 대상 단지, ‘최근 10년 준공’은 사용승인일이 ${date(SINCE)}부터 ${date(AS_OF)}까지인 단지입니다.</p>
    <p>선택한 지역과 기간에서 시공사별 가구 수를 더해 순위를 매깁니다. 가구 수가 같으면 공동 순위입니다. 대표 단지는 각 회사가 가장 많은 가구를 지은 곳입니다.</p>
    <p>점유율은 해당 회사가 지은 가구 수를 지역 전체 가구 수로 나눈 값입니다. ‘공동시공’과 ‘시공사 미확인’도 전체 가구 수에 포함하며 회사 순위에서는 뺍니다.</p>
    <p>지도 색은 시·군·구별 1위 시공사를 나타냅니다. 동네를 검색해 선택하면 순위만 해당 동네 기준으로 바뀝니다.</p>
    <h3>시공사는 어떻게 확인했나요?</h3>
    <p>K-apt 시공사 원문을 출발점으로 삼았습니다. 2026.12.16 공공기관 명의 333곳과 연관 52곳의 시공사·시행사, 네이버페이 부동산과 KB부동산 표기를 대조했습니다. 단지명·브랜드·시행사명만으로 추정하지 않았습니다.</p>
    <p>공고문·공시·보도 등 추가 자료가 있으면 함께 검토했습니다. 동일 단지에서 두 포털의 건설사가 일치해 반영한 경우는 잠정 집계입니다. 두 포털은 같은 자료를 사용할 수 있으며, 공동시공사가 누락될 수 있습니다. 공공기관의 직접 시공 여부와 실제 업체를 가리지 못한 가구는 시공사 미확인으로 처리합니다.</p>
    <p><a href="./audit.html">시군구별 보정 전후 1위 및 조사 근거 →</a></p>
    <p>띄어쓰기, 법인 표기, 한글·영문 표기와 일부 옛 상호를 통일했습니다. 예를 들어 LG건설과 지에스건설은 GS건설로 합쳤습니다. 대한주택공사와 한국토지주택공사, 현대산업개발과 HDC현대산업개발처럼 통합·분할로 법인이 달라진 경우는 구분했습니다. 단지 상세에서 원문을 볼 수 있으며 개인 이름 1건은 가렸습니다.</p>
    <p>회사별 가구 수를 대조할 수 있는 두 단지를 나눠 집계했습니다. <a href="./?apt=A13523003">수서가람</a>은 원자료에 따라 동원건설과 두산건설에 각각 248가구를 배정했습니다. <a href="./?apt=A40574201">인천 포레시안</a>은 3개사의 공구별 계약 공시와 납품사 실적표를 대조해 서희건설 963가구, 진흥기업 1,208가구, 동양건설산업 1,037가구를 배정했습니다. 나머지는 ‘공동시공’으로 한 번만 셌습니다(${number(total.joint)}단지, ${number(total.jointUnits)}가구).</p>
    <p>시공사란이 비었거나 브랜드·조합명만 적혀 업체를 특정하기 어려운 경우 등은 ‘시공사 미확인’으로 분류했습니다(${number(total.missing)}단지, ${number(total.missingUnits)}가구).</p>
    <h3>원자료와 집계 코드</h3>
    <p>${sourceLink}<br>${link('https://www.data.go.kr/data/15073271/fileData.do', '공공데이터포털 · 국토교통부 공동주택 단지 기본 정보')}</p>
    <p>${link('https://sgis.kostat.go.kr', '통계청 통계지리정보서비스(SGIS)')}가 ${link('https://www.kogl.or.kr/info/license.do?lCode=1', '공공누리 제1유형')}으로 개방한 행정동 경계를 ${link('https://github.com/vuski/admdongkor', 'vuski/admdongkor')}가 가공했습니다. 2026.10.01 기준 경계를 시·군·구별로 합치고 단순화했습니다. 경계 데이터는 ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}으로 배포합니다.</p>
    <p>${link('https://github.com/raspos/construction-wars', 'GitHub · 집계 코드와 시공사 분류 기준')}</p>`
}
