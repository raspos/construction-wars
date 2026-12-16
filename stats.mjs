export const UNKNOWN='시공사 미확인', JOINT='공동시공'
export const AS_OF='2026-12-11', SINCE='2016-12-12'
export const provinces=['서울특별시','경기도','인천광역시']
export const shortName=p=>p==='인천광역시'?'인천':p.slice(0,2)
export const inPeriod=(a,recent)=>!recent || (a.date>=SINCE && a.date<=AS_OF)
export const compact=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·.,()\-]/gu,'')
export const bySize=(a,b)=>b.units-a.units || a.name.localeCompare(b.name,'ko')
export function summarize(rows){
  const groups=new Map()
  let units=0
  for(const r of rows){
    units+=r.units
    for(const [name,credit] of r.parts || [[r.builder,r.units]]){
      if(!groups.has(name)) groups.set(name,{name,units:0,rows:[]})
      const g=groups.get(name)
      g.units+=credit
      g.rows.push(r.parts ? {...r,units:credit,total:r.units} : r)
    }
  }
  for(const g of groups.values()){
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
  return {count:rows.length,units,unknown,joint,ranked,leaders,
    identified:rows.length-unknown.rows.length,
    rate:rows.length ? 100*(1-unknown.rows.length/rows.length) : null}
}
export function coverage(rows) {
  return [...provinces,'수도권'].map(area=>{
    const subset=rows.filter(r=>area==='수도권'||r.province===area)
    const {count,units,identified,rate,joint,unknown}=summarize(subset)
    return {area,count,units,identified,rate:+rate.toFixed(2),
      missing:unknown.rows.length,missingUnits:unknown.units,
      joint:joint.rows.length,jointUnits:joint.units,
      zeroUnits:subset.filter(a=>!a.units).length,missingDate:subset.filter(a=>!a.date).length}
  })
}
