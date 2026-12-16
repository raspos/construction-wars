import {formatUnits as num, compact, shortName, inPeriod, summarize} from './stats.mjs'
import {color} from './map.mjs'
import {battleReport} from './battle.mjs'

const $=id=>document.getElementById(id)
const ink=['#bf432e','#21669c']
const empty='#bdc7ca',tie='#786388'
const pct=p=>p>0&&p<.05?'&lt;0.1%':p.toFixed(1)+'%'
const dot=paint=>`<i class="swatch" style="background:${paint}"></i>`
const presets=[['현대건설','삼성물산'],['GS건설','대우건설'],['대방건설','반도건설'],['현대건설','현대산업개발']]
const metrics={units:'가구 수',share:'점유율'}

// Reuse the existing district totals for complete districts. A new town or
// neighborhood can cover only part of a district, so regroup its own rows.
function slices(scope,stats,all,recent){
  if(!scope.key)return all
  if(scope.area)return new Map([[scope.area,stats]])
  const filtered=new Map()
  for(const r of scope.rows){
    if(!filtered.has(r.area))filtered.set(r.area,[])
    if(inPeriod(r,recent))filtered.get(r.area).push(r)
  }
  return new Map([...filtered].map(([code,rows])=>[code,scope.group?.codes?summarize(rows):all.get(code)]))
}

// Equal-width legend swatches represent five steps of a square-root scale.
function shade(hex,step){
  const strength=[.24,.41,.60,.80,1][step]
  return '#'+hex.slice(1).match(/../g).map(c=>Math.round(255+(parseInt(c,16)-255)*strength).toString(16).padStart(2,'0')).join('')
}
function colors(report,scope,districts,isDuel,metric){
  const palette=isDuel?ink:[color(report.sides[0].name)]
  const val=r=>isDuel?r.gap:r.sides[0][metric]
  const zone=!!scope.group?.codes
  const max=zone?val(report):Math.max(0,...report.areas.map(val))
  const step=v=>Math.min(4,Math.floor(5*Math.sqrt(v/(max||1))))
  function paint(r){
    const result=r.winner
    const fill=result==='empty'?empty:result==='tie'?tie:shade(palette[+(result==='b')],step(val(r)))
    const values=r.sides.map(s=>s.name+'  '+num(s.units)+'가구 · '+s.share.toFixed(1)+'%'+(s.estimated?' (추정 포함)':''))
    if(isDuel)values.push(outcome(r))
    else values.push(r.sides[0].rank?'지역 내 '+r.sides[0].rank+'위':'시공 실적 없음')
    return {fill,result,summary:values.join('\n')}
  }
  const pins=new Map()
  for(const id of districts.keys())pins.set(id,{fill:empty,summary:'선택 범위 밖 · 누르면 이 지역으로 이동',result:'outside'})
  if(!zone)for(const a of report.areas){
    const point=paint(a)
    if(scope.level>3)point.summary=scope.label+' 기준\n'+point.summary
    pins.set(a.code,point)
  }
  return {pins,zone:paint(report),max,palette,areas:scope.level===2&&!scope.group?[...report.areas.map(r=>r.code)]:undefined}
}
function outcome(r){
  if(r.winner==='empty')return '두 회사 모두 실적 없음'
  if(r.winner==='tie')return '두 회사 동률'
  return r.sides[+(r.winner==='b')].name+' '+num(r.gap)+'가구 우세'
}
function ramp(hex,reverse=false){
  return '<i class="ramp">'+(reverse?[4,3,2,1,0]:[0,1,2,3,4]).map(n=>`<i style="background:${shade(hex,n)}"></i>`).join('')+'</i>'
}

export function comparison({apts,params,html,icon,popup,repaint,share,syncURL,list,goMap,focusControls}){
  const firms=summarize(apts).ranked.map(g=>g.name)
  const known=name=>firms.includes(name)
  const aliases=new Map(firms.map(name=>[name,new Set()]))
  for(const r of apts){
    if(aliases.has(r.builder)&&r.raw)aliases.get(r.builder).add(compact(r.raw))
  }
  const initial=params.get('builder'),other=params.get('vs')
  let a=known(initial)?initial:presets[0][0],b=known(other)&&other!==a?other:rivalFor(a)
  let mode=!known(initial)?'rank':known(other)&&other!==a?'duel':'solo'
  let metric=params.get('metric')==='share'?'share':'units'
  let ctx,showGroups=false,expanded=false,report,paint
  let order=['close','all'].includes(params.get('order'))?params.get('order'):'gap'
  let sort=['units','first'].includes(params.get('order'))?params.get('order'):'share'
  const originalTitle=document.title
  const pairText=pair=>`${html(pair[0])} <em>VS</em> ${html(pair[1])}`
  function rivalFor(name){
    const match=presets.find(p=>p.includes(name))
    return match?match.find(s=>s!==name):presets[0][0]
  }
  function updateURL(u){
    if(mode==='rank')return
    u.searchParams.set('builder',a)
    if(mode==='duel')u.searchParams.set('vs',b)
    if(mode==='solo'&&metric==='share')u.searchParams.set('metric',metric)
    if(mode==='solo'&&sort!=='share')u.searchParams.set('order',sort)
    if(mode==='duel'&&order!=='gap')u.searchParams.set('order',order)
  }
  function change(next,first=a,second=b){
    if(!known(first))return
    $('dialog').close()
    a=first;b=known(second)&&second!==a?second:rivalFor(a)
    if(mode!==next){showGroups=false;order='gap';sort='share'}
    mode=next;expanded=false
    goMap()
    repaint()
    focusControls()
  }
  function openFirm(i){
    const blocked=mode==='duel'?(i===0?b:a):null
    popup(mode==='duel'?(i===0?'첫 번째':'두 번째')+' 건설사 선택':'건설사 선택',
      `<div class="firm-search field">${icon('search')}<input id="firm-query" type="search" placeholder="건설사 이름 검색" aria-label="건설사 이름 검색" autocomplete="off"></div>
       <p class="firm-hint">${html(ctx.scope.label)} · ${ctx.recent?'최근 10년':'전체 기간'} 시공 가구 수 순${blocked?' · '+html(blocked)+' 제외':''}</p>
       <div id="firm-results"></div>`)
    const byName=new Map(ctx.stats.ranked.map(g=>[g.name,g]))
    const choices=[...byName.keys(),...firms.filter(n=>!byName.has(n))].filter(n=>n!==blocked)
    const normalized=choices.map(n=>[compact(n),...aliases.get(n)].join(' '))
    const query=$('firm-query')
    let options,limit=40
    function show(){
      const q=compact(query.value)
      options=choices.filter((n,j)=>normalized[j].includes(q))
      if(q)options.sort((l,r)=>priority(r)-priority(l))
      function priority(n){return compact(n)===q?2:compact(n).startsWith(q)?1:0}
      $('firm-results').innerHTML=options.slice(0,limit).map((name,k)=>{
        const s=byName.get(name)
        return `<button data-firm="${k}" aria-pressed="${name===(i===0?a:b)}">${dot(color(name))}<strong>${html(name)}</strong><small>${s?num(s.units)+'가구':'이 범위 실적 없음'}</small></button>`
      }).join('')+(options.length>limit?'<button id="firm-more">더 보기</button>':'')+
        (!options.length?`<p role="status">${blocked&&compact(blocked)===q?'이미 선택된 회사입니다. 다른 회사를 골라 주세요.':'검색 결과가 없습니다. 건설사 이름을 확인해 주세요.'}</p>`:'')
      if($('firm-more'))$('firm-more').onclick=()=>{const first=limit;limit+=40;show();$('firm-results').children[first].focus()}
    }
    $('firm-results').onclick=e=>{
      const n=e.target.closest('button[data-firm]')
      if(n){const name=options[+n.dataset.firm];change(mode,i===0?name:a,i===1?name:b)}
    }
    query.oninput=()=>{limit=40;show()}
    query.onkeydown=e=>{
      if(e.isComposing||e.keyCode===229)return
      if(e.key==='Enter'||e.key==='ArrowDown'){
        e.preventDefault()
        const first=$('firm-results').querySelector('button[data-firm]')
        if(e.key==='Enter')first?.click()
        else first?.focus()
      }
    }
    $('firm-results').onkeydown=e=>{
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault()
        const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||query
        next?.focus()
      }
    }
    show();query.focus()
  }
  function controls(){
    const solo=mode==='solo',duel=mode==='duel',rank=mode==='rank'
    document.body.dataset.mode=mode
    $('explore').hidden=false
    for(const btn of $('modes').children)btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode))
    $('sets').hidden=!(rank||showGroups)
    $('match-options').hidden=rank
    $('results-tab').textContent=rank?'순위':duel?'대결 결과':'건설사 실적'
    $('ranking').setAttribute('aria-label',rank?'건설사별 순위':duel?'건설사 맞대결 결과':'건설사 실적')
    $('leaders').setAttribute('aria-label',$('results-tab').textContent+' 열기')
    if(rank){
      $('rivals').innerHTML=`<button class="teaser" data-pair="1">추천 맞대결 <b>${pairText(presets[1])}</b>${icon('arrow')}</button>`
      document.title=originalTitle
      return
    }
    const pick=(name,i)=>`<button class="choose-firm" data-pick="${i}" aria-haspopup="dialog" aria-label="${html(name)} 건설사 변경">${dot(solo?color(name):ink[i])}<span>${html(name)}</span>${icon('arrow')}</button>`
    $('rivals').innerHTML=pick(a,0)+(duel?`<button id="swap" aria-label="두 회사 위치 바꾸기" title="두 회사 위치 바꾸기">${icon('swap')}</button>`+pick(b,1):
      `<div class="metric" role="group" aria-label="지도 색상 기준">${Object.entries(metrics).map(([id,name])=>`<button data-metric="${id}" aria-pressed="${metric===id}">${name}</button>`).join('')}</div>`)
    const quick=duel?presets.map((p,i)=>`<button data-pair="${i}" aria-pressed="${a===p[0]&&b===p[1]}">${pairText(p)}</button>`):
      firms.slice(0,8).map(n=>`<button data-profile="${html(n)}" aria-pressed="${a===n}">${html(n)}</button>`)
    $('match-options').innerHTML=`<div class="quick">${quick.join('')}</div>
     <button id="open-presets" aria-haspopup="dialog">${duel?'추천 맞대결':'건설사 빠른 선택'} ${icon('arrow')}</button>
     <button id="more-regions" aria-expanded="${showGroups}" aria-controls="sets">권역·신도시 ${icon('arrow')}</button>`
    $('open-presets').onclick=()=>popup(duel?'추천 맞대결':'건설사 빠른 선택','<div class="preset-list">'+quick.join('')+'</div>')
    document.title=`${duel?a+' vs '+b:a+' 세력 지도'} · ${ctx.scope.label} · ${ctx.recent?'최근 10년':'전체 기간'} | 건설삼국지`
  }
  function legend(){
    const {palette,max}=paint
    const duel=mode==='duel',single=ctx.scope.group?.codes||report.areas.length<=1
    const value=metric==='share'?pct(max):num(max)+'가구'
    const summary=single?'':duel?'진할수록 격차가 큽니다.':`진할수록 ${metric==='units'?'시공 가구 수가 많습니다.':'점유율이 높습니다.'}`
    let key=''
    if(duel)key=`<span>${dot(ink[0])}${html(a)} 우세</span>${single?'':`<span aria-hidden="true">${ramp(ink[0],true)}${ramp(ink[1])}</span>`}<span>${dot(ink[1])}${html(b)} 우세</span><span>${dot(tie)}동률</span>`
    else key=`<span>${dot(palette[0])}${html(a)}</span>${single||!max?'':`<span>낮음 ${ramp(palette[0])} ${value}</span>`}`
    $('key').innerHTML=key+`<span>${dot(empty)}${duel?'양쪽 ':''}실적 없음</span>`+
      (summary?`<small>${summary}</small>`:'')+(ctx.scope.level>3?'<small>지도는 해당 시군구를 표시하고, 수치는 선택한 동네만 집계합니다.</small>':'')
  }
  function firmActions(s,i){
    return `<button class="portfolio" data-portfolio="${i}" ${s.units?'':'disabled'} aria-label="${html(s.name)} 시공 단지 목록">${num(s.rows.length)}개 단지 ${icon('arrow')}</button>`
  }
  function representative(s,i){
    if(!s.units)return ''
    const row=(r,t)=>`<button class="signature" data-apt="${html(r.code)}"><small>${t}</small><span>${html(r.name)}</span><b>${r.date?.slice(0,4)||''}년 · ${num(r.units)}가구</b>${icon('arrow')}</button>`
    const largest=s.rows[0]
    const header=mode==='duel'?`<div class="firm-subhead"><strong>${html(s.name)}</strong>${firmActions(s,i)}</div>`:''
    return `<div class="firm-portfolio">${header}
      ${row(largest,'최다 시공')}${s.oldest&&s.oldest.code!==largest.code?row(s.oldest,'최초 승인'):''}</div>`
  }
  function trend(){
    const [all,last]=ctx.pair.map(t=>t.ranked.find(x=>x.name===a))
    const line=g=>g?`${g.rank}위`:'실적 없음'
    return `<div class="compare"><span>전체 <strong>${line(all)}</strong></span>${icon('arrow')}<span>최근 10년 <strong>${line(last)}</strong></span></div>`
  }
  function soloPanel(s){
    const group=ctx.scope.group?.codes
    const count=report.areas.length
    return `<div class="solo-block">
      <div class="firm-subhead"><strong>${dot(color(a))}${html(a)}</strong>${firmActions(s,0)}</div>
      <div class="firm-total"><b>${num(s.units)}</b>가구 <em>점유율 ${pct(s.share)}</em></div>
      ${count>1&&!group?`<div class="solo-spread">시군구 ${count}곳 중 <b>${s.present}곳</b>에서 시공 · <button data-order="first">1위 ${s.firsts}곳 ${icon('arrow')}</button></div>`:''}
      ${trend()}
      <button class="challenge" data-challenge="${html(a)}">${icon('duel')}다른 건설사와 맞대결 ${icon('arrow')}</button>
    </div>`
  }
  function duelPanel(){
    const [left,right]=report.sides
    const total=left.units+right.units
    const duelBar=(x,n)=>`<div class="score-side side-${n}"><button data-profile="${html(x.name)}" title="${html(x.name)} 세력 지도">${html(x.name)} ${icon('arrow')}</button>
      <div class="firm-total"><b>${num(x.units)}</b>가구</div>
      <span>${x.rank?x.rank+'위 · ':''}점유율 ${pct(x.share)}</span></div>`
    const prev=outcome(battleReport(ctx.pair[ctx.recent?0:1],new Map(),[a,b]))
    const split=total?100*left.units/total:0
    return `<div class="scores">${duelBar(left,0)}<em>VS</em>${duelBar(right,1)}</div>
      ${total?`<div class="split-bar"><i style="width:${split}%"></i></div>`:''}
      <div class="verdict" data-result="${report.winner}">${html(outcome(report))}</div>
      ${report.areas.length>1&&!ctx.scope.group?.codes?`<div class="win-count"><span class="side-0">${left.wins}곳 우세</span><small>동률 ${report.ties} · 실적 없음 ${report.empty}</small><span class="side-1">${right.wins}곳 우세</span></div>`:''}
      <button class="period-flip" data-period="${ctx.recent?'0':'1'}"><span>${ctx.recent?'전체 기간':'최근 10년'}</span><b>${html(prev)}</b>${icon('arrow')}</button>`
  }
  function regionBoard(){
    const duel=mode==='duel'
    const options=duel?[['gap','격차순'],['close','접전순'],['all','전체']]:[['share','점유율순'],['units','가구 수순'],['first','1위 지역']]
    const how=duel?order:sort
    const selected=report.areas.filter(x=>how==='all'||(duel?x.winner!=='empty'&&(how!=='close'||x.sides.every(s=>s.units>0)):how==='first'?x.sides[0].rank===1:x.value>0))
    const score=x=>duel?(how==='close'?-x.gap:x.gap):x.sides[0][how==='share'?'share':'units']
    selected.sort((l,r)=>score(r)-score(l)||l.code.localeCompare(r.code))
    const title=ctx.scope.group?.codes?'지구 내 시군구별 집계':duel?'시군구별 맞대결':'시군구별 실적'
    const max=Math.max(0,...selected.map(x=>Math.abs(score(x))))
    function row(x){
      const [l,r]=x.sides
      const location=ctx.districts.get(x.code)
      const name=shortName(location.sido)+' '+location.name
      const v=duel?(x.winner==='tie'?'동률':x.winner==='empty'?'실적 없음':num(x.gap)+'가구 차이'):`${num(l.units)}가구`
      const label=duel?`<span class="side-0">${num(l.units)}</span><span class="side-1">${num(r.units)}</span>`:
        `<span>${l.rank}위</span><span>${pct(l.share)}</span>`
      const hue=duel?x.winner==='a'?ink[0]:x.winner==='b'?ink[1]:tie:color(a)
      const width=max?100*Math.abs(score(x))/max:0
      const detail=`<span class="area-title">${html(name)}<small>${v}</small></span>${label}<i class="magnitude" style="width:${width}%;background:${hue}"></i>`
      return ctx.scope.group?.codes?`<div class="battle-line">${detail}</div>`:
        `<button class="battle-line" data-region="${x.code}" aria-label="${html(name+' '+(duel?outcome(x):v))}">${detail}${icon('arrow')}</button>`
    }
    return `<div class="area-report">
      <div class="firm-subhead"><strong>${title}</strong>
      <div class="area-sorts">${options.map(([key,label])=>`<button data-order="${key}" aria-pressed="${key===how}">${label}</button>`).join('')}</div></div>
      ${how==='close'?'<p class="note">두 회사 모두 실적이 있는 곳에서 가구 수 차이가 작은 순입니다.</p>':''}
      ${selected.length?`<div class="battle-line caption"><span>지역</span>${duel?`<span class="side-0">${html(a)}</span><span class="side-1">${html(b)}</span>`:'<span>지역 순위</span><span>점유율</span>'}</div>
      ${selected.slice(0,expanded?undefined:10).map(row).join('')}`:'<p class="note">이 조건에 해당하는 지역이 없습니다.</p>'}
      ${selected.length>10?`<button class="more" id="more-areas">${expanded?'접기':num(selected.length)+'곳 모두 보기'} ${icon('arrow')}</button>`:''}
    </div>`
  }
  function panel(){
    const duel=mode==='duel',sides=report.sides,s=sides[0]
    const estimated=sides.reduce((n,g)=>n+g.estimated,0)
    const zero=report.winner==='empty'
    const firmLists=sides.map(representative).join('')
    const regional=report.areas.length>1
    $('board').innerHTML=(duel?duelPanel():soloPanel(s))+
      `<div class="snapshot-actions"><button data-mode="rank">${icon('list')}지역 순위</button><button id="share-match">${icon('share')}결과 공유</button></div>`+
      (zero?`<div class="no-record">선택한 범위에서 ${duel?'두 회사의':'이 회사의'} 시공 실적이 없습니다.${ctx.recent?'<button data-period="0">전체 기간 보기</button>':''}${ctx.scope.key?'<button data-region="">수도권 전체 보기</button>':''}</div>`:'')+
      (!duel?firmLists:'')+
      (regional&&(!zero||duel)?regionBoard():'')+
      (duel?firmLists:'')+
      `<p class="note">점유율은 미확인·미배분을 포함한 지역 전체 가구 기준입니다. ${duel?'우세 지역은 두 회사의 시공 가구 수만 비교합니다. 두 회사 모두 0가구면 실적 없음으로 구분합니다.':'1위 지역에는 공동 1위도 포함합니다.'} ${estimated?'참여사별 균등 배분 추정치가 포함됩니다.':''} 공동시공 단지는 각 회사에 배분한 가구 수를 표시합니다.</p>`
    $('share-match').onclick=share
    if($('more-areas'))$('more-areas').onclick=()=>{
      expanded=!expanded;panel()
      if(!expanded)document.querySelector('.area-report')?.scrollIntoView({block:'start'})
    }
    $('leaders').innerHTML=sides.map((g,i)=>`<span><b style="border-color:${paint.palette[i]}">${html(g.name)}${duel&&regional&&!ctx.scope.group?.codes?' · '+g.wins+'곳 우세':''}</b>${num(g.units)}가구 · ${pct(g.share)}</span>`).join('<em>VS</em>')+
      (duel?'':`<span><b>${s.rank?s.rank+'위':'실적 없음'}</b>${num(s.rows.length)}개 단지</span>`)
  }
  function render(context){
    if(!ctx||ctx.scope!==context.scope||ctx.recent!==context.recent)expanded=false
    ctx=context
    controls()
    if(mode==='rank')return null
    const {scope,stats,all,districts,recent}=ctx
    const duel=mode==='duel'
    const parts=slices(scope,stats,all,recent)
    report=battleReport(stats,parts,duel?[a,b]:[a])
    paint=colors(report,scope,districts,duel,metric)
    const title=duel?'시공 가구 수 차이':`시공 ${metrics[metric]}`
    $('mapTitle').textContent=(scope.key?scope.label:'시군구별')+' · '+title
    $('map').setAttribute('aria-label',(duel?a+' 대 '+b:a)+' '+title+' 지도')
    legend()
    panel()
    return paint
  }
  document.addEventListener('click',e=>{
    const btn=e.target.closest('button')
    if(!btn||!ctx)return
    const d=btn.dataset
    if(d.mode)change(d.mode)
    if(d.pair!==undefined)change('duel',...presets[+d.pair])
    if(d.profile)change('solo',d.profile)
    if(d.challenge){change('duel',d.challenge,b);openFirm(1)}
    if(d.pick!==undefined)openFirm(+d.pick)
    if(btn.id==='swap')change('duel',b,a)
    if(d.metric){metric=d.metric;sort=metric;expanded=false;repaint()}
    if(d.portfolio!==undefined)list(report.sides[+d.portfolio])
    if(d.order){
      if(mode==='solo')sort=d.order
      else order=d.order
      expanded=false;panel();syncURL()
      if(!btn.closest('.area-sorts'))document.querySelector('.area-report')?.scrollIntoView({block:'start'})
    }
    if(d.period!==undefined)ctx.period(!!+d.period)
    if(btn.id==='more-regions'){
      showGroups=!showGroups
      $('sets').hidden=!showGroups
      btn.setAttribute('aria-expanded',String(showGroups))
    }
  })
  function shareText(){
    const [left,right]=report.sides
    const place=ctx.scope.label+' · '+(ctx.recent?'최근 10년':'전체 기간')+' · '+($('mixed').checked?'주상복합 포함':'아파트만')
    const units=s=>s.name+' '+num(s.units)+'가구'
    const result=right?units(left)+' vs '+units(right)+'\n'+outcome(report):units(left)+(left.rank?' · '+left.rank+'위':'')
    return place+'\n'+result+(report.sides.some(s=>s.estimated)?' (공동시공 추정 포함)':'')
  }
  return {updateURL,render,shareText,get mode(){return mode}}
}
