import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {indexAreas,createSearch} from '../search.mjs'
import {JOINT,summarize,coverage,inPeriod} from '../stats.mjs'

const data=file=>JSON.parse(readFileSync(new URL('../data/'+file,import.meta.url)))
const rows=data('apartments.json'), groups=data('groups.json')
const districts=new Map(data('districts.geojson').features.map(({properties:p})=>[p.code,p]))
const sum=list=>list.reduce((n,r)=>n+r.units,0)
const subset=rows.filter(r=>r.category==='아파트')

test('주상복합 필터를 바꿔도 단지와 수도권 가구 수가 중복되지 않는다',()=>{
  const mixed=rows.filter(r=>r.category==='주상복합')
  assert.deepEqual([mixed.length,sum(mixed)],[729,243108])
  assert.deepEqual([rows.length,sum(rows)],[9634,6058708])
  assert.deepEqual(coverage(mixed).slice(0,3).map(r=>[r.count,r.units]),[[369,116338],[304,102755],[56,24015]])
  const all=indexAreas(rows,districts,groups).regions
  const only=indexAreas(subset,districts,groups).regions
  assert.equal(sum(only.get('').rows),5815600)
  assert.equal(sum(all.get('').rows),6058708)
  assert.equal(summarize(only.get('ilsan').rows).leaders[0].name,'우성건설')
  assert.equal(summarize(all.get('ilsan').rows).leaders[0].name,'요진건설')
})

test('서울 5권역은 지정한 구만, 5개 신도시는 검토한 단지코드만 포함한다',()=>{
  const idx=indexAreas(rows,districts,groups),search=createSearch(idx)
  const towns=data('towns.geojson').features
  const expected={mayongseong:338,gangnam3:542,hangang:860,nodogang:386,geumgwanggu:292,
    pangyo:43,ilsan:101,dongtan:174,gimpo:59,gwanggyo:41}
  assert.deepEqual(groups.hangang.districts,['마포구','용산구','성동구','동작구','광진구','양천구','영등포구'])
  const codes=[],verified=[]
  for(const [id,count] of Object.entries(expected)){
    const g=groups[id],node=idx.regions.get(id)
    assert.equal(node.rows.length,count,id)
    assert.equal(search(g.label.replace('신도시',''))[0].node,node,id)
    if(g.districts){
      assert.deepEqual(new Set(node.rows.map(r=>r.district)),new Set(g.districts))
      assert.ok(node.rows.every(r=>r.province==='서울특별시'))
    }else{
      assert.equal(towns.filter(t=>t.properties.key===id).length,1)
      assert.ok(g.links.length>0&&g.rule)
      codes.push(...g.codes)
      verified.push(...g.checked)
      assert.equal(g.codes.length,count)
      assert.ok(g.checked.every(c=>g.codes.includes(c)))
      assert.ok(node.rows.every(r=>r.province==='경기도'))
    }
    for(const recent of [false,true]){
      const list=node.rows.filter(r=>inPeriod(r,recent))
      const s=summarize(list)
      assert.ok(Math.abs(sum(s.ranked)+s.unknown.units+s.joint.units-sum(list))<1e-8)
    }
  }
  assert.equal(new Set(codes).size,418)
  assert.equal(new Set(verified).size,344)
  assert.deepEqual(new Set(idx.regions.get('gwanggyo').rows.map(r=>r.district)),new Set(['수원영통구','용인수지구']))
  assert.ok(!idx.regions.get('dongtan').rows.some(r=>r.district==='화성병점구'))
})

test('균등 추정은 1/n로 보존하며 반올림 전 동률을 유지한다',()=>{
  const joint={builder:JOINT,equal:['가','나','다'],units:101,name:'셋'}
  const s=summarize([joint])
  assert.equal(s.leaders.length,3)
  assert.ok(s.leaders.every(g=>g.units===101/3&&g.estimated===101/3))
  assert.deepEqual([s.equal.units,s.joint.units,s.units],[101,0,101])
  const tied=summarize([joint,joint,joint,{name:'다른 단지',units:101,builder:'라'}])
  assert.equal(tied.leaders.length,4)
  assert.equal(tied.units,404)
  assert.throws(()=>summarize([{...joint,equal:['가','가']}]))
  const totals=coverage(rows).at(-1)
  assert.deepEqual([totals.equal,totals.equalUnits,totals.joint,totals.jointUnits],[430,573244,189,189667])
  for(const row of rows.filter(r=>r.builder===JOINT)){
    if(!row.equal)assert.ok(row.jointNote)
    else assert.ok(!row.parts&&row.equal.length===new Set(row.equal).size&&row.equal.length>=2)
  }
})
