import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JOINT, UNKNOWN, inPeriod, reviewedRows, summarize} from '../stats.mjs'
import {battleReport} from '../battle.mjs'

const load = name => JSON.parse(readFileSync(new URL('../data/' + name, import.meta.url)))
const rows = reviewedRows(load('apartments.json'))
const codes = load('districts.geojson').features.map(f => f.properties.code)
const summaries = (list, keys) => {
  const byArea = new Map(keys.map(code => [code, []]))
  for (const r of list) byArea.get(r.area).push(r)
  return [summarize(list), new Map(keys.map(code => [code, summarize(byArea.get(code))]))]
}

test('수도권 83개 시군구의 건설사 실적과 맞대결이 전체·최근 10년 및 주택 유형에 맞는다', () => {
  for (const recent of [false, true]) for (const mixed of [true, false]) {
    const active = rows.filter(r => inPeriod(r, recent) && (mixed || r.category === '아파트'))
    const [all, districts] = summaries(active, codes)
    const names = ['현대건설', '삼성물산']
    const duel = battleReport(all, districts, names)
    const reverse = battleReport(all, districts, [...names].reverse())
    assert.equal(duel.areas.length, 83)
    assert.equal(duel.sides[0].wins + duel.sides[1].wins + duel.ties + duel.empty, 83)
    assert.equal(duel.areas.reduce((s, a) => s + a.units, 0), all.units)
    assert.equal(duel.max, Math.max(...duel.areas.map(a => a.value)))
    assert.equal(reverse.gap, duel.gap)
    assert.deepEqual(reverse.sides.map(s => s.wins), duel.sides.map(s => s.wins).reverse())
    assert.equal(reverse.max, duel.max)
    for (const [i, s] of duel.sides.entries()) {
      assert.equal(s.units, all.ranked.find(g => g.name === names[i]).units)
      assert.equal(s.firsts, [...districts.values()].filter(d => d.leaders.some(g => g.name === s.name)).length)
      const local = duel.areas.map(a => a.sides[i])
      assert.equal(s.present, local.filter(g => g.units > 0).length)
      assert.ok(Math.abs(s.units - local.reduce((n, g) => n + g.units, 0)) < 1e-7)
      assert.equal(s.oldest.date, s.rows.filter(r => r.units > 0).map(r => r.date).sort()[0])
      assert.ok(s.rows.every(r => inPeriod(r, recent) && (mixed || r.category === '아파트')))
    }
    const solo = battleReport(all, districts, ['GS건설'])
    assert.equal(solo.sides[0].wins, solo.sides[0].firsts)
    assert.equal(solo.sides[0].present + solo.empty, 83)
    assert.ok(solo.areas.every(a => a.value === a.sides[0].units))
    assert.equal(solo.ties, 0)
    if (mixed) {
      const rivals = battleReport(all, districts, ['GS건설', '대우건설'])
      assert.equal(rivals.winner, recent ? 'a' : 'b')
      assert.deepEqual(rivals.sides.map(s => s.wins), recent ? [34, 31] : [36, 40])
      assert.deepEqual([rivals.ties, rivals.empty], recent ? [0, 18] : [0, 7])
      assert.equal(rivals.gap, recent ? 34119.25 : 6146.5)
    }
    if (!recent && mixed) {
      assert.equal(duel.sides[0].units, 268585.5)
      assert.equal(duel.sides[1].units, 190874.75)
      assert.equal(duel.gap, 77710.75)
    }
  }
})

test('헬리오시티 공동 1위는 단독 지도에서는 양쪽 모두 1위, 맞대결에서는 무승부다', () => {
  const helio = rows.find(r => r.code === 'A10025850')
  const [stats, districts] = summaries([helio], [helio.area])
  const names = ['현대건설', '삼성물산']
  const duel = battleReport(stats, districts, names)
  assert.deepEqual([duel.winner, duel.ties, duel.empty, duel.gap, duel.max], ['tie', 1, 0, 0, 0])
  for (const side of duel.sides) {
    assert.deepEqual([side.units, side.estimated, side.wins, side.firsts], [3170, 3170, 0, 1])
    assert.equal(side.rows[0].total, 9510)
    assert.equal(battleReport(stats, districts, [side.name]).sides[0].wins, 1)
  }
})

test('실적 없는 지역, 타사 1위와 양사 승리, 반올림 전 격차, 가장 오래된 단지를 구분한다', () => {
  const data = [
    {area: 'X', builder: 'A', units: 0, date: '1970-01-01'},
    {area: 'X', builder: UNKNOWN, units: 2},
    {area: 'X', builder: JOINT, units: 10},
    {area: 'Y', builder: 'C', units: 8},
    {area: 'Y', builder: JOINT, units: 7, equal: ['A', 'B', 'C'], date: '2020-01-01'},
    {area: 'Y', builder: JOINT, units: 1, equal: ['A', 'C', 'D'], date: '2019-01-01'},
    {area: 'Z', builder: 'B', units: 1}
  ]
  const [stats, districts] = summaries(data, ['X', 'Y', 'Z', 'W'])
  const duel = battleReport(stats, districts, ['A', 'B'])
  assert.deepEqual(duel.areas.map(a => a.winner), ['empty', 'a', 'b', 'empty'])
  assert.deepEqual([duel.empty, duel.ties, duel.gap, duel.winner], [2, 0, 2 / 3, 'b'])
  assert.deepEqual(duel.sides.map(s => s.wins), [1, 1])
  assert.equal(duel.areas[1].value, 1 / 3)
  assert.equal(duel.areas[0].units, 12)
  assert.equal(duel.sides[0].firsts, 0)
  assert.equal(duel.sides[0].oldest.date, '2019-01-01')
  assert.equal(duel.sides[1].oldest.date, '2020-01-01')
  const none = battleReport(stats, districts, ['E', 'F'])
  assert.deepEqual([none.empty, none.ties, none.winner, none.max], [4, 0, 'empty', 0])
  assert.equal(none.sides[0].oldest, null)
  assert.equal(none.sides[1].rank, null)
  assert.throws(() => battleReport(stats, districts, ['A', 'A']), TypeError)
})
