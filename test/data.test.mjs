import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { AS_OF, SINCE, JOINT, UNKNOWN, compact, coverage, inPeriod, summarize } from '../stats.mjs'
import { normalize } from '../scripts/normalize.mjs'

const load = path => JSON.parse(readFileSync(new URL('../data/' + path, import.meta.url), 'utf8'))
const rows = load('apartments.json')
const reports = load('coverage.json')
const districts = load('districts.geojson').features
const byCode = new Map(rows.map(r => [r.code, r]))
const sum = list => list.reduce((n, r) => n + r.units, 0)

test('K-apt 2026-12-11 원자료의 11개 항목과 고유 단지코드를 보존한다', () => {
  assert.equal(rows.length, 8905)
  assert.equal(byCode.size, rows.length)
  for (const r of rows) {
    assert.match(r.code, /^A\d{8}$/)
    assert.ok(r.name && r.address && (r.dong || r.eup), r.code)
    assert.ok(Number.isSafeInteger(r.units) && r.units >= 0, r.code)
    assert.equal(new Date(r.date).toISOString().slice(0, 10), r.date)
    assert.ok(r.date <= AS_OF)
    if (!r.parts || r.audit) assert.equal(r.audit?.before ?? r.builder, normalize(r.raw), r.code)
  }
  // 독립적으로 추출한 원자료를 단지코드 순으로 정렬했다. 개인명이 포함된 1건만 가렸다.
  assert.equal(byCode.get('A40009001').raw, '대책위원회장 [개인명 비공개]')
  const original = [...byCode.keys()].sort().map(code => {
    const r = byCode.get(code)
    return [code, r.province, r.district, r.eup, r.dong, r.name, r.address, r.road, r.date, r.units, r.raw]
  })
  assert.equal(createHash('sha256').update(JSON.stringify(original)).digest('hex'),
    'f90faf062259abd761cd5a5e75691155bac9c08f9804ff2d5b45a495cf648fdd')
})

test('83개 시군구가 빠짐없이 일치하며 경기도 일반구와 인천 개편 구역을 구별한다', () => {
  const lookup = new Map(districts.map(f => [f.properties.code, f.properties]))
  assert.equal(districts.length, 83)
  assert.equal(lookup.size, districts.length)
  assert.deepEqual(new Set(rows.map(r => r.area)), new Set(lookup.keys()))
  for (const r of rows) {
    const area = lookup.get(r.area)
    assert.equal(area.sido, r.province, r.code)
    assert.equal(area.name.replace('시 ', ''), r.district, r.code)
  }
  assert.equal(lookup.get('41597').name, '화성시 동탄구')
  assert.equal(lookup.get('28290').name, '검단구')
  assert.equal(lookup.get('28125').name, '제물포구')
})

test('원문 시공사에 근거해 표기를 통일하고 단지명이나 브랜드만으로 추정하지 않는다', () => {
  for (const raw of ['GS건설', '지에스건설(주)', 'G.S 건설', '㈜GS건설', 'LG건설']) {
    assert.equal(normalize(raw), 'GS건설')
  }
  assert.equal(normalize('DL E&C'), 'DL이앤씨')
  assert.equal(normalize(' D/L건설'), 'DL건설')
  assert.notEqual(normalize('현대건설'), normalize('현대산업개발'))
  assert.notEqual(normalize('삼성물산'), normalize('삼성중공업'))
  for (const raw of [' ', '0', '확인불가', '20,221,215', '현대', '삼성', 'GS자이']) {
    assert.equal(normalize(raw), UNKNOWN, raw)
  }
  const brand = byCode.get('A10026946')
  assert.equal(brand.raw, 'GS자이')
  assert.equal(brand.builder, UNKNOWN)
  for (const raw of ['6개 시공사', '현대건설 동탄 컨소시엄', '서광건설라이프건설', '한신공영(주) 외']) {
    assert.equal(normalize(raw), JOINT, raw)
  }
})

test('헬리오시티는 공동시공 1건으로, 수서가람은 248가구씩 분할한다', () => {
  const helio = byCode.get('A10025850')
  assert.equal(helio.raw, '현대건설,삼성물산,현대산업개발')
  const unassigned = summarize([helio])
  assert.equal(unassigned.joint.units, 9510)
  assert.equal(unassigned.joint.rows.length, 1)
  assert.deepEqual(unassigned.ranked, [])
  const split = rows.filter(r => r.parts && !r.audit)
  assert.deepEqual(split.map(r => r.code), ['A13523003'])
  assert.equal(split[0].raw, '동원건설(248세대)/두산건설(248세대)')
  const assigned = summarize(split)
  assert.equal(assigned.count, 1)
  assert.equal(assigned.units, 496)
  assert.equal(assigned.joint.units, 0)
  assert.deepEqual(assigned.leaders.map(g => [g.name, g.units, g.share, g.rank, g.rows[0].total]),
    [['동원건설', 248, 50, 1, 496], ['두산건설', 248, 50, 1, 496]])
  assert.equal(split[0].units, 496)
})

test('확인율은 단지 수 기준이고 가구 수가 0인 단지도 수집 건수에 포함한다', () => {
  assert.deepEqual(coverage(rows), reports)
  assert.deepEqual(reports.map(r => [r.area, r.count, r.units, r.zeroUnits]), [
    ['서울특별시', 2741, 1628785, 4], ['경기도', 5111, 3442228, 2],
    ['인천광역시', 1053, 744587, 0], ['수도권', 8905, 5815600, 6]
  ])
  for (const report of reports) {
    const subset = rows.filter(r => report.area === '수도권' || r.province === report.area)
    const missing = subset.filter(r => r.builder === UNKNOWN)
    const joint = subset.filter(r => r.builder === JOINT)
    assert.equal(report.identified, subset.length - missing.length)
    assert.equal(report.rate, +((subset.length - missing.length) * 100 / subset.length).toFixed(2))
    assert.deepEqual([report.missing, report.missingUnits], [missing.length, sum(missing)])
    assert.deepEqual([report.joint, report.jointUnits], [joint.length, sum(joint)])
  }
})

test('최근 10년의 사용승인일 양 끝을 포함하며 빈 날짜와 미래 날짜를 제외한다', () => {
  assert.deepEqual([SINCE, AS_OF], ['2016-12-12', '2026-12-11'])
  for (const date of ['', '2016-12-11', '2026-12-12']) assert.equal(inPeriod({date}, true), false)
  for (const date of [SINCE, '2020-02-29', AS_OF]) assert.equal(inPeriod({date}, true), true)
  const before = rows.map(r => r.audit ? {...r,builder:r.audit.before,parts:undefined} : r)
  const all = summarize(before.filter(r => inPeriod(r, false)))
  const recent = summarize(before.filter(r => inPeriod(r, true)))
  assert.deepEqual([all.count, all.units, all.leaders[0].name, all.leaders[0].units],
    [8905, 5815600, '현대건설', 220008])
  assert.deepEqual([recent.count, recent.units, recent.leaders[0].name, recent.leaders[0].units],
    [1866, 1619816, 'GS건설', 126131])
})

test('전체·최근 10년의 모든 시군구에서 순위, 점유율, 대표 단지와 총계를 검산한다', () => {
  for (const recent of [false, true]) {
    const period = rows.filter(r => inPeriod(r, recent))
    const subsets = districts.map(f => period.filter(r => r.area === f.properties.code))
    assert.equal(subsets.reduce((total, subset) => total + sum(subset), 0), sum(period))
    for (const subset of [period, ...subsets]) {
      const stats = summarize(subset)
      const groups = [...stats.ranked, stats.unknown, stats.joint]
      assert.equal(sum(groups), sum(subset))
      assert.equal(stats.units, sum(subset))
      assert.equal(stats.count, subset.length)
      for (const group of groups) {
        assert.equal(group.units, sum(group.rows))
        assert.equal(group.share, stats.units ? group.units / stats.units * 100 : 0)
        if (group.rows.length) assert.equal(group.rows[0].units, Math.max(...group.rows.map(r => r.units)))
      }
      for (const [i, g] of stats.ranked.entries()) {
        assert.ok(g.name !== UNKNOWN && g.name !== JOINT && g.units > 0)
        const prev = stats.ranked[i - 1]
        if (prev) assert.ok(prev.units >= g.units)
        assert.equal(g.rank, prev?.units === g.units ? prev.rank : i + 1)
      }
    }
  }
  assert.deepEqual(summarize([]).leaders, [])
  assert.equal(summarize([]).rate, null)
})

test('실제 단지명·법정동의 띄어쓰기와 구분 기호를 정리한다', () => {
  const helio = byCode.get('A10025850')
  assert.ok(compact(helio.name).includes(compact('헬리오 시티')))
  assert.equal(compact(helio.dong), compact('가락 동'))
  assert.equal(compact(byCode.get('A10026946').name), compact('경희궁 자이 1단지 임대아파트'))
})
