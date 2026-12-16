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

test('시공사 원문·시행사·근거·검토 결과가 코드별 검토 목록과 일치한다',()=>{
  assert.deepEqual([targets.length,sum(targets),core.length,sum(core)],[385,387060,333,335163])
  assert.deepEqual(['자료 확인','포털 일치','보류'].map(b=>core.filter(r=>r.audit.basis===b).length),[40,145,148])
  assert.equal(core.filter(r=>r.audit.naver!=='동일 단지 미확인'&&r.audit.kb!=='동일 단지 미확인').length,260)
  assert.deepEqual([summarize(core).joint.units,summarize(core).unknown.units],[66509,170704])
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
    const initial=rows.map(x=>x.audit?.followUp?{...x,builder:UNKNOWN,parts:undefined}:x)
    const leaders=d=>new Map(compareDistricts(d,recent).map(x=>[x.id,x.after.map(g=>g.name)]))
    assert.deepEqual(leaders(initial),leaders(rows))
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

test('같은 모집단에서 시공사 대조 효과와 보류 물량 제외 효과를 구별한다',()=>{
  for(const recent of [false,true]){
    const period=rows.filter(x=>inPeriod(x,recent))
    const [first]=summarize(period).leaders
    assert.deepEqual([first.name,first.units],recent?['GS건설',126734]:['현대건설',221411])
    for(const retain of [false,true]){
      const list=compareDistricts(rows,recent,retain)
      assert.equal(list.length,83)
      assert.equal(list.reduce((s,x)=>s+x.count,0),period.length)
      assert.equal(list.filter(x=>x.changed).length,recent?0:retain?12:16)
      for(const district of list){
        const records=period.filter(x=>x.area===district.id)
        for(const mode of ['before','after']){
          const groups=new Map()
          for(const r of records){
            const before=mode==='before'||(retain&&r.audit?.basis==='보류')
            const credits=before&&r.audit?[[r.audit.before,r.units]]:r.parts||[[r.builder,r.units]]
            for(const [builder,amount] of credits){
              if(builder!==JOINT&&builder!==UNKNOWN&&amount)groups.set(builder,(groups.get(builder)||0)+amount)
            }
          }
          const best=Math.max(...groups.values())
          assert.deepEqual(new Map(district[mode].map(g=>[g.name,g.units])),new Map([...groups].filter(([,n])=>n===best)))
        }
      }
    }
  }
})
