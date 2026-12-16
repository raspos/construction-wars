import {formatUnits,reviewedRows,allocationLabel,AS_OF,SINCE,compact,inPeriod,provinces,shortName,summarize} from './stats.mjs'

const num = formatUnits
const date = s => s.replaceAll('-', '.')
const html = s => String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const $ = id => document.getElementById(id)
const corrected = row => row.audit.basis!=='보류'
const key = s => compact(s).replace(/^서울(?:특별시|시)/,'서울').replace(/^인천(?:광역시|시)/,'인천')
  .replace(/^경기도/,'경기').replace('목동신시가지','목동')
const districtName = d => d.replace(/^(수원|성남|안양|부천|안산|고양|용인|화성)(.+구)$/,'$1시 $2')
const ordered = (a,b) => Number(corrected(b))-Number(corrected(a)) || b.units-a.units || a.name.localeCompare(b.name,'ko')
const periodLabel = recent => recent ? `사용승인일 ${date(SINCE)} ~ ${date(AS_OF)}` : `${date(AS_OF)} 기준 전체`
let aptOnly=false
const periodParam = recent => (recent ? '&years=10' : '')+(aptOnly?'&housing=apt':'')
const counts = rows => {
  const fixed=rows.filter(corrected).length
  const core=rows.filter(a=>a.audit.scope==='공공').length
  return {fixed,held:rows.length-fixed,core,related:rows.length-core}
}

// Build the district list before filtering so districts with no recent homes stay visible.
export function compareDistricts(rows,recent,retain=false){
  const areas = new Map()
  for(const r of rows){
    if(!areas.has(r.area))areas.set(r.area,{
      id:r.area,province:r.province,name:districtName(r.district),original:r.district,rows:[]
    })
    if(inPeriod(r,recent))areas.get(r.area).rows.push(retain&&r.audit&&!corrected(r)?{...r,builder:r.audit.before,parts:undefined,equal:undefined}:r)
  }
  return [...areas.values()].map(({rows,...place})=>{
    const audited=rows.filter(a=>a.audit).sort(ordered)
    const after=summarize(rows).leaders
    const before=audited.length
      ? summarize(rows.map(r=>r.audit?{...r,builder:r.audit.before,parts:undefined,equal:undefined}:r)).leaders
      : after
    const changed=before.length!==after.length || before.some((g,i)=>g.name!==after[i].name)
    return {...place,after,before,changed,audited,count:rows.length,...counts(audited)}
  }).sort((a,b)=>Number(b.changed)-Number(a.changed) || provinces.indexOf(a.province)-provinces.indexOf(b.province)
    || a.name.localeCompare(b.name,'ko'))
}

const added = row => row.audit.followUp && corrected(row)
const filters = new Map([
  ['new',added], ['held',r=>!corrected(r)], ['portals',r=>r.audit.basis==='포털 일치'],
  ['docs',r=>r.audit.basis==='자료 확인']
])

export function findPlaces(areas,query,changedOnly,decision=''){
  const q=key(query)
  const test=filters.get(decision)
  const agency=({sh:'서울주택도시개발공사',lh:'한국토지주택공사',gh:'경기주택도시공사',주공:'대한주택공사'})[q]
  const results=[]
  for(const area of areas){
    if(changedOnly && !area.changed)continue
    const label=[area.name,area.original].some(name=>key(area.province+name).includes(q))
    const subset=test?area.audited.filter(test):area.audited
    const matches=label?subset:subset.filter(row=>agency?row.audit.before===agency:
      [row.name,row.code,row.road,row.address,row.audit.before,row.builder,row.dong+row.name,area.name+row.name].some(s=>s && key(s).includes(q)))
    if((label&&!test)||matches.length)results.push({...area,matches,open:!label||decision==='new'})
  }
  return results
}

function leader(groups,when,count){
  const tie=groups.length>1
  const title=groups.length?groups.map(g=>html(g.name)).join(' · '):count?'집계 가능한 회사 없음':'자료 없음'
  return `<span class="winner"><small>${when} 1위</small><strong>${title}</strong>
    ${groups.length?`<span>${tie?'공동 1위 · 각 ':''}${num(groups[0].units)}가구</span>`:''}</span>`
}

function evidence(row,recent){
  const a=row.audit
  const links=[...a.links,...(row.jointLinks||[]),...(row.unitReview?.links||[])].filter(([,url])=>/^https?:\/\//i.test(url)).map(([title,url])=>
    `<a href="${html(url)}" target="_blank" rel="noopener noreferrer">${html(title)} ↗</a>`).join('')
  const after=row.builder!==a.before?`${html(a.before)} → <strong>${html(row.builder)}</strong>`:`${html(row.builder)} 유지`
  return `<article class="record" id="apt-${html(row.code)}">
    <div>
      <h4>${html(row.name)} <small>${a.scope==='공공'?'공공기관':'연관'}</small></h4>
      <p class="meta">${html(row.road||row.address)}<br>${num(row.units)}가구 · ${date(row.date)} 사용승인</p>
      <a class="record-link" href="./?apt=${encodeURIComponent(row.code)}${periodParam(recent)}">단지 상세 →</a>
    </div>
    <div>
      <p class="decision">${after} · ${html(a.basis)}</p>
      ${added(row)?'<span class="review-flag">재조사로 확인</span>':''}
      <p class="reason">${html(a.reason)}</p>
      ${row.unitReview?`<p class="reason">가구 수 보정 · 기본정보 ${num(row.originalUnits)}가구 → ${num(row.units)}가구. ${html(row.unitReview.note)}</p>`:''}
      ${row.equal?`<p><strong>${html(allocationLabel(row))}</strong><br>${html(row.equal.join(' · '))}</p>`:''}
      ${row.jointNote?`<p class="reason">${html(row.jointNote)}</p>`:''}
      <dl class="references">
        <dt>K-apt 시공사</dt><dd>${html(row.raw||'기재 없음')}</dd>
        <dt>K-apt 시행사</dt><dd>${html(a.developer||'기재 없음')}</dd>
        <dt>네이버페이 부동산</dt><dd>${html(a.naver||'미확인')}</dd>
        <dt>KB부동산</dt><dd>${html(a.kb||'미확인')}</dd>
      </dl>
      ${links?`<div class="sources">${links}</div>`:''}
    </div>
  </article>`
}

function proof(place,recent){
  const {matches,audited,count,id,name}=place
  const scoped=matches.length!==audited.length
  const groups=[true,false].map(fixed=>{
    const list=matches.filter(row=>corrected(row)===fixed)
    if(!list.length)return ''
    return `<section class="proof-group"><h3>${fixed?'보정':'보류'} ${num(list.length)}단지</h3>
      ${list.map(r=>evidence(r,recent)).join('')}</section>`
  }).join('')
  return `<div class="district-info"><span>${count?`전체 ${num(count)}단지 중 조사 대상 ${num(audited.length)}단지`:'선택한 기간에 등록된 단지가 없습니다.'}
    ${scoped?` · 검색 일치 ${matches.length}단지`:''}</span>
    <a href="./?region=${encodeURIComponent(id)}${periodParam(recent)}">${html(name)} 순위 →</a></div>${groups}`
}

function district(place,i,open){
  const {id,name,province,changed,before,after,count,audited,fixed,held}=place
  return `<details class="district${changed?' moved':''}" data-idx="${i}" data-id="${html(id)}"${open?' open':''}>
    <summary class="compare-grid">
      <span class="place-name"><small>${shortName(province)}</small><b>${html(name)}</b>${changed?'<em>1위 변동</em>':''}</span>
      ${leader(before,'보정 전',count)}
      <svg aria-hidden="true" class="direction" viewBox="0 0 24 24"><path d="M3 12h17m-6-6 6 6-6 6"/></svg>
      ${leader(after,'보정 후',count)}
      <span class="tally">${audited.length?`<span>보정 ${fixed}</span> · 보류 ${held}`:'조사 대상 없음'}</span>
      <svg aria-hidden="true" class="fold" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
    </summary>
    <div class="proof"></div>
  </details>`
}

async function init(){
  try{
    document.documentElement.dataset.theme=localStorage.getItem('cw-theme')||
      (matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')
  }catch{}
  const response=await fetch('./data/apartments.json')
  if(!response.ok)throw new Error(String(response.status))
  aptOnly=new URLSearchParams(location.search).get('housing')==='apt'
  const rows=reviewedRows(await response.json()).filter(r=>!aptOnly||r.category==='아파트')
  const targets=rows.filter(r=>r.audit)
  if(!targets.length){
    $('status').textContent='아직 공개된 대조 결과가 없습니다.'
    return
  }
  const all=counts(targets)
  const second=targets.filter(r=>r.audit.followUp)
  const resolved=second.filter(added)
  $('followup').textContent=`‘이번에 확인’은 1차 조사에서 보류한 뒤 다시 검토한 ${second.length}단지 중 시공 근거를 찾은 ${resolved.length}단지 ${num(summarize(resolved).units)}가구입니다. 기관·확인 상태·검색 조건은 표시할 단지만 좁히며 1위는 해당 지역 전체 단지로 계산합니다.`
  $('universe').textContent=`아파트 중 공공기관 명의로 집계한 ${all.core}단지와 기관명 약칭·지자체·복수 표기 등 연관 ${all.related}단지를 조사했습니다. 두 집단의 보정을 모두 반영했습니다.`
  $('as-of').textContent=date(AS_OF)
  const params=new URLSearchParams(location.search)
  let recent=params.get('years')==='10', changedOnly=params.get('view')==='changed'
  const input=$('lookup'), list=$('comparisons')
  const decision=$('decision')
  if(filters.has(params.get('review')))decision.value=params.get('review')
  const shortcuts=[...document.querySelectorAll('[data-query]')]
  const period=[...$('period').children], view=[...$('view').children]
  const retain=$('retain')
  retain.checked=params.get('hold')==='keep'
  const modes=[false,true].map(keep=>[false,true].map(recent=>compareDistricts(rows,recent,keep)))
  let data=modes[+retain.checked]
  input.value=params.get('q')||''
  let visible=[]
  function fill(el){
    const body=el.querySelector('.proof')
    if(!body.hasChildNodes())body.innerHTML=proof(visible[Number(el.dataset.idx)],recent)
  }
  list.addEventListener('toggle',event=>{
    if(event.target.matches('details.district[open]') && list.contains(event.target))fill(event.target)
  },true)
  function show(keepOpen=false){
    const expanded=new Set(keepOpen?[...list.querySelectorAll('details[open]')].map(el=>el.dataset.id):[])
    const q=input.value.trim()
    const places=data[Number(recent)]
    const agency=shortcuts.find(b=>key(b.dataset.query)===key(q))
    shortcuts.forEach(b=>b.setAttribute('aria-pressed',String(agency===b)))
    $('agency-summary').hidden=!agency
    if(agency){
      const subset=findPlaces(modes[0][Number(recent)],q,false).flatMap(p=>p.matches)
      const stats=summarize(subset)
      const {joint,unknown,equal}=stats
      const split=subset.filter(r=>r.parts?.length).length
      const total=stats.count-joint.rows.length-unknown.rows.length-split-equal.rows.length
      const sh=key(q)==='sh'&&!recent?' 이 중 19곳은 시행사도 SH로 기재됐습니다.':''
      $('agency-summary').textContent=`지도 기준 · ${agency.dataset.query} 명의 ${stats.count}단지 ${num(stats.units)}가구 중 한 업체로 집계한 곳은 ${total}단지, ${split?`업체별로 나눈 곳은 ${split}단지, `:''}균등 추정은 ${equal.rows.length}단지, 미배분은 ${joint.rows.length}단지, 미확인은 ${unknown.rows.length}단지입니다.${sh}`
    }
    visible=findPlaces(places,q,changedOnly,decision.value)
    view.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(!!i===changedOnly)))
    const matches=visible.flatMap(p=>p.matches)
    $('found').textContent=`${num(visible.length)}개 지역 · ${num(matches.length)}단지 · ${num(matches.reduce((s,r)=>s+r.units,0))}가구`
    list.innerHTML=visible.map((p,i)=>district(p,i,expanded.has(p.id) || p.open || !!q && visible.length===1)).join('')||
      `<div class="empty"><p>${q||decision.value?'검색 조건에 맞는 지역이나 조사 단지가 없습니다.':'선택한 기간에는 1위가 바뀐 지역이 없습니다.'}</p><button id="clear">전체 지역 보기</button></div>`
    list.querySelectorAll('details[open]').forEach(fill)
    if(!visible.length)$('clear').onclick=()=>{input.value='';changedOnly=false;decision.value='';show();input.focus()}
    const url=new URL(location.href)
    for(const [k,v] of [['years',recent?'10':''],['view',changedOnly?'changed':''],['q',q],['hold',retain.checked?'keep':''],['review',decision.value]]){
      if(v)url.searchParams.set(k,v)
      else url.searchParams.delete(k)
    }
    history.replaceState(null,'',url)
  }
  function report(){
    data=modes[+retain.checked]
    const areas=data[Number(recent)]
    const moved=areas.filter(p=>p.changed).length
    const subset=areas.flatMap(p=>p.audited)
    const {fixed,held,core,related}=counts(subset)
    const [full,confirmed]=modes.map(m=>m[+recent].filter(x=>x.changed).length)
    const docs=subset.filter(x=>x.audit.basis==='자료 확인').length
    $('explain').textContent=`시공 근거를 찾은 단지만 보정하면 ${confirmed}곳, 보류한 기관 명의 물량을 순위에서 빼면 ${full}곳의 1위가 바뀝니다. ${retain.checked?'현재 표는 보류 단지의 종전 표기를 유지합니다. 지도에는 미확인 처리가 적용됩니다.':'현재 표는 지도와 같은 기준입니다.'}`
    $('range').textContent=periodLabel(recent)+(aptOnly?' · 아파트만':' · 주상복합 포함')
    document.querySelector('.return').href='./?'+periodParam(recent).slice(1)
    $('finding').innerHTML=moved?
      `${areas.length}개 시군구 중 <strong>${moved}곳</strong>에서 1위가 바뀌었습니다.`:
      `${areas.length}개 시군구에서 <strong>1위 변동이 없었습니다.</strong>`
    $('coverage').textContent=`공공기관 ${core}단지와 연관 ${related}단지 조사 · 자료 확인 ${docs}곳 · 포털 일치 ${fixed-docs}곳`
    $('outcomes').innerHTML=`<div><dt>보정</dt><dd>${num(fixed)}<small>단지</small></dd></div>
      <div><dt>보류</dt><dd>${num(held)}<small>단지</small></dd></div>`
    period.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(!!i===recent)))
    view[1].textContent=`1위 변동 ${moved}곳`
    show(true)
  }
  input.addEventListener('input',()=>show())
  decision.onchange=()=>show()
  shortcuts.forEach(b=>{
    b.onclick=()=>{input.value=key(input.value)===key(b.dataset.query)?'':b.dataset.query;changedOnly=false;show()}
  })
  retain.onchange=report
  period.forEach((btn,i)=>{btn.disabled=false;btn.onclick=()=>{recent=!!i;report()}})
  view.forEach((btn,i)=>btn.onclick=()=>{changedOnly=!!i;show()})
  report()
  $('report').hidden=false
  $('status').hidden=true
}

if(typeof document!=='undefined')init().catch(error=>{
  console.error(error)
  $('status').innerHTML='조사 결과를 불러오지 못했습니다. <button>다시 시도</button>'
  $('status').querySelector('button').onclick=()=>location.reload()
})
