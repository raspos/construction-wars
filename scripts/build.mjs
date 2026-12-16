import {readFileSync,writeFileSync} from 'node:fs'
import {AS_OF,coverage,reviewedRows,summarize,inPeriod,provinces,JOINT,UNKNOWN} from '../stats.mjs'
import {normalize} from './normalize.mjs'
import assert from 'node:assert/strict'

const input=JSON.parse(readFileSync(process.argv[2]||'capital.json','utf8'))
const reviews=JSON.parse(readFileSync(new URL('./contractors.json',import.meta.url),'utf8'))
const rawList=JSON.parse(readFileSync(new URL('./joint-raw.json',import.meta.url),'utf8'))
const byCode=JSON.parse(readFileSync(new URL('./joint-sources.json',import.meta.url),'utf8'))
const mixedReviews=JSON.parse(readFileSync(new URL('./mixed-reviews.json',import.meta.url),'utf8'))
const unitReviews=JSON.parse(readFileSync(new URL('./unit-reviews.json',import.meta.url),'utf8'))
const unitChecks=JSON.parse(readFileSync(new URL('./unit-checks.json',import.meta.url),'utf8'))
const used=new Set()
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
  const discrepancy=unitChecks[r.area.slice(0,2)].conflicts[r.code]
  if(discrepancy){
    const [base,monthly]=discrepancy
    assert(base===r.units && Number.isSafeInteger(monthly) && monthly>=0 && base!==monthly,r.code)
    r.monthlyUnits=monthly
    const doc=unitReviews[r.code]
    assert(doc?.base===base && [base,monthly].includes(doc.units) && doc.note && doc.links.length>=2,r.code)
    assert(doc.links.every(([t,u])=>t && /^https?:\/\//.test(u)),r.code)
    if(doc.kb){
      assert(doc.monthly===monthly && doc.naver?.method,r.code)
      for(const source of [doc.naver,doc.kb])
        assert(source.units===null || (Number.isSafeInteger(source.units) && source.units>0),r.code)
      if(doc.naver.units==null || doc.kb.units==null){
        const check=doc.recheck
        assert(check?.evidence && check.date && check.units===doc.units,r.code)
        const buildings=check.publicRecords.groups.flatMap(g=>Object.values(g.buildings))
        assert(buildings.every(n=>Number.isSafeInteger(n)&&n>0) && buildings.reduce((n,v)=>n+v,0)===doc.units,r.code)
        if(check.parts)assert(check.label && check.parts.reduce((n,v)=>n+v,0)===doc.units,r.code)
      }
      assert(doc.kb.units===doc.units || doc.officialUnits===doc.units ||
        (doc.kb.units===doc.naver.units && doc.units===monthly && doc.kb.units>doc.units),r.code)
    }else assert(doc.units===monthly,r.code)
    r.unitReview=doc
  }
  if(r.raw.startsWith('대책위원회장')) r.raw='대책위원회장 [개인명 비공개]'
  if(r.raw==='동원건설(248세대)/두산건설(248세대)'){
    r.parts=[['동원건설',248],['두산건설',248]]
    assert.equal(r.parts.reduce((n,[,amount])=>n+amount,0),r.units)
    r.builder='동원건설 · 두산건설'
  } else r.builder=normalize(r.raw)
  if(mixedReviews[r.code]){
    const item=mixedReviews[r.code]
    assert(r.category==='주상복합' && item.raw===r.raw && item.units===r.units && item.names.length===1 && item.links.length,r.code)
    r.mixedReview={before:r.builder,note:item.note,links:item.links}
    r.builder=normalize(item.names[0])
  }
  if(r.category==='주상복합' && ['군인공제회','국민자산신탁','서울주택도시개발공사','인천도시공사','대한주택공사','한국토지주택공사'].includes(r.builder)){
    r.builder=UNKNOWN
    r.unknownNote='기관 또는 신탁사 명의로 기재돼 발주·시행과 시공을 구별할 수 없습니다. 기존 아파트 대조 조사에 포함되지 않은 주상복합입니다.'
  }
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
  const alias=r.unitReview?.alias
  if(alias){
    assert(alias[0]===r.raw && alias[1]===normalize(alias[1]) && !r.audit && !r.parts,r.code)
    r.builder=alias[1]
  }
  if(r.builder===JOINT){
    const doc=byCode[r.code]
    assert(doc || !r.audit && Object.hasOwn(rawList,r.raw), '공동시공 검토 누락 '+r.code)
    if(doc){
      used.add(r.code)
      assert.equal(doc.raw,r.raw,r.code)
      assert(doc.note && Array.isArray(doc.names),r.code)
      r.jointNote=doc.note
      if(doc.links?.length)r.jointLinks=doc.links
    }
    const names=doc?.names??rawList[r.raw]
    if(typeof names==='string')r.jointNote=names
    else if(names.length){
      assert.notEqual(r.audit?.basis,'보류',r.code)
      const list=names.map(name=>name.startsWith('㈜')?name:normalize(name))
      assert(list.every(name=>name && ![JOINT,UNKNOWN].includes(name)),r.code+' '+names)
      assert(new Set(list).size===list.length,r.code)
      if(list.length===1){
        assert(doc?.single && doc.links?.length && !doc.units && !r.audit && /조합/.test(r.raw),r.code)
        r.jointBefore=r.builder
        r.builder=list[0]
      }else if(doc?.units){
        assert(doc.units.length===list.length&&doc.units.every(n=>Number.isSafeInteger(n)&&n>0),r.code)
        assert.equal(doc.units.reduce((a,b)=>a+b,0),r.units,r.code)
        r.parts=list.map((name,i)=>[name,doc.units[i]])
        r.builder=list.join(' · ')
      }else r.equal=list
    }
  }
}
assert.equal(input.filter(r=>r.unitReview).length,Object.keys(unitReviews).length)
assert(!input.some(r=>r.unitReview && r.parts))
for(const [region,check] of Object.entries(unitChecks)){
  const areaRows=input.filter(r=>r.area.startsWith(region))
  assert.equal(check.matched+check.unmatched,areaRows.length,region)
  assert.equal(areaRows.filter(r=>r.monthlyUnits!=null).length,Object.keys(check.conflicts).length,region)
}
assert.equal(used.size,Object.keys(byCode).length,'공동시공 추가 근거의 단지코드 확인 필요')
assert(Object.keys(reviews).every(id=>seen.has(id)),'대조 목록에서 원자료에 없는 단지 발견')
const effective=reviewedRows(input)
const totals=coverage(input)
console.table(totals)
for (const recent of [false,true]) {
  for(const area of ['수도권',...provinces]){
    const stats=summarize(effective.filter(r=>inPeriod(r,recent) && (area==='수도권'||area===r.province)))
    const {units,ranked,joint,unknown}=stats
    assert(Math.abs(units-ranked.reduce((v,r)=>v+r.units,0)-unknown.units-joint.units)<1e-7)
    console.log(recent?'최근':'전체',area,units,ranked.slice(0,5).map(g=>g.name+' '+g.units).join(' / '))
  }
}
writeFileSync('data/apartments.json',JSON.stringify(input))
writeFileSync('data/coverage.json',JSON.stringify(totals,null,2)+'\n')
writeFileSync('data/coverage-reviewed.json',JSON.stringify(coverage(effective),null,2)+'\n')

const columns=['코드','단지명','시도','시군구','주택유형','기본정보','관리비 표','네이버 단지번호','네이버 연계 가구 수','네이버 확인 경로','KB 가구 수','KB 단지명','KB 지번','KB 사용승인일','집계 가구 수','변동','판정','판정 근거','출처','지도']
const crosscheck=effective.filter(r=>r.unitReview?.kb).map(r=>{
  const {naver,kb,links,note}=r.unitReview
  return [r.code,r.name,r.province,r.district,r.category,r.originalUnits,r.monthlyUnits,
    naver.ids.join(' / '),naver.units??'미확인',naver.method,kb.units??'미확인',kb.name,kb.address,kb.date,
    r.units,r.units-r.originalUnits,r.units===r.originalUnits?'유지':'보정',note,links.map(([,url])=>url).join(' | '),
    'https://raspos.github.io/construction-wars/?apt='+r.code]
})
const extra=effective.filter(r=>r.unitReview?.recheck)
  .sort((a,b)=>Number(!!a.unitReview.kb.units)-Number(!!b.unitReview.kb.units))
  .map(r=>{
    const {naver,kb,note,links,recheck:c}=r.unitReview
    const parts=c.parts?c.label+' '+c.parts.join(' + ')+' = '+c.units:''
    return [r.code,r.name,r.road,r.date,r.originalUnits,r.monthlyUnits,naver.units??'미확인',kb.units??'미확인',
      r.units,c.date,c.evidence,parts,[...new Set(c.publicRecords.groups.map(g=>g.complex))].join(' / '),note,links.map(([,u])=>u).join(' | '),
      'https://raspos.github.io/construction-wars/?apt='+r.code]
  })
const quote=v=>'"'+String(v).replaceAll('"','""')+'"'
function saveCSV(file,header,rows){
  assert(rows.every(r=>r.length===header.length))
  writeFileSync(file,'\uFEFF'+[header,...rows].map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n')
}
saveCSV('data/unit-comparison.csv',columns,crosscheck)
saveCSV('data/unit-recheck.csv',['단지코드','단지명','도로명주소','단지 사용승인일','기본정보','관리비 표','네이버 가구 수','KB 가구 수',
  '최종 주택 수','추가 확인일','대조 자료','주택 수 검산','공시 단지코드','판정 근거와 한계','출처','단지 상세'],extra)
