import {formatUnits,reviewedRows,allocationLabel,summarize,inPeriod,provinces,AS_OF,SINCE,JOINT,UNKNOWN} from './stats.mjs'
import {comparison} from './compare.mjs'
import {atlas,color} from './map.mjs'
import {indexAreas,setupSearch} from './search.mjs'
import {about,sourceLink} from './sources.mjs'

const $=id=>document.getElementById(id)
const html=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=id=>`<svg aria-hidden="true"><use href="#i-${id}"/></svg>`
const num=formatUnits, date=d=>d.replaceAll('-','.')
const percent=p=>p>0&&p<.05?'&lt;0.1%':p.toFixed(1)+'%'
const swatch=name=>`<i class="swatch" style="background:${color(name)}"></i>`
const chosen=(root,i)=>Array.from(root.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
const mobile=()=>matchMedia('(max-width: 800px)').matches
const read=async url=>{const res=await fetch('./data/'+url);if(!res.ok)throw new Error(res.status);return res.json()}
const dialog=$('dialog'),modal=$('modalBody')
let battles,index,rows,districts,scope,geoMap,stats,pair,recent=false,visible=8,openApt='',tipTimer
const districtStats=[]
function notice(s){
  clearTimeout(tipTimer);$('toast').textContent=s;$('toast').hidden=false
  tipTimer=setTimeout(()=>$('toast').hidden=true,2400)
}
function theme(dark){
  document.documentElement.dataset.theme=dark?'dark':'light'
  $('theme').setAttribute('aria-label',dark?'라이트 모드':'다크 모드')
  $('theme').innerHTML=icon(dark?'sun':'moon')
}
theme((localStorage.getItem('cw-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark')
$('theme').onclick=()=>{
  theme(document.documentElement.dataset.theme!=='dark')
  localStorage.setItem('cw-theme',document.documentElement.dataset.theme)
}
function syncURL(){
  const audit=new URL('./audit.html',location.href)
  if(recent)audit.searchParams.set('years','10')
  if(!$('mixed').checked)audit.searchParams.set('housing','apt')
  $('audit').href=audit
  const u=new URL(location.href)
  u.search=''
  if(!$('mixed').checked)u.searchParams.set('housing','apt')
  if(scope.key)u.searchParams.set('region',scope.key)
  if(recent)u.searchParams.set('years','10')
  battles.updateURL(u)
  if(openApt)u.searchParams.set('apt',openApt)
  history.replaceState(null,'',u)
}
async function share(){
  if(mobile()&&navigator.share&&!openApt&&battles?.mode!=='rank'){
    try{await navigator.share({title:document.title,text:battles.shareText(),url:location.href});return}
    catch(error){if(error.name==='AbortError')return}
  }
  try{
    await navigator.clipboard.writeText(location.href)
    if(dialog.open)$('aptShare').textContent='복사 완료'
    else notice('현재 화면 링크를 복사했습니다.')
  }catch{window.prompt('현재 화면 링크를 복사하세요.',location.href)}
}
$('share').onclick=share
function popup(title,content){
  $('modalTitle').textContent=title;modal.innerHTML=content
  if(!dialog.open)dialog.showModal()
  modal.scrollTop=0;$('close').focus()
}
$('close').onclick=()=>dialog.close()
dialog.addEventListener('click',e=>{
  const b=dialog.getBoundingClientRect()
  if(e.target===dialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))dialog.close()
})
dialog.addEventListener('close',()=>{if(openApt){openApt='';syncURL()}})
function tab(n){
  $('canvas').dataset.view=String(n)
  chosen(document.querySelector('.mobile-tabs'),n)
}
Array.from(document.querySelector('.mobile-tabs').children).forEach((b,i)=>b.onclick=()=>tab(i))
function select(next,showRank=true){
  if(!next)return
  if(dialog.open)dialog.close()
  openApt='';scope=next;visible=8
  if(showRank&&mobile())tab(1)
  render(true)
  if(mobile()&&window.scrollY>document.querySelector('.filters').offsetTop)document.querySelector('.filters').scrollIntoView()
}
const sections=['서울 권역','경기 권역','인천 권역','1기 신도시','2기 신도시']
let section='2기 신도시'
const membersOf=name=>[...index.regions.values()].filter(n=>n.group?.section===name&&!n.group.nested)
const chip=n=>html(n.group.short||n.label.replace('신도시',''))
function setSection(name){
  section=name
  for(const b of $('sets').querySelectorAll('[data-section]'))b.setAttribute('aria-pressed',String(b.dataset.section===name))
  const members=membersOf(name)
  $('choices').innerHTML=members.map(n=>`<button data-region="${n.key}" aria-pressed="${[scope.key,scope.group?.nested].includes(n.key)}">${chip(n)}</button>`).join('')
  $('choices').setAttribute('aria-label',name+' 목록')
  $('choices').style.setProperty('--cols',members.length>5?Math.ceil(members.length/2):members.length)
  $('compare-groups').setAttribute('aria-label',name+' 1위 비교')
}
function groupNavigation(){
  $('sets').innerHTML=`<div class="group-menu" role="group" aria-label="권역 분류">
    ${sections.map(name=>`<button data-section="${name}" aria-controls="choices">${name.replace(' 권역','<span> 권역</span>')}</button>`).join('')}
    <button id="compare-groups">1위 비교 ${icon('arrow')}</button>
    </div><div id="choices" role="group"></div>`
  for(const b of $('sets').querySelectorAll('[data-section]'))b.onclick=()=>setSection(b.dataset.section)
  $('compare-groups').onclick=()=>{
    const rank=(node,period)=>{
      const {leaders}=summarize(node.rows.filter(r=>inPeriod(r,period)))
      if(!leaders.length)return '<span>순위 없음</span>'
      return `<span>${html(leaders.map(g=>g.name).join(' · '))}<small>${leaders.length>1?'각 ':''}${num(leaders[0].units)}가구</small></span>`
    }
    const members=membersOf(section)
    const all=section.endsWith('신도시')?{rows:members.flatMap(n=>n.rows)}:null
    const total=all?`<div class="group-row group-total"><b>${members.length}곳 합계</b>${rank(all,false)}${rank(all,true)}</div>`:''
    popup(section+' 1위 비교',`<p>${$('mixed').checked?'아파트·주상복합':'아파트만'} · 최근 10년은 ${date(SINCE)}부터 ${date(AS_OF)}까지입니다. 지역명을 누르면 해당 지역의 순위를 볼 수 있습니다.</p>
      <div class="group-row group-labels"><span>지역</span><span>전체</span><span>최근 10년</span></div>${total}`+
      members.map(n=>`<button class="group-row" data-region="${n.key}"><b>${chip(n)}</b>${rank(n,false)}${rank(n,true)}</button>`).join(''))
  }
  $('sets').hidden=false
}
function relatedGroups(g){
  if(!g.related)return ''
  return `<div class="related" role="group" aria-label="지구별 순위">${g.related.map(k=>{
    const n=index.regions.get(k)
    return `<button data-region="${k}" aria-pressed="${scope.key===k}">${html(n.group.subLabel||n.group.short||n.label)}</button>`
  }).join('')}</div>`
}
function render(refocus){
  const n=+recent
  pair=[summarize(scope.rows),summarize(scope.rows.filter(r=>inPeriod(r,true)))]
  stats=pair[n]
  const first=rows.reduce((d,r)=>r.date&&r.date<d?r.date:d,AS_OF)
  $('range').textContent=`사용승인일 ${date(recent?SINCE:first)} – ${date(AS_OF)}`
  chosen($('regions'),provinces.indexOf(scope.province)+1)
  chosen($('period'),n)
  $('query').placeholder=battles.mode==='rank'?'권역·신도시·동네·단지 검색':'지역·단지 검색'
  $('district').value=scope.area
  const group=scope.group,town=!!group?.codes
  setSection(group?.section||section)
  const parent=scope.parent
  const crumb=parent?`<button class="back" data-region="${html(parent.key)}">${icon('arrow')}${html(parent.label)}</button>`:''
  $('rankHead').innerHTML=`<div class="heading"><h2>${html(scope.label)}</h2>${crumb}</div>
    ${group?`<div class="membership">${html(group.caption||group.districts?.join(' · ')||group.label+' 사업지구')}<button id="members">범위 보기 ${icon('arrow')}</button></div>${relatedGroups(group)}`:''}
    <div class="summary">${num(stats.count)}개 단지 <em>·</em> <b>${num(stats.units)}가구</b>
    <button class="see" id="see" ${stats.count?'':'disabled'}>단지 목록 ${icon('arrow')}</button></div>
    ${battles.mode==='rank'?`<div class="compare">${pair.map((v,i)=>`<span class="${i===n?'now':''}">${i?'최근 10년':'전체'} 1위 <strong>${html(v.leaders.map(g=>g.name).join(' · ')||'없음')}</strong></span>`).join(icon('arrow'))}</div>`:''}`
  $('see').onclick=()=>list()
  if(group)$('members').onclick=()=>membership(group)
  $('leaders').onclick=()=>tab(1)
  const paint=battles.render({scope,stats,pair,all:districtStats[n],districts,recent,period:setPeriod})
  if(!paint){
    $('map').setAttribute('aria-label',town?scope.label+' 경계':'시군구별 1위 시공사 지도')
    $('mapTitle').textContent=town?scope.label+' 경계':group?scope.label+' · 시군구별 1위':'시·군·구별 1위 건설사'
    $('leaders').innerHTML=stats.ranked.length?stats.ranked.slice(0,3).map(g=>
      `<span><b style="border-color:${color(g.name)}">${g.rank}위 ${html(g.name)}</b>${num(g.units)}가구</span>`).join(''):'이 기간에는 순위가 없습니다.'
    legend()
    table()
  }
  geoMap.update(districtStats[n],scope,refocus,stats.leaders,paint)
  syncURL()
}
function table(){
  const max=stats.ranked[0]?.units,regional=scope.level>=2
  const adjusted=scope.rows.filter(r=>r.unitReview&&inPeriod(r,recent))
  const links=[
    stats.equal.rows.length?`<button class="split-note" data-group="-3">균등 추정 ${num(stats.equal.rows.length)}곳 · 1위 비교 ${icon('arrow')}</button>`:'',
    adjusted.length?`<button class="split-note" id="unit-note">가구 수 대조 ${adjusted.length}곳 ${icon('arrow')}</button>`:''
  ].join('')
  const head=(links?`<div class="check-links">${links}</div>`:'')+`<div class="cols"><span>순위</span><span>건설사</span><span>시공 가구 수</span><span>점유율</span></div>`
  const groups=stats.ranked.slice(0,visible).map((g,i)=>`<button class="line" data-group="${i}" style="--ink:${color(g.name)};--size:${100*g.units/max}%">
    <span class="pos">${g.rank}</span>
    <span class="company">${html(g.name)}</span><b>${num(g.units)}</b><span class="pct">${percent(g.share)}</span>${icon('arrow')}
    <span class="bar"><i></i></span>${regional?`<small>대표 단지 · ${html(g.rows[0].name)}</small>`:''}
  </button>`).join('')
  const other=[stats.joint,stats.unknown].map((g,i)=>`<button class="other" data-group="${i?-2:-1}" ${g.rows.length?'':'disabled'}><span>${i?g.name:'공동시공 미배분'}</span><b>${num(g.units)}가구</b>${icon('arrow')}</button>`).join('')
  const empty=stats.count?'개별 시공사에 배분할 수 있는 가구가 없습니다.':'이 지역에는 해당 기간에 사용승인을 받은 단지가 없습니다.'
  $('board').innerHTML=`${groups?head+groups:`<div class="empty">${empty}${recent?'<button id="showAll">전체 기간 보기</button>':''}</div>`}
    ${stats.ranked.length>8?`<button class="more" id="more">${visible<stats.ranked.length?'순위 더 보기':'접기'} ${icon('arrow')}</button>`:''}
    <div class="others">${other}</div>
    <p class="note">점유율은 미배분·미확인 가구까지 포함한 전체 가구 기준입니다. 공동시공은 확인된 담당 가구 수를 우선하고, 참여사만 확인된 곳은 똑같이 나눠 추정했습니다.</p>`
  if($('unit-note'))$('unit-note').onclick=()=>compareUnits(adjusted)
  if($('more'))$('more').onclick=()=>{
    const less=visible>=stats.ranked.length
    visible=less?8:visible+20;table()
    if(less)$('ranking').scrollIntoView({block:'start'})
  }
  if($('showAll'))$('showAll').onclick=()=>setPeriod(false)
}
const keyItems=()=>{
  const counts=new Map()
  for(const s of districtStats[+recent].values()){
    const names=s.leaders.length?s.leaders.map(g=>g.name):['']
    for(const name of names)counts.set(name,(counts.get(name)||0)+1)
  }
  const first=summarize(rows.filter(r=>inPeriod(r,recent))).ranked
  return [...first.map(g=>g.name).filter(n=>counts.has(n)),...(counts.has('')?['']:[])].map(name=>({name,count:counts.get(name)}))
}
function membership(g){
  const towns=g.codes
  const selected=scope.rows.filter(r=>inPeriod(r,recent))
  const checked=towns?selected.filter(r=>g.checked?.includes(r.code)).length:0
  const items=scope.areas.map(id=>[id,selected.filter(r=>r.area===id)])
  popup(g.label+' 집계 범위',`<p>${html(g.rule||g.districts.join(' · ')+'의 전체 단지를 합산했습니다. 다른 권역에도 속한 단지는 이 권역 안에서 한 번만 셉니다.')}</p>
    <p>${recent?'최근 10년':'전체 기간'} · ${$('mixed').checked?'주상복합 포함':'아파트만'}</p>
    ${items.map(([id,items])=>`<div class="area-row"><strong>${html(districts.get(id).name)}</strong><span>${items.length}단지 · ${num(summarize(items).units)}가구</span></div>`).join('')}
    ${towns&&!g.local?`<p>선택한 ${selected.length}단지 중 ${checked}곳은 단지 좌표로, ${selected.length-checked}곳은 주소·지번 또는 사업 자료로 대조했습니다. 대표점이 사업지구 안에 있어도 필지 일부는 경계 밖에 있을 수 있습니다.</p>
      <p class="source"><a target="_blank" rel="noopener" href="https://www.data.go.kr/data/15072165/fileData.do">국토교통부 지구경계 ↗</a></p>`:''}
    <p class="source">${sourceLinks(g.links)}</p>`)
}
function sourceLinks(links=[]){
  return links.filter(([,u])=>/^https?:\/\//.test(u)).map(([t,u])=>`<a target="_blank" rel="noopener noreferrer" href="${html(u)}">${html(t)} ↗</a>`).join(' · ')
}
function legend(){
  if(scope.group?.codes){
    const first=stats.leaders[0]
    $('key').innerHTML=`<span>${stats.leaders.map(g=>swatch(g.name)+html(g.name)).join(' · ')||swatch()+'순위 없음'} ${stats.leaders.length>1?'공동 1위':first?'1위':''}</span><button id="legend">집계 범위 ${icon('arrow')}</button>`
    $('legend').onclick=()=>membership(scope.group)
    return
  }
  $('key').innerHTML=keyItems().slice(0,6).map(({name})=>`<span>${swatch(name)}${html(name)}</span>`).join('')+
    `<button id="legend">전체 범례 ${icon('arrow')}</button>`
  $('legend').onclick=()=>{
    const data=districtStats[+recent]
    popup('시·군·구 1위 건설사',`<p>${recent?'최근 10년':'전체 기간'} · 공동 1위 지역은 빗금으로 표시하며 각 회사에 포함합니다.</p>`+
      keyItems().sort((a,b)=>b.count-a.count).map(({name,count})=>
        `<div class="legendGroup"><strong>${swatch(name)}${html(name||'순위 없음')}</strong> ${count}곳<div>${
          [...data].filter(([,s])=>name?s.leaders.some(g=>g.name===name):!s.leaders.length).map(([id])=>`<button data-region="${id}">${html(districts.get(id).name)}</button>`).join('')}</div></div>`).join(''))
  }
}
function leaderLine(label,{leaders}){
  const top=leaders.length
    ? html(leaders.map(g=>g.name).join(' · '))+' '+(leaders.length>1?'각 ':'')+num(leaders[0].units)+'가구'
    : '순위 없음'
  return `<div class="area-row"><strong>${label}</strong><span>${top}</span></div>`
}
function compareUnits(adjusted){
  const period=scope.rows.filter(r=>inPeriod(r,recent))
  const base=summarize(period.map(r=>r.unitReview?{...r,units:r.originalUnits}:r))
  const difference=r=>Math.abs(r.originalUnits-r.units)
  popup('가구 수 대조',`<section class="estimate-compare">
    <h3>${html(scope.label)} · ${recent?'최근 10년':'전체 기간'}</h3>
    <p>기본정보 ${num(base.units)}가구 → 보정 후 ${num(stats.units)}가구</p>
    ${leaderLine('기본정보 1위',base)}${leaderLine('보정 후 1위',stats)}
    <p>시공사와 배분 방식은 그대로 두고 가구 수만 비교했습니다. ${adjusted.filter(r=>r.units!==r.originalUnits).length}곳을 보정했고, 나머지는 기본정보를 유지했습니다.</p>
    </section>${adjusted.sort((a,b)=>difference(b)-difference(a)).map(r=>`<button class="entry" data-apt="${r.code}"><span>${html(r.name)}<small>${html(r.district)} · ${r.originalUnits===r.units?num(r.units)+'가구 유지':num(r.originalUnits)+' → '+num(r.units)+'가구'}</small></span>${icon('arrow')}</button>`).join('')}`)
}
function compareEstimates(){
  const base=summarize(scope.rows.filter(r=>inPeriod(r,recent)),{estimate:false})
  return `<section class="estimate-compare"><h3>${html(scope.label)} 1위 비교</h3>
    ${leaderLine('균등 추정 제외',base)}${leaderLine('균등 추정 포함',stats)}
    <p>‘제외’에서는 아래 단지를 미배분으로 둡니다. 회사별 담당 가구 수가 확인된 곳은 두 경우 모두 그대로 반영합니다.</p></section>`
}
function list(group){
  const items=group?.rows||scope.rows.filter(a=>inPeriod(a,recent)).sort((a,b)=>b.units-a.units)
  const title=group===stats.joint?'공동시공 미배분':group?.name||scope.label+' 단지 목록'
  const firm=group&&stats.ranked.some(g=>g.name===group.name)
  popup(title,`${firm?`<div class="actions launch"><button data-profile="${html(group.name)}">${icon('map')}세력 지도</button><button data-challenge="${html(group.name)}">${icon('duel')}맞대결</button></div>`:''}<p>${html(scope.label)} · ${recent?'최근 10년':'전체'} · ${num(items.length)}개 단지 · ${num(group?.units??stats.units)}가구</p>
    ${group===stats.equal?compareEstimates():group?.estimated?`<p>이 중 공동시공 균등 배분 추정치는 ${num(group.estimated)}가구입니다.</p>`:''}
    <div class="list-title">가구 수가 많은 단지부터 표시합니다.</div><div id="entries"></div>
    <button class="more" id="moreApts">단지 더 보기</button>`)
  let offset=0
  function next(){
    $('entries').insertAdjacentHTML('beforeend',items.slice(offset,offset+40).map(a=>`<button class="entry" data-apt="${a.code}"><span>${html(a.name)}<small>${html(index.apartments.get(a.code).label)} · ${a.category} · ${a.date?a.date.slice(0,4)+'년':'승인일 미기재'}</small>${group===stats.equal?`<small class="credit">${html(a.equal.join(' · '))}<br>${allocationLabel(a)}</small>`:group===stats.joint?`<small>${html(a.jointNote)}</small>`:''}</span><b>${a.equal&&a.total?'추정 ':a.total?'분담 ':''}${num(a.units)}가구</b>${icon('arrow')}</button>`).join(''))
    offset+=40;$('moreApts').hidden=offset>=items.length
  }
  $('moreApts').onclick=next;next()
}
function unitDetail(r){
  const {naver,kb,note,links,recheck}=r.unitReview
  const title=r.originalUnits===r.units?'가구 수 유지 · '+num(r.units)+'가구':
    '가구 수 보정 · '+num(r.originalUnits)+' → '+num(r.units)+'가구'
  const count=n=>n==null?'미확인':num(n)+'가구'
  const url='https://www.k-apt.go.kr/cmmn/introMmentPop.do?bjdCode='+r.area.slice(0,2)+'&searchOccuDate=202610&upYn=Y'
  return `<section class="audit-note unit-review"><h3>${title}</h3>
    <p>단지 기본정보 ${count(r.originalUnits)} · 2026년 10월 관리비 표 ${count(r.monthlyUnits)}</p>
    ${kb?`<dl><dt>네이버 연계</dt><dd>${count(naver.units)} · ${html(naver.method)}</dd>
      <dt>KB부동산</dt><dd>${count(kb.units)} ${html(kb.name)}</dd></dl>`:''}
    ${recheck?`<div class="unit-proof"><strong>${date(recheck.date)} 추가 검증</strong>
      <p>${html(recheck.evidence)}</p>
      <p>공시 단지코드 ${[...new Set(recheck.publicRecords.groups.map(g=>html(g.complex)))].join(' · ')}</p>
      ${recheck.parts?`<p>${html(recheck.label)} · ${recheck.parts.map(num).join(' + ')} = ${num(r.units)}가구</p>`:''}</div>`:''}
    <p>${html(note)}</p><p>${sourceLinks([['관리비 공개표',url],...links])}</p></section>`
}
function detail(code){
  const {r,node,base}=index.apartments.get(code)
  openApt=code;syncURL()
  const val=r.parts?r.parts.map(([name,u])=>name+' '+num(u)+'가구').join(' · '):r.equal?r.equal.join(' · '):r.builder
  const lines=[['단지코드',r.code],['단지분류',r.category],['총 가구 수',num(r.units)+'가구'],['사용승인일',date(r.date)],['법정동·리',[r.eup,r.dong||'(동·리 미기재)'].filter(Boolean).join(' ')],['법정동 주소',r.address],['도로명 주소',r.road||'미기재'],['시공사 원문',r.raw.trim()?r.raw:'(공란)'],['집계 표기',val]]
  const locations=[...index.regions.values()].filter(n=>n.group?.codes?.includes(code))
  const town=locations.find(n=>n.group.specific)||locations[0]
  const locationCheck=town?.group.additional?.[code]
  if(town)lines.push([town.group.local?'인천 권역':'신도시',town.label+' · '+(locationCheck?.method||(town.group.local?'행정구역 기준':town.group.checked?.includes(code)?'단지 좌표 대조':'주소·사업 자료 대조'))])
  popup(r.name,`<p>${html(node.label)}</p>${!inPeriod(r,recent)?'<div class="alert">최근 10년 준공 집계에 포함되지 않은 단지입니다.</div>':''}
    ${stats.ranked.some(g=>g.name===r.builder)?`<div class="actions launch"><button data-profile="${html(r.builder)}">${html(r.builder)} 세력 지도 ${icon('arrow')}</button></div>`:''}
    <dl>${lines.map(([k,v])=>`<dt>${k}</dt><dd>${html(v)}</dd>`).join('')}</dl>
    ${r.equal?`<div class="allocation"><strong>공동시공 · ${allocationLabel(r)}</strong><p>담당 가구 수가 확인되지 않아 ${num(r.units)}가구를 똑같이 나눴습니다. 순위는 반올림 전 값으로 계산합니다.</p></div>`:r.builder===JOINT?'<p>참여 명단이나 시공 범위가 불명확해 공동시공 미배분으로 남겼습니다.</p>':''}
    ${r.jointNote||r.mixedReview?`<section class="audit-note"><h3>${r.mixedReview?'주상복합 시공사 대조':r.parts?'공구·동별 배분 근거':r.jointBefore?'시공사 구분 근거':'공동시공 판단 근거'}</h3><p>${html(r.jointNote||r.mixedReview.note)}</p><p>${sourceLinks(r.jointLinks||r.mixedReview?.links)}</p></section>`:''}
    ${locationCheck?`<section class="audit-note"><h3>신도시 위치 확인</h3><p>${html(locationCheck.note)}</p><p>${sourceLinks(locationCheck.links)}</p></section>`:''}
    ${r.unitReview?unitDetail(r):''}
    ${r.audit?auditDetail(r):r.builder===UNKNOWN?`<p>${html(r.unknownNote||'원자료만으로 시공사를 특정하기 어려워 미확인으로 분류했습니다.')}</p>`:''}
    ${!r.units?'<p>원자료에 0가구로 기재된 단지입니다.</p>':''}
    <p class="source">출처 · ${sourceLink}<br>해당 파일에서 단지코드로 원문을 대조할 수 있습니다.</p>
    <div class="actions"><button data-region="${node.key}">${html(node.label.split(' ').at(-1))} 순위</button>
    <button data-region="${base.key}">${html(districts.get(r.area).name)} 순위</button>
    ${town?`<button data-region="${town.key}">${html(town.label)} 순위</button>`:''}
    <button id="aptShare">${icon('share')} 링크</button></div>`)
  $('aptShare').onclick=share
}
function auditDetail(r){
  const a=r.audit
  return `<section class="audit-note">
    <h3>시공사 대조 · ${html(a.basis)}</h3>
    <p>시행사 원문 · ${html(a.developer||'미기재')}<br>보정 전 집계 · ${html(a.before)}</p>
    <p>${html(a.reason)}</p>
    <p>네이버페이 · ${html(a.naver)}<br>KB부동산 · ${html(a.kb)}</p>
    <p>${a.links.map(([name,url])=>`<a href="${html(url)}" target="_blank" rel="noopener noreferrer">${html(name)} ↗</a>`).join(' · ')}</p>
    <a href="./audit.html?q=${encodeURIComponent(r.district)}${recent?'&years=10':''}${$('mixed').checked?'':'&housing=apt'}">이 지역의 보정 전후 1위 보기 →</a></section>`
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const {group,apt,region}=b.dataset
  if(region!==undefined)select(index.regions.get(region))
  if(apt)detail(apt)
  if(group!==undefined)list(+group===-3?stats.equal:+group===-1?stats.joint:+group===-2?stats.unknown:stats.ranked[+group])
})
function setPeriod(value){recent=value;visible=8;render(false)}
async function init(){
  const [raw,geo,sets,towns]=await Promise.all([read('apartments.json'),read('districts.geojson'),read('groups.json'),read('towns.geojson')])
  const apts=reviewedRows(raw)
  districts=new Map(geo.features.map(f=>[f.properties.code,f.properties]))
  const params=new URLSearchParams(location.search)
  $('mixed').checked=params.get('housing')!=='apt'
  recent=params.get('years')==='10'
  function reload(){
    rows=$('mixed').checked?apts:apts.filter(r=>r.category==='아파트')
    index=indexAreas(rows,districts,sets)
    districtStats.length=0
    for(const n of [0,1])districtStats.push(new Map([...districts.keys()].map(id=>[id,summarize(index.regions.get(id).rows.filter(r=>inPeriod(r,n)))])))
    $('total').textContent=num(summarize(rows).units)
    $('housing').textContent=$('mixed').checked?'아파트·주상복합':'아파트'
    const places=['','11','41','28'].map(k=>index.regions.get(k))
    $('regions').innerHTML=places.map(p=>`<button>${p.label}</button>`).join('')
    Array.from($('regions').children).forEach((b,i)=>b.onclick=()=>select(places[i],false))
  }
  reload()
  const apt=index.apartments.get(params.get('apt'))
  scope=index.regions.get(params.get('region'))||(params.has('builder')?null:apt?.node)||index.regions.get('')
  battles=comparison({apts,params,html,icon,popup,share,syncURL,list,
    goMap:()=>{if(mobile())tab(0)},
    repaint:()=>render(false),
    focusControls:()=>{if($('explore').getBoundingClientRect().top<0)$('explore').scrollIntoView({block:'start'})}
  })
  groupNavigation()
  Array.from($('period').children).forEach((b,i)=>b.onclick=()=>setPeriod(!!i))
  $('district').innerHTML='<option value="">수도권 전체</option>'+provinces.map(p=>`<optgroup label="${p}">${[...districts.values()].filter(d=>d.sido===p).sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(d=>`<option value="${d.code}">${d.name}</option>`).join('')}</optgroup>`).join('')
  $('district').onchange=e=>select(index.regions.get(e.target.value))
  $('about').onclick=()=>popup('집계 기준과 출처',about(apts))
  $('status').hidden=true;$('canvas').hidden=false
  geoMap=atlas(geo.features,id=>select(index.regions.get(id)),towns.features)
  const resetSearch=setupSearch(index,select,detail)
  $('mixed').onchange=()=>{
    const key=scope.key,parent=scope.parent?.key
    reload()
    resetSearch(index)
    select(index.regions.get(key)||index.regions.get(parent)||index.regions.get(''),false)
  }
  tab(scope.level>1&&mobile()&&battles.mode==='rank'?1:0)
  render(true)
  if(apt)detail(apt.r.code)
}
init().catch(error=>{
  console.error(error);$('status').hidden=false
  $('status').innerHTML='데이터를 표시할 수 없습니다. <button id="retry">다시 불러오기</button>'
  $('retry').onclick=()=>location.reload()
})
