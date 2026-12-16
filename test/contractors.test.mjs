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
  assert.deepEqual(['자료 확인','포털 일치','보류'].map(b=>core.filter(r=>r.audit.basis===b).length),[27,148,158])
  assert.equal(core.filter(r=>r.audit.naver!=='동일 단지 미확인'&&r.audit.kb!=='동일 단지 미확인').length,260)
  assert.deepEqual([summarize(core).joint.units,summarize(core).unknown.units],[62287,183026])
  assert.equal(targets.length,Object.keys(reviews).length)
  for(const r of targets){
    const a=r.audit
    assert.deepEqual(reviews[r.code],{raw:r.raw,units:r.units,after:r.builder,...a})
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
    assert.ok(!r.parts)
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
            for(const [builder,amount] of r.parts||[[before&&r.audit?r.audit.before:r.builder,r.units]]){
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
