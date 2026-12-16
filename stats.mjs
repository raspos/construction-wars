export const UNKNOWN='시공사 미확인', JOINT='공동시공'
export const AS_OF='2026-12-11', SINCE='2016-12-12'
export const provinces=['서울특별시','경기도','인천광역시']
export const shortName=p=>p==='인천광역시'?'인천':p.slice(0,2)
export const inPeriod=(a,recent)=>!recent || (a.date>=SINCE && a.date<=AS_OF)
export const compact=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·.,()\-]/gu,'')
export const bySize=(a,b)=>b.units-a.units || a.name.localeCompare(b.name,'ko')
// Use an integer common denominator so that thirds, fifths etc. cannot break ties.
// 360360 = lcm(1,...,15). Keep the K-apt total as a whole number throughout.
const scale=360360
export const formatUnits=value=>value.toLocaleString('ko-KR',{maximumFractionDigits:2})
export const allocationLabel=r=>r.equal
  ? `${r.equal.length}사 균등 추정 · 각 1/${r.equal.length} (${formatUnits(100/r.equal.length)}%) · 각 ${formatUnits(r.units/r.equal.length)}가구`
  : ''
export function summarize(rows,{estimate=true}={}){
  const groups=new Map()
  const equal={name:'공동시공 균등 배분',rows:[],units:0}
  let units=0,assigned=0
  for(const r of rows){
    units+=r.units
    const companies=estimate && r.builder===JOINT && !r.parts && r.equal
    if(companies){
      if(companies.length<2 || scale%companies.length || new Set(companies).size!==companies.length)
        throw new Error('잘못된 공동시공 명단 '+r.code)
      equal.rows.push(r)
      equal.units+=r.units
    }
    const divisor=companies?companies.length:1
    const parts=companies?companies.map(name=>[name,r.units]):r.parts
    for(const [name,credit] of parts || [[r.builder,r.units]]){
      if(!groups.has(name)) groups.set(name,{name,units:0,estimated:0,rows:[]})
      const g=groups.get(name)
      const ticks=credit*(scale/divisor)
      assigned+=ticks
      g.units+=ticks
      if(companies)g.estimated+=ticks
      g.rows.push(parts ? {...r,units:credit/divisor,total:r.units} : r)
    }
  }
  if(!Number.isSafeInteger(assigned)||assigned!==units*scale)throw new Error('배분 가구 수 합계 오류')
  equal.rows.sort(bySize)
  for(const g of groups.values()){
    g.units/=scale
    g.estimated/=scale
    g.rows.sort(bySize)
    g.share=units ? g.units/units*100 : 0
  }
  const bucket=name=>groups.get(name)||{name,units:0,rows:[],share:0}
  const joint=bucket(JOINT), unknown=bucket(UNKNOWN)
  groups.delete(JOINT)
  groups.delete(UNKNOWN)
  const ranked=[...groups.values()].filter(g=>g.units>0).sort(bySize)
  ranked.forEach((g,i)=>{g.rank=i && ranked[i-1].units===g.units ? ranked[i-1].rank : i+1})
  const leaders=ranked.filter(r=>r.rank===1)
  return {count:rows.length,units,unknown,joint,equal,ranked,leaders,
    identified:rows.length-unknown.rows.length,
    rate:rows.length ? 100*(1-unknown.rows.length/rows.length) : null}
}
// The stored snapshot and source coverage retain the published K-apt counts.
// Both interactive pages use this same, separately documented set of corrections.
export function reviewedRows(rows){
  return rows.map(r=>r.unitReview ? {...r,units:r.unitReview.units,originalUnits:r.unitReview.base} : r)
}
export function coverage(rows) {
  return [...provinces,'수도권'].map(area=>{
    const subset=rows.filter(r=>area==='수도권'||r.province===area)
    const {count,units,identified,rate,joint,equal,unknown}=summarize(subset)
    return {area,count,units,identified,rate:+rate.toFixed(2),
      missing:unknown.rows.length,missingUnits:unknown.units,
      joint:joint.rows.length,jointUnits:joint.units,
      equal:equal.rows.length,equalUnits:equal.units,
      zeroUnits:subset.filter(a=>!a.units).length,missingDate:subset.filter(a=>!a.date).length}
  })
}
