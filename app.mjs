import {summarize,inPeriod,provinces,AS_OF,SINCE,JOINT,UNKNOWN} from './stats.mjs'
import {atlas,color} from './map.mjs'
import {indexAreas,setupSearch} from './search.mjs'
import {about,sourceLink} from './sources.mjs'

const $=id=>document.getElementById(id)
const html=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=id=>`<svg aria-hidden="true"><use href="#i-${id}"/></svg>`
const num=n=>n.toLocaleString('ko-KR'), date=d=>d.replaceAll('-','.')
const percent=p=>p>0&&p<.05?'&lt;0.1%':p.toFixed(1)+'%'
const swatch=name=>`<i class="swatch" style="background:${color(name)}"></i>`
const chosen=(root,i)=>Array.from(root.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
const mobile=()=>matchMedia('(max-width: 800px)').matches
const read=async url=>{const res=await fetch('./data/'+url);if(!res.ok)throw new Error(res.status);return res.json()}
const dialog=$('dialog'),modal=$('modalBody')
let index,rows,districts,scope,geoMap,stats,pair,recent=false,visible=8,openApt='',tipTimer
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
  $('audit').href=recent?'./audit.html?years=10':'./audit.html'
  const u=new URL(location.href)
  u.search=''
  if(scope.key)u.searchParams.set('region',scope.key)
  if(recent)u.searchParams.set('years','10')
  if(openApt)u.searchParams.set('apt',openApt)
  history.replaceState(null,'',u)
}
async function share(){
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
function render(refocus){
  const n=+recent
  pair=[summarize(scope.rows),summarize(scope.rows.filter(r=>inPeriod(r,true)))]
  stats=pair[n]
  const first=rows.reduce((d,r)=>r.date&&r.date<d?r.date:d,AS_OF)
  $('range').textContent=`사용승인일 ${date(recent?SINCE:first)} – ${date(AS_OF)}`
  chosen($('regions'),provinces.indexOf(scope.province)+1)
  chosen($('period'),n)
  $('district').value=scope.area
  geoMap.update(districtStats[n],scope,refocus)
  $('leaders').innerHTML=stats.ranked.length?stats.ranked.slice(0,3).map(g=>
    `<span><b style="border-color:${color(g.name)}">${g.rank}위 ${html(g.name)}</b>${num(g.units)}가구</span>`).join(''):'이 기간에는 순위가 없습니다.'
  $('leaders').onclick=()=>tab(1)
  legend()
  const parent=scope.parent
  const crumb=parent?`<button class="back" data-region="${html(parent.key)}">${icon('arrow')}${html(parent.label)}</button>`:''
  $('rankHead').innerHTML=`<div class="heading"><h2>${html(scope.label)}</h2>${crumb}</div>
    <div class="summary">${num(stats.count)}개 단지 <em>·</em> <b>${num(stats.units)}가구</b>
    <button class="see" id="see" ${stats.count?'':'disabled'}>단지 목록 ${icon('arrow')}</button></div>
    <div class="compare">${pair.map((v,i)=>`<span class="${i===n?'now':''}">${i?'최근 10년':'전체'} 1위 <strong>${html(v.leaders.map(g=>g.name).join(' · ')||'없음')}</strong></span>`).join(icon('arrow'))}</div>`
  table()
  syncURL()
}
function table(){
  const max=stats.ranked[0]?.units,regional=scope.level>=2
  const head=`<div class="cols"><span>순위</span><span>건설사</span><span>시공 가구 수</span><span>점유율</span></div>`
  const groups=stats.ranked.slice(0,visible).map((g,i)=>`<button class="line" data-group="${i}" style="--ink:${color(g.name)};--size:${100*g.units/max}%">
    <span class="pos">${g.rank}</span>
    <span class="company">${html(g.name)}</span><b>${num(g.units)}</b><span class="pct">${percent(g.share)}</span>${icon('arrow')}
    <span class="bar"><i></i></span>${regional?`<small>대표 단지 · ${html(g.rows[0].name)}</small>`:''}
  </button>`).join('')
  const other=[stats.joint,stats.unknown].map((g,i)=>`<button class="other" data-group="${i?-2:-1}" ${g.rows.length?'':'disabled'}><span>${g.name}</span><b>${num(g.units)}가구</b>${icon('arrow')}</button>`).join('')
  const empty=stats.count?'개별 시공사에 배분할 수 있는 가구가 없습니다.':'이 지역에는 해당 기간에 사용승인을 받은 단지가 없습니다.'
  $('board').innerHTML=`${groups?head+groups:`<div class="empty">${empty}${recent?'<button id="showAll">전체 기간 보기</button>':''}</div>`}
    ${stats.ranked.length>8?`<button class="more" id="more">${visible<stats.ranked.length?'순위 더 보기':'접기'} ${icon('arrow')}</button>`:''}
    <div class="others">${other}</div>
    <p class="note">점유율은 선택한 지역·기간의 모든 가구를 기준으로 계산했습니다. 공동시공 중 배분할 수 없는 가구와 시공사 미확인 가구는 순위에서 제외했습니다.</p>`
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
    const name=s.leaders[0]?.name||''
    counts.set(name,(counts.get(name)||0)+1)
  }
  const first=summarize(rows.filter(r=>inPeriod(r,recent))).ranked
  return [...first.map(g=>g.name).filter(n=>counts.has(n)),...(counts.has('')?['']:[])].map(name=>({name,count:counts.get(name)}))
}
function legend(){
  $('key').innerHTML=keyItems().slice(0,6).map(({name})=>`<span>${swatch(name)}${html(name)}</span>`).join('')+
    `<button id="legend">전체 범례 ${icon('arrow')}</button>`
  $('legend').onclick=()=>{
    const data=districtStats[+recent]
    popup('시·군·구 1위 건설사',`<p>${recent?'최근 10년':'전체 기간'} · 건설사별로 1위를 차지한 지역입니다.</p>`+
      keyItems().sort((a,b)=>b.count-a.count).map(({name,count})=>
        `<div class="legendGroup"><strong>${swatch(name)}${html(name||'순위 없음')}</strong> ${count}곳<div>${
          [...data].filter(([,s])=>(s.leaders[0]?.name||'')===name).map(([id])=>`<button data-region="${id}">${html(districts.get(id).name)}</button>`).join('')}</div></div>`).join(''))
  }
}
function list(group){
  const items=group?.rows||scope.rows.filter(a=>inPeriod(a,recent)).sort((a,b)=>b.units-a.units)
  const title=group?.name||scope.label+' 단지 목록'
  popup(title,`<p>${html(scope.label)} · ${recent?'최근 10년':'전체'} · ${num(items.length)}개 단지 · ${num(group?.units??stats.units)}가구</p>
    <div class="list-title">가구 수가 많은 단지부터 표시합니다.</div><div id="entries"></div>
    <button class="more" id="moreApts">단지 더 보기</button>`)
  let offset=0
  function next(){
    $('entries').insertAdjacentHTML('beforeend',items.slice(offset,offset+40).map(a=>`<button class="entry" data-apt="${a.code}"><span>${html(a.name)}<small>${html(index.apartments.get(a.code).label)} · ${a.date.slice(0,4)}년</small></span><b>${a.total?'분담 ':''}${num(a.units)}가구</b>${icon('arrow')}</button>`).join(''))
    offset+=40;$('moreApts').hidden=offset>=items.length
  }
  $('moreApts').onclick=next;next()
}
function detail(code){
  const {r,node,base}=index.apartments.get(code)
  openApt=code;syncURL()
  const val=r.parts?r.parts.map(([name,u])=>name+' '+u+'가구').join(' · '):r.builder
  const lines=[['단지코드',r.code],['총 가구 수',num(r.units)+'가구'],['사용승인일',date(r.date)],['법정동·리',[r.eup,r.dong||'(동·리 미기재)'].filter(Boolean).join(' ')],['법정동 주소',r.address],['도로명 주소',r.road||'미기재'],['시공사 원문',r.raw.trim()?r.raw:'(공란)'],['집계 표기',val]]
  popup(r.name,`<p>${html(node.label)}</p>${!inPeriod(r,recent)?'<div class="alert">최근 10년 준공 집계에 포함되지 않은 단지입니다.</div>':''}
    <dl>${lines.map(([k,v])=>`<dt>${k}</dt><dd>${html(v)}</dd>`).join('')}</dl>
    ${r.builder===JOINT?'<p>회사별 담당 가구 수를 확인할 수 없어 공동시공으로 한 번만 합산했습니다.</p>':''}
    ${r.audit?auditDetail(r):r.builder===UNKNOWN?'<p>원자료만으로 시공사를 특정하기 어려워 미확인으로 분류했습니다.</p>':''}
    ${!r.units?'<p>원자료에 0가구로 기재된 단지입니다.</p>':''}
    <p class="source">출처 · ${sourceLink}<br>해당 파일에서 단지코드로 원문을 대조할 수 있습니다.</p>
    <div class="actions"><button data-region="${node.key}">${html(node.label.split(' ').at(-1))} 순위</button>
    <button data-region="${base.key}">${html(districts.get(r.area).name)} 순위</button>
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
    <a href="./audit.html?q=${encodeURIComponent(r.district)}${recent?'&years=10':''}">이 지역의 보정 전후 1위 보기 →</a></section>`
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const {group,apt,region}=b.dataset
  if(region!==undefined)select(index.regions.get(region))
  if(apt)detail(apt)
  if(group!==undefined)list(+group===-1?stats.joint:+group===-2?stats.unknown:stats.ranked[+group])
})
function setPeriod(value){recent=value;visible=8;render(false)}
async function init(){
  const [apts,geo]=await Promise.all([read('apartments.json'),read('districts.geojson')])
  rows=apts;districts=new Map(geo.features.map(f=>[f.properties.code,f.properties]))
  index=indexAreas(rows,districts)
  for(const n of [0,1])districtStats.push(new Map([...districts.keys()].map(id=>[id,summarize(index.regions.get(id).rows.filter(r=>inPeriod(r,n)))])))
  const params=new URLSearchParams(location.search)
  const apt=index.apartments.get(params.get('apt'))
  scope=index.regions.get(params.get('region'))||apt?.node||index.regions.get('')
  recent=params.get('years')==='10'
  $('total').textContent=num(summarize(rows).units)
  const places=[index.regions.get(''),...provinces.map(p=>[...index.regions.values()].find(a=>a.level===1&&a.province===p))]
  $('regions').innerHTML=places.map(p=>`<button>${p.label}</button>`).join('')
  Array.from($('regions').children).forEach((b,i)=>b.onclick=()=>select(places[i],false))
  Array.from($('period').children).forEach((b,i)=>b.onclick=()=>setPeriod(!!i))
  $('district').innerHTML='<option value="">수도권 전체</option>'+provinces.map(p=>`<optgroup label="${p}">${[...districts.values()].filter(d=>d.sido===p).sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(d=>`<option value="${d.code}">${d.name}</option>`).join('')}</optgroup>`).join('')
  $('district').onchange=e=>select(index.regions.get(e.target.value))
  $('about').onclick=()=>popup('집계 기준과 출처',about(rows))
  $('status').hidden=true;$('canvas').hidden=false
  geoMap=atlas(geo.features,id=>select(index.regions.get(id)))
  $('query').disabled=false;setupSearch(index,select,detail);tab(scope.level>1&&mobile()?1:0)
  render(true)
  if(apt)detail(apt.r.code)
}
init().catch(error=>{
  console.error(error);$('status').hidden=false
  $('status').innerHTML='데이터를 표시할 수 없습니다. <button id="retry">다시 불러오기</button>'
  $('retry').onclick=()=>location.reload()
})
