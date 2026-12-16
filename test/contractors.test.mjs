import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compareDistricts,findPlaces} from '../audit.mjs'
import {JOINT,UNKNOWN,summarize,inPeriod} from '../stats.mjs'

const load=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
const rows=load('data/apartments.json'), reviews=load('scripts/contractors.json')
const targets=rows.filter(x=>x.audit), core=targets.filter(r=>r.audit.scope==='공공')
const sum=items=>items.reduce((n,r)=>n+r.units,0)
const byCode=id=>rows.find(r=>r.code===id)

// 집계 모듈과 독립적으로 단지별 가구 수를 더해 공동 1위까지 검산한다.
function leaders(records,restore){
  const groups=new Map()
  function credit(name,amount){
    if(name!==JOINT&&name!==UNKNOWN&&amount)groups.set(name,(groups.get(name)||0)+amount)
  }
  for(const r of records){
    if(r.audit&&restore(r))credit(r.audit.before,r.units)
    else if(r.parts)for(const [name,amount] of r.parts)credit(name,amount)
    else if(r.builder===JOINT&&r.equal)for(const name of r.equal)credit(name,r.units/r.equal.length)
    else credit(r.builder,r.units)
  }
  const best=Math.max(...groups.values())
  return new Map([...groups].filter(([,n])=>Math.abs(n-best)<1e-7))
}

function checkLeaders(actual,expected){
  assert.deepEqual(new Set(actual.map(g=>g.name)),new Set(expected.keys()))
  for(const g of actual)assert.ok(Math.abs(g.units-expected.get(g.name))<1e-7,g.name)
}

test('시공사 원문·시행사·근거·검토 결과가 코드별 검토 목록과 일치한다',()=>{
  assert.deepEqual([targets.length,sum(targets),core.length,sum(core)],[385,387060,333,335163])
  assert.deepEqual(['자료 확인','포털 일치','보류'].map(b=>core.filter(r=>r.audit.basis===b).length),[40,146,147])
  assert.equal(core.filter(r=>r.audit.naver!=='동일 단지 미확인'&&r.audit.kb!=='동일 단지 미확인').length,260)
  const {joint,equal,unknown}=summarize(core)
  assert.deepEqual([joint.units+equal.units,unknown.units],[66509,170670])
  assert.equal(equal.units,sum(core.filter(r=>r.builder===JOINT&&r.equal&&!r.parts)))
  const green=byCode('A42586606')
  assert.deepEqual([green.units,green.unitReview.units,green.builder],[34,876,'제이알종합건설'])
  assert.equal(targets.length,Object.keys(reviews).length)
  for(const r of targets){
    const a=r.audit
    assert.deepEqual(reviews[r.code],{raw:r.raw,units:r.units,after:r.builder,...a,...(r.parts?{parts:r.parts}:{})})
    assert.ok(typeof a.developer==='string'&&a.naver&&a.kb&&a.reason)
    assert.ok(['자료 확인','포털 일치','보류'].includes(a.basis))
    const hosts=a.links.map(([,url])=>new URL(url).hostname.replace(/^www\./,''))
    assert.equal(hosts.some(h=>h.endsWith('.land.naver.com')),a.naver!=='동일 단지 미확인',r.code)
    if(a.basis==='포털 일치'){
      assert.ok(hosts.includes('kbland.kr')&&hosts.includes('fin.land.naver.com'),r.code)
      assert.doesNotMatch(a.naver+a.kb,/미기재|동일 단지 미확인|기록 간 불일치/)
    }
    if(a.basis==='자료 확인')assert.ok(hosts.some(h=>!h.endsWith('.land.naver.com')&&h!=='kbland.kr'))
    if(a.basis==='보류')assert.ok([UNKNOWN,JOINT].includes(r.builder))
    if(r.parts)assert.equal(r.parts.reduce((n,[,amount])=>n+amount,0),r.units)
  }
})

test('최근 10년 공공기관 명의 19단지는 모두 추가 자료가 있고 도급 지분은 가구 수에 적용하지 않는다',()=>{
  const recent=core.filter(r=>inPeriod(r,true))
  assert.deepEqual([recent.length,sum(recent)],[19,16111])
  for (const r of recent) assert.equal(r.audit.basis,'자료 확인',r.code)
  for (const id of ['A10022798','A10023029','A10023473','A40072002']) {
    const row=byCode(id)
    assert.equal(row.builder,JOINT)
    assert.ok(!row.parts)
  }
})

test('남동구 포레시안 3개 공구는 한 단지로 유지하고 가구만 시공사별로 배분한다',()=>{
  const r=byCode('A40574201')
  const credits=[['서희건설',963],['진흥기업',1208],['동양건설산업',1037]]
  assert.deepEqual(r.parts,credits)
  const s=summarize([r])
  assert.equal(s.count,1)
  assert.equal(s.units,3208)
  assert.equal(s.joint.units+s.unknown.units,0)
  assert.deepEqual(new Map(s.ranked.map(g=>[g.name,g.units])),new Map(credits))
  assert.ok(s.ranked.every(g=>g.rows[0].total===3208))
  assert.equal(r.audit.links.filter(([,url])=>url.includes('dart.fss.or.kr')).length,3)
})

test('재조사·기관 필터는 단지 목록만 좁히고 원래의 지역 순위를 유지한다',()=>{
  const places=compareDistricts(rows,false)
  const matches=(q,f)=>findPlaces(places,q,false,f).flatMap(p=>p.matches)
  const added=matches('','new')
  assert.deepEqual([added.length,sum(added)],[10,12322])
  assert.equal(byCode('A44671101').builder,'삼환까뮤')
  assert.deepEqual([matches('SH','new').length,sum(matches('SH','new'))],[2,2335])
  assert.deepEqual([matches('SH','held').length,sum(matches('SH','held'))],[12,15807])
  assert.equal(byCode('A41279931').builder,JOINT)
  assert.equal(byCode('A13593908').builder,'남광토건')
  assert.equal(byCode('A44376001').builder,'계룡건설산업')
  for(const r of added) assert.equal(r.audit.basis,'자료 확인')
  for (const recent of [false,true]){
    const areas=compareDistricts(rows,recent)
    for(const [query,filter] of [['','new'],['SH','held'],['LH','docs']]){
      for(const place of findPlaces(areas,query,false,filter)){
        const subset=rows.filter(r=>r.area===place.id&&inPeriod(r,recent))
        assert.equal(place.count,subset.length)
        checkLeaders(place.after,leaders(subset,()=>false))
      }
    }
  }
})

test('SH 원문 40개와 기관·민간 복수 기록을 구분하고 발주자명에 배정하지 않는다',()=>{
  const sh=core.filter(x=>x.audit.before==='서울주택도시개발공사')
  assert.deepEqual([sh.length,sum(sh)],[40,37310])
  assert.equal(sh.filter(x=>/서울|SH|도시개발|에스에이치/i.test(x.audit.developer)).length,19)
  assert.equal(findPlaces(compareDistricts(rows,false),'SH',false).flatMap(p=>p.matches).length,40)
  assert.equal(byCode('A10023798').audit.before,JOINT)
  assert.equal(byCode('A10023798').builder,'롯데건설')
  assert.equal(byCode('A15876402').builder,'삼성종합건설')
  assert.equal(byCode('A15876402').units,506)
  assert.equal(byCode('A15807706').builder,UNKNOWN)
  assert.equal(byCode('A15807604').builder,'동부건설')
  assert.equal(byCode('A10024440').builder,JOINT)
  assert.equal(byCode('A44376009').builder,JOINT)
  assert.equal(byCode('A10020218').builder,JOINT)
  assert.equal(summarize([byCode('A40585008'),byCode('A40573603')]).units,1252)
})

test('보정 전후 모두 공동시공이면 조사로 새로 얻은 명단만 보정 전에서 제외한다',()=>{
  const helio=byCode('A10025850')
  const reviewed={...helio,code:'test',units:8000,equal:['가건설','나건설'],
    audit:{before:JOINT,basis:'자료 확인',scope:'연관'}}
  const [district]=compareDistricts([helio,reviewed],false)
  checkLeaders(district.before,new Map(helio.equal.map(name=>[name,3170])))
  checkLeaders(district.after,new Map([['가건설',4000],['나건설',4000]]))
  assert.equal(district.changed,true)
})

test('같은 모집단에서 시공사 대조 효과와 보류 물량 제외 효과를 구별한다',()=>{
  for(const recent of [false,true]){
    const period=rows.filter(x=>inPeriod(x,recent))
    checkLeaders(summarize(period).leaders,leaders(period,()=>false))
    for(const retain of [false,true]){
      const list=compareDistricts(rows,recent,retain)
      assert.equal(list.length,83)
      assert.equal(list.reduce((s,x)=>s+x.count,0),period.length)
      let changes=0
      for(const district of list){
        const records=period.filter(x=>x.area===district.id)
        const before=leaders(records,()=>true)
        const after=leaders(records,r=>retain&&r.audit.basis==='보류')
        checkLeaders(district.before,before)
        checkLeaders(district.after,after)
        const changed=before.size!==after.size||[...before.keys()].some(name=>!after.has(name))
        assert.equal(district.changed,changed,district.id)
        if(changed)changes++
      }
      assert.equal(list.filter(x=>x.changed).length,changes)
    }
  }
})
