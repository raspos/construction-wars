import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {indexAreas,createSearch} from '../search.mjs'
import {JOINT,reviewedRows,summarize,coverage,inPeriod} from '../stats.mjs'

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

test('기존 서울 5권역과 5개 신도시의 코드 구성과 검색을 유지한다',()=>{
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
  assert.deepEqual([totals.equal,totals.equalUnits,totals.joint,totals.jointUnits],[469,617006,147,145384])
  for(const row of rows.filter(r=>r.builder===JOINT)){
    if(!row.equal)assert.ok(row.jointNote)
    else assert.ok(!row.parts&&row.equal.length===new Set(row.equal).size&&row.equal.length>=2)
  }
})

test('추정치를 제외하면 담당 가구 수가 확인된 실적은 남고 분모는 같다',()=>{
  for(const recent of [false,true])for(const list of [rows,subset]){
    for(const id of [...districts.keys(),'']){
      const period=list.filter(r=>(!id||r.area===id)&&inPeriod(r,recent))
      const base=summarize(period,{estimate:false}),current=summarize(period)
      assert.equal(base.units,current.units)
      assert.equal(base.joint.units,current.joint.units+current.equal.units)
      assert.equal(base.equal.rows.length,0)
      assert.equal(base.unknown.units,current.unknown.units)
      const credited=new Map(base.ranked.map(g=>[g.name,g.units]))
      for(const g of current.ranked)
        assert.ok(Math.abs(g.units-g.estimated-(credited.get(g.name)??0))<1e-8,g.name)
    }
  }
})

test('단독 시공사·공동시공·명단 미완성의 판정 근거와 원문을 보존한다',()=>{
  const byCode=c=>rows.find(r=>r.code===c)
  const single=rows.filter(r=>r.jointBefore)
  assert.deepEqual([single.length,sum(single)],[4,1072])
  assert.ok(single.every(r=>r.jointBefore===JOINT&&!r.equal&&r.raw.includes('조합')&&r.jointLinks.length))
  assert.equal(byCode('A13980411').builder,'동신')
  assert.deepEqual(byCode('A40220603').equal,['벽산건설','풍림산업'])
  assert.deepEqual(byCode('A40613003').equal,['삼성건설','GS건설'])
  assert.deepEqual(byCode('A13980019').equal,['현대산업개발','한국중공업','삼환까뮤'])
  assert.equal(summarize([byCode('A10027653')]).joint.units,1230)
  assert.equal(summarize([byCode('A40375607'),byCode('A40372911')]).units,1490)
  assert.equal(byCode('A40372911').builder,'풍창건설')
})

test('신도시 추가 대조 74곳은 기존 344곳과 겹치지 않고 근거 링크가 있다',()=>{
  const codes=new Set()
  for(const g of [groups.pangyo,groups.ilsan,groups.dongtan,groups.gimpo,groups.gwanggyo]){
    assert.deepEqual(new Set(g.codes.filter(c=>!g.checked.includes(c))),new Set(Object.keys(g.additional)))
    for(const [code,d] of Object.entries(g.additional)){
      assert.ok(d.method&&d.note&&d.links.length&&d.links.every(([t,u])=>t&&/^https?:/.test(u)))
      codes.add(code)
    }
  }
  assert.equal(codes.size,74)
  assert.equal(sum(rows.filter(r=>codes.has(r.code))),63364)
})

test('관리비 표 대조 결과는 기본정보의 가구 수를 바꾸지 않는다',()=>{
  const conflicts=rows.filter(x=>x.monthlyUnits!=null)
  assert.deepEqual(['11','41','28'].map(id=>conflicts.filter(r=>r.area.startsWith(id)).length),[36,35,8])
  assert.ok(conflicts.every(r=>Number.isSafeInteger(r.monthlyUnits)&&r.units!==r.monthlyUnits))
  const x=conflicts.find(r=>r.code==='A10026534')
  assert.deepEqual([x.units,x.monthlyUnits],[25,1358])
})

test('79곳의 판정과 55곳 추가 자료를 원래 가구 수와 함께 보존한다',()=>{
  const all=reviewedRows(rows),reviewed=all.filter(r=>r.unitReview)
  assert.equal(reviewed.length,79)
  const last=reviewed.filter(x=>x.unitReview.kb)
  assert.equal(last.length,55)
  assert.equal(last.filter(x=>x.unitReview.kb.units!=null).length,52)
  assert.equal(last.filter(x=>x.unitReview.naver.units!=null).length,45)
  assert.equal(last.filter(x=>x.units!==x.originalUnits).length,42)
  assert.equal(sum(last),26230)
  assert.equal(last.reduce((s,r)=>s+r.originalUnits,0),26905)
  for(const [code,other,total] of [['A12009304','A12009001',704],['A15005402','A15005401',1213],['A13402304','A13402002',649]]){
    assert.equal(sum(all.filter(r=>r.code===code||r.code===other)),total)
    assert.equal(all.find(r=>r.code===code).unitReview.kb.units,total)
  }
  assert.equal(all.find(r=>r.code==='A10024408').units,306)
  const tower=all.find(r=>r.code==='A13528005')
  assert.deepEqual([tower.originalUnits,tower.unitReview.kb.units,tower.units],[408,371,372])
  assert.deepEqual(coverage(all),data('coverage-reviewed.json'))
  assert.deepEqual(coverage(all).map(r=>r.units),[1745849,3550486,764423,6060758])
  assert.equal(sum(all.filter(r=>r.category==='주상복합')),242099)
  for(const r of reviewed){
    assert.ok([r.originalUnits,r.monthlyUnits].includes(r.units))
    assert.equal(r.originalUnits,rows.find(x=>x.code===r.code).units)
    assert.ok(r.unitReview.links.length>=2 && r.unitReview.note && !r.parts)
  }
  const winner=(list,id)=>summarize(list.filter(r=>r.area===id)).leaders.map(g=>[g.name,g.units])
  assert.deepEqual(winner(rows,'28155'),[['화성개발',4990]])
  assert.deepEqual(winner(all,'28155'),[['대우건설',3049]])
  assert.deepEqual(winner(all,'28177'),[['풍림산업',6047]])
  assert.deepEqual([summarize(all).equal.units,summarize(all).joint.units],[618547,145394])
  assert.deepEqual([false,true].map(recent=>[...districts.keys()].filter(id=>{
    const period=all.filter(r=>r.area===id&&inPeriod(r,recent))
    const leader=estimate=>summarize(period,{estimate}).leaders.map(g=>g.name).join('|')
    return leader(false)!==leader(true)
  }).length),[11,8])
})

test('1기 5곳과 2기 10곳의 사업지구별 명단·도형·검색·합계가 일치한다',()=>{
  const all=reviewedRows(rows),geo=data('towns.geojson').features
  const main=Object.entries(groups).filter(([,g])=>g.codes&&!g.local&&!g.nested)
  assert.deepEqual(['1기 신도시','2기 신도시'].map(v=>main.filter(([,g])=>g.section===v).length),[5,10])
  const codes=main.flatMap(([,g])=>g.codes)
  assert.deepEqual([codes.length,new Set(codes).size],[956,956])
  for(const [whole,a,b] of [['dongtan','dongtan1','dongtan2'],['yangju','okjeong','hoecheon']]){
    const parts=[...groups[a].codes,...groups[b].codes]
    assert.deepEqual(new Set(groups[whole].codes),new Set(parts))
    assert.equal(groups[whole].codes.length,parts.length)
  }
  const idx=indexAreas(all,districts,groups),search=createSearch(idx)
  for(const [id,g] of Object.entries(groups)){
    const node=idx.regions.get(id)
    assert.ok(node.rows.length,id)
    assert.equal(new Set(node.rows.map(r=>r.code)).size,node.rows.length,id)
    if(g.codes){
      assert.equal(node.rows.length,g.codes.length,id)
      assert.equal(geo.filter(f=>f.properties.key===id).length,1,id)
      assert.equal(search(g.label)[0].node?.key,id,id)
    }else assert.deepEqual(new Set(node.rows.map(r=>r.district)),new Set(g.districts))
    for(const recent of [false,true])for(const mixed of [false,true]){
      const selected=node.rows.filter(r=>inPeriod(r,recent)&&(mixed||r.category==='아파트'))
      const s=summarize(selected)
      assert.ok(Math.abs(sum(s.ranked)+s.unknown.units+s.joint.units-sum(selected))<1e-7,id)
    }
  }
  assert.deepEqual(new Set(idx.regions.get('wirye').rows.map(r=>r.district)),new Set(['송파구','성남수정구','하남시']))
  assert.equal(sum(idx.regions.get('wirye').rows),37781)
  assert.ok(!groups.unjeong.codes.includes('A41383514'))
  for(const [term,id] of [['운정','unjeong'],['검단','geomdan'],['평택고덕','godeok'],['동탄2','dongtan2'],['옥정','okjeong'],['강남4구','southeast'],['수용성','suyongseong'],['송도','songdo']])
    assert.equal(search(term)[0].node.key,id,term)
  const seoul=['central','northeast','northwest','southwest','southeast'].flatMap(id=>idx.regions.get(id).rows)
  assert.equal(seoul.length,3110)
  assert.equal(new Set(seoul.map(r=>r.code)).size,3110)
})

test('네이버 미확인 10곳에 KB 미확인 3곳이 포함되며 별도 검증 근거와 가구 수가 맞는다',()=>{
  const checked=reviewedRows(rows).filter(r=>r.unitReview?.recheck)
  const missing=reviewedRows(rows).filter(r=>r.unitReview?.naver?.units===null)
  const keys=items=>items.map(r=>r.code).sort()
  assert.deepEqual(keys(checked),keys(missing))
  assert.deepEqual(keys(checked.filter(r=>r.unitReview.kb.units===null)),['A10024619','A10027088','A44592107'])
  assert.deepEqual([checked.length,sum(checked),checked.reduce((s,r)=>s+r.originalUnits,0)],[10,4543,4526])
  for(const r of checked){
    const c=r.unitReview.recheck
    assert.equal(c.units,r.units)
    const counts=c.publicRecords.groups.flatMap(g=>Object.values(g.buildings))
    assert.equal(counts.reduce((s,n)=>s+n,0),r.units,r.code)
    assert.ok(c.evidence && c.date && r.unitReview.links.length>=3,r.code)
    if(c.parts)assert.equal(c.parts.reduce((s,n)=>s+n,0),r.units)
  }
})
