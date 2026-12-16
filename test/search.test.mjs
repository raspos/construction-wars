import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {indexAreas, createSearch} from '../search.mjs'
import {summarize} from '../stats.mjs'

const load = path => JSON.parse(readFileSync(new URL('../data/' + path, import.meta.url), 'utf8'))
const rows = load('apartments.json')
const districts = new Map(load('districts.geojson').features.map(f => [f.properties.code, f.properties]))
const index = indexAreas(rows, districts)
const {regions, apartments} = index
const search = createSearch(index)

test('모든 단지는 수도권·시도·시군구·동네에서 한 번씩 집계된다', () => {
  const root = regions.get('')
  assert.equal(root.parent, null)
  assert.equal(root.label, '수도권 전체')
  assert.equal(root.rows.length, 9634)
  assert.equal(apartments.size, root.rows.length)
  assert.equal([...regions.values()].filter(n => n.level === 3).length, 83)
  assert.equal([...regions.values()].filter(n => n.level === 2).length, 8)
  for (const node of regions.values()) {
    assert.equal(new Set(node.rows).size, node.rows.length, node.label)
    if (node.parent) assert.ok(node.level > node.parent.level)
  }
  for (const [key, label, count, mixed] of [['11','서울',2741,369], ['41','경기',5111,304], ['28','인천',1053,56]]) {
    const node = regions.get(key)
    assert.equal(node.parent, root)
    assert.equal(node.label, label)
    assert.equal(node.rows.length, count + mixed)
    assert.equal(node.rows.filter(r => r.category === '아파트').length, count)
    assert.equal(node.rows.filter(r => r.category === '주상복합').length, mixed)
  }
  for (const r of rows) {
    const apt = apartments.get(r.code)
    assert.equal(apt.r, r)
    assert.equal(apt.base, regions.get(r.area))
    assert.equal(apt.node.key, r.area + r.eup + r.dong)
    assert.equal(apt.node.area, r.area)
    assert.equal(apt.node.province, r.province)
    assert.ok(apt.node.rows.includes(r))
  }
})

test('강남구 대치동과 같은 이름을 쓰는 다른 지역을 구별한다', () => {
  for (const input of ['대치동', '서울 강남구 대치동', '서울특별시 강남구 대치동', '강남구대치동']) {
    const hit = search(input)[0]
    assert.equal(hit.title, '서울 강남구 대치동')
    assert.equal(hit.node.parent, regions.get('11680'))
    const original = summarize(hit.node.rows.filter(r => r.category === '아파트'))
    const combined = summarize(hit.node.rows)
    assert.deepEqual([original.count, original.units], [21, 17594])
    assert.deepEqual([combined.count, combined.units], [23, 18212])
  }
  const same = search('중동').filter(h => !h.code && h.title.endsWith(' 중동'))
  assert.deepEqual(same.map(h => h.node.area).sort(), ['11440', '41192', '41463'])
  assert.equal(search('경기 부천 중동')[0].node.area, '41192')
})

test('일반구 상위 시, 읍면과 리를 검색하며 리가 비어도 읍면에 포함한다', () => {
  const suwon = search('수원시')[0].node
  assert.equal(suwon.parent, regions.get('41'))
  assert.equal(suwon.level, 2)
  assert.equal(suwon.rows.length, rows.filter(r => r.district.startsWith('수원')).length)
  assert.equal(search('수원 영통구')[0].node.parent, suwon)
  assert.equal(search('덕소리')[0].node.parent, search('와부읍')[0].node)
  assert.equal(apartments.get('A10020489').node, search('와부읍')[0].node)
  assert.equal(apartments.get('A10022431').node, search('마장면')[0].node)
})

test('정확한 단지명을 우선하고 아파트 접미사와 띄어쓰기, 단지코드, 주소도 처리한다', () => {
  for (const [input, code] of [
    ['은마', 'A13583507'], ['은마아파트', 'A13583507'], ['대치동 은마아파트', 'A13583507'],
    ['반포자이', 'A13704104'], ['헬리오 시티', 'A10025850'], ['송파대로 345', 'A10025850'],
    ['a10025850', 'A10025850'], ['올림픽 파크 포레온', 'A10021122'], ['수서가람', 'A13523003'],
    ['타워팰리스 1차', 'A13527017'], ['힐스테이트 광교 중앙역 퍼스트', 'A10020960'],
    ['대치동 테헤란로대우아이빌', 'A13528005']
  ]) {
    const hit = search(input)[0]
    assert.equal(hit?.code, code, input)
    assert.equal(hit.node, apartments.get(code).node)
  }
  assert.deepEqual(search('   '), [])
  assert.deepEqual(search('수도권에없는동네12345678'), [])
})
