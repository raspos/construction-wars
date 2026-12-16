import {readFileSync,writeFileSync} from 'node:fs'
import {AS_OF,coverage,summarize,inPeriod,provinces} from '../stats.mjs'
import {normalize} from './normalize.mjs'
import assert from 'node:assert/strict'

const input=JSON.parse(readFileSync(process.argv[2]||'capital.json','utf8'))
const reviews=JSON.parse(readFileSync(new URL('./contractors.json',import.meta.url),'utf8'))
const districts=JSON.parse(readFileSync('data/districts.geojson','utf8')).features.map(f=>f.properties)
const key=s=>s.replace(/시 (?=.+구$)/,'').replace(/\s/g,'')
const seen=new Set()
for (const r of input) {
  assert(r.code && !seen.has(r.code), '단지코드 중복 또는 누락 '+r.code)
  seen.add(r.code)
  assert(Number.isInteger(r.units) && r.units>=0, '가구 수 오류 '+r.code)
  assert(!r.date || (r.date<=AS_OF && new Date(r.date).toISOString().startsWith(r.date)), r.code+' '+r.date)
  const district=districts.find(d=>r.province===d.sido && key(r.district)===key(d.name))
  assert(district,r.province+' '+r.district+' '+r.code)
  r.area=district.code
  if(r.raw.startsWith('대책위원회장')) r.raw='대책위원회장 [개인명 비공개]'
  if(r.raw==='동원건설(248세대)/두산건설(248세대)'){
    r.parts=[['동원건설',248],['두산건설',248]]
    assert.equal(r.parts.reduce((n,[,amount])=>n+amount,0),r.units)
    r.builder='동원건설 · 두산건설'
  } else r.builder=normalize(r.raw)
  assert(r.builder,r.raw)
  // Reviews are tied to a single K-apt snapshot and unit of management.
  const review=reviews[r.code]
  if(review){
    const {raw,units,after,parts,...audit}=review
    assert.deepEqual([r.raw,r.units,r.builder,!!r.parts],[raw,units,audit.before,false],r.code)
    assert(after && audit.reason && audit.basis,r.code)
    if(parts){
      assert(audit.basis==='자료 확인'&&parts.length>1,r.code)
      assert(parts.every(([co,n])=>co&&Number.isSafeInteger(n)&&n>0),r.code)
      assert.equal(new Set(parts.map(([co])=>co)).size,parts.length,r.code)
      assert.equal(parts.reduce((s,[,n])=>s+n,0),r.units,r.code)
      assert.equal(parts.map(([co])=>co).join(' · '),after,r.code)
      r.parts=parts
    }
    r.audit=audit
    r.builder=after
  }
}
assert(Object.keys(reviews).every(id=>seen.has(id)),'대조 목록에서 원자료에 없는 단지 발견')
const totals=coverage(input)
console.table(totals)
for (const recent of [false,true]) {
  for(const area of ['수도권',...provinces]){
    const stats=summarize(input.filter(r=>inPeriod(r,recent) && (area==='수도권'||area===r.province)))
    const {units,ranked,joint,unknown}=stats
    assert.equal(units,ranked.reduce((v,r)=>v+r.units,0)+unknown.units+joint.units)
    console.log(recent?'최근':'전체',area,units,ranked.slice(0,5).map(g=>g.name+' '+g.units).join(' / '))
  }
}
writeFileSync('data/apartments.json',JSON.stringify(input))
writeFileSync('data/coverage.json',JSON.stringify(totals,null,2)+'\n')
