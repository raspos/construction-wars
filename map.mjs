// Local equirectangular projection in km at 37.6° N.
const project=([x,y])=>[(x-127)*88.2,(37.6-y)*111]
const palette={
  '현대건설':'#c04d36','대우건설':'#2f739e','GS건설':'#22846f','삼성물산':'#745496',
  '현대산업개발':'#d59622','대한주택공사':'#416290','한국토지주택공사':'#a34b71',
  '대림산업':'#a67249','롯데건설':'#bd6a84','한신공영':'#578450','포스코이앤씨':'#14788c',
  'SK에코플랜트':'#846449','서희건설':'#6d8c40','동문건설':'#467977','제일건설':'#8678ac',
  '호반건설':'#b66c32','주은산업':'#718497','대방건설':'#b55267','화성개발':'#817a3e',
  '일신건영':'#6b88b9','현진종합건설':'#579e94','DL이앤씨':'#4e6197','BS한양':'#907379',
  '서울주택도시개발공사':'#887538','중흥건설':'#6b896d','건영':'#51617b','벽산건설':'#8b6557',
  '동아건설':'#795077','월드건설':'#507e8f','한국건설':'#67839b','효성중공업':'#707641',
  '금호건설':'#866c9c','한화건설':'#cc7549','네오밸류':'#747e9d','동부건설':'#90604b',
  '중흥토건':'#67894b','이수건설':'#67618e','남양건설':'#885c9b','부영주택':'#737d97',
  '금강주택':'#806943','두산건설':'#537470'
}
export const color=name=>name ? (palette[name] || '#718499') : '#adb5bc'
const make=(tag,params,parent)=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
  Object.entries(params).forEach(([k,v])=>el.setAttribute(k,v))
  parent.append(el)
  return el
}
const el=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:2})
export function atlas(features,onSelect,towns=[]){
  const svg=el('map'), tip=el('tip'),host=el('viewport')
  let scale=1,zoom=1,cx=0,cy=0,w=0,h=0,selected='',province='',current
  const layer=make('g',{},svg),overlay=make('g',{class:'town-layer'},svg),labels=make('g',{'pointer-events':'none'},svg)
  const stripes=make('defs',{},svg)
  function districtFill(p,leaders){
    if(leaders.length<2)return p.fill
    const id='tie-'+p.code
    const pattern=make('pattern',{id,width:leaders.length*6,height:6,patternUnits:'userSpaceOnUse'},stripes)
    leaders.forEach((g,i)=>make('rect',{x:i*6,y:0,width:6.1,height:6.1,fill:color(g.name)},pattern))
    return 'url(#'+id+')'
  }
  let group=null,outline=null
  const townLabel=make('text',{'text-anchor':'middle','dominant-baseline':'central',class:'active','font-size':15},labels)
  const activePin=p=>group?group.includes(p.code):selected===p.code
  const outlines=towns.map(({properties,geometry})=>{
    const points=[]
    const polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates
    const path=polys.flat().map(ring=>'M'+ring.map(coord=>{
      const point=project(coord)
      points.push(point)
      return point.join(',')
    }).join('L')+'Z').join('')
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
    return {key:properties.key,path,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)}
  })
  const featuresByCode=new Map()
  const pins=features.map(({properties:p,geometry})=>{
    const polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
    const d=polys.flat().map(ring=>'M'+ring.map(point=>{
      const [x,y]=project(point)
      if(point[0]>126.08){
        x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
      }
      return x.toFixed(3)+','+y.toFixed(3)
    }).join('L')+'Z').join('')
    const area=make('path',{d,'fill-rule':'evenodd','data-area':p.code,role:'button',tabindex:'0'},layer)
    const label=make('text',{'text-anchor':'middle','dominant-baseline':'central'},labels)
    const item={...p,area,label,center:project(p.center),x0,x1,y0,y1,size:(x1-x0)*(y1-y0)}
    featuresByCode.set(p.code,item)
    area.addEventListener('click',e=>{if(!moved||!e.detail)select()})
    const select=()=>{tip.hidden=true;onSelect(p.code)}
    area.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select()}})
    area.addEventListener('focus',()=>{if(area.matches(':focus-visible')){const [x,y]=screen(item.center); if(x<0||x>w||y<0||y>h){[cx,cy]=item.center;draw()} hover(item,...screen(item.center))}})
    area.addEventListener('blur',hide)
    area.addEventListener('pointerleave',hide)
    area.addEventListener('pointermove',e=>{
      if(e.pointerType!=='touch'&&!pointers.size){const b=svg.getBoundingClientRect();hover(item,e.clientX-b.left,e.clientY-b.top)}
    })
    return item
  }).sort((a,b)=>b.size-a.size)
  function hide(){tip.hidden=true}
  function hover(p,x,y){
    tip.hidden=false
    tip.textContent=p.name+'\n'+p.summary
    tip.style.borderLeftColor=p.fill
    tip.style.left=Math.max(6,Math.min(x+14,w-tip.offsetWidth-6))+'px'
    tip.style.top=Math.max(6,y>tip.offsetHeight+12?y-tip.offsetHeight-10:Math.min(h-tip.offsetHeight-6,y+15))+'px'
  }
  const screen=([x,y])=>[(x-cx)*scale+w/2,(y-cy)*scale+h/2]
  const full=pins.reduce((b,p)=>[Math.min(b[0],p.x0),Math.max(b[1],p.x1),Math.min(b[2],p.y0),Math.max(b[3],p.y1)],[0,0,0,0])
  const base=()=>Math.min((w-22)/(full[1]-full[0]),(h-28)/(full[3]-full[2]))
  function fit(list,limit=15){
    const a=Math.min(...list.map(p=>p.x0)),b=Math.max(...list.map(p=>p.x1))
    const c=Math.min(...list.map(p=>p.y0)),d=Math.max(...list.map(p=>p.y1))
    zoom=Math.max(1,Math.min(limit,Math.min((w-26)/(b-a),(h-28)/(d-c))/base()*(list===outline ? .82 : list.length===1 ? .61 : 1)))
    cx=(a+b)/2;cy=(c+d)/2
    draw()
  }
  function draw(){
    if(!w || !h)return
    hide()
    scale=base()*zoom
    for(const pattern of stripes.children)pattern.setAttribute('patternTransform',`rotate(35) scale(${1/scale})`)
    cx=Math.min(88,Math.max(-223,cx));cy=Math.min(88,Math.max(-84,cy))
    layer.setAttribute('transform',`translate(${w/2-cx*scale} ${h/2-cy*scale}) scale(${scale})`)
    overlay.setAttribute('transform',layer.getAttribute('transform'))
    const shown=[]
    townLabel.style.display=outline?'':'none'
    if(outline){
      const first=outline[0]
      const [tx,ty]=screen([(first.x0+first.x1)/2,(first.y0+first.y1)/2])
      townLabel.setAttribute('x',tx)
      townLabel.setAttribute('y',ty)
      shown.push([tx,ty,52])
    }
    for(const p of [...pins].sort((a,b)=>Number(activePin(b))-Number(activePin(a)))){
      const [x,y]=screen(p.center),active=activePin(p)&&!outline
      let name=p.name.split(' ').at(-1)
      if(zoom<2.4&&name.endsWith('시'))name=name.slice(0,-1)
      const font=active?14:w<460?11:12
      const half=font*name.length*.5+3
      const visible=x>half && x<w-half && y>10 && y<h-10 && (active&&!group ||
        ((p.size*scale*scale>1450 || zoom>3.8) && !shown.some(m=>Math.abs(m[0]-x)<m[2]+half&&Math.abs(m[1]-y)<font+5)))
      p.label.style.display=visible?'':'none'
      if(!visible) continue
      shown.push([x,y,half]);p.label.textContent=name
      p.label.setAttribute('x',x);p.label.setAttribute('y',y)
      p.label.setAttribute('font-size',font)
      p.label.setAttribute('class',active?'active':(group||province && province!==p.sido?'dim':''))
    }
    let km=[50,20,10,5,2,1,.5].find(n=>n*scale<68)||.5
    el('scale').textContent=km<1?'500 m':km+' km';el('scale').style.width=km*scale+'px'
    el('plus').disabled=zoom>=20;el('minus').disabled=zoom<=1
  }
  function update(data,scope,focus,leaders,paint){
    current=data;selected=scope.area;province=scope.province
    group=paint?.areas||scope.areas
    outline=scope.group?.codes?outlines.filter(t=>t.key===scope.key):null
    if(!outline?.length)outline=null
    townLabel.textContent=outline?scope.label:''
    overlay.replaceChildren()
    stripes.replaceChildren()
    svg.classList.toggle('town-view',!!outline)
    const fill=outline?(paint?.zone.fill??districtFill({code:'zone',fill:color(leaders[0]?.name)},leaders)):null
    if(outline)for(const item of outline){
      const shape=make('path',{d:item.path,'fill-rule':'evenodd',fill,'aria-label':scope.label},overlay)
      shape.addEventListener('click',()=>{if(!moved)el('leaders').click()})
      if(paint){
        const zone=paint.zone
        shape.setAttribute('aria-label',scope.label+' '+zone.summary)
        shape.addEventListener('pointerleave',hide)
        shape.addEventListener('pointermove',e=>{
          if(e.pointerType==='touch'||pointers.size)return
          const b=svg.getBoundingClientRect()
          hover({...zone,name:scope.label},e.clientX-b.left,e.clientY-b.top)
        })
      }else shape.addEventListener('pointermove',hide)
    }
    for(const p of pins){
      const stats=current.get(p.code),first=stats.leaders[0],area=p.area
      const themed=paint?.pins.get(p.code)
      p.fill=themed?.fill??color(first?.name)
      p.summary=themed?themed.summary:first?(stats.leaders.length>1?'공동 1위 · ':'')+stats.leaders.map(g=>g.name).join(' · ')+'  '+fmt(first.units)+'가구  '+first.share.toFixed(1)+'%'+(first.estimated?' · 추정 포함':''):'순위 없음'
      if(themed)area.dataset.result=themed.result
      else delete area.dataset.result
      area.setAttribute('fill',themed?p.fill:districtFill(p,stats.leaders))
      area.setAttribute('aria-label',p.sido+' '+p.name+' '+p.summary)
      area.setAttribute('aria-pressed',String(activePin(p)&&!outline))
      area.setAttribute('class',outline?'muted':activePin(p)?'selected':(group||selected||province&&p.sido!==province)?'muted':'')
      if(activePin(p))layer.append(area)
    }
    if(focus) center()
    else draw()
  }
  function center(){fit(outline||(group?pins.filter(activePin):selected?[featuresByCode.get(selected)]:province?pins.filter(p=>p.sido===province):pins),outline?20:15)}
  function resize(){
    if(!host.clientWidth)return
    const before=w;w=host.clientWidth;h=host.clientHeight
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`)
    if(!before||before!==w)center()
    else draw()
  }
  const pointers=new Map()
  let moved=false,start,dist=0
  function pinch(){let [a,b]=pointers.values();return [Math.hypot(a.x-b.x,a.y-b.y),(a.x+b.x)*.5,(a.y+b.y)*.5]}
  function adjust(amount,x=w/2,y=h/2){
    const next=Math.min(20,Math.max(1,zoom*amount))
    cx+=(x-w/2)/scale*(1-zoom/next);cy+=(y-h/2)/scale*(1-zoom/next)
    zoom=next;draw()
  }
  svg.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    hide()
    const p={x:e.clientX,y:e.clientY};pointers.set(e.pointerId,p)
    if(pointers.size===1){moved=false;start=p}
    else if(pointers.size===2){moved=true;dist=pinch()[0]}
    e.target.setPointerCapture(e.pointerId)
  })
  svg.addEventListener('pointermove',e=>{
    const last=pointers.get(e.pointerId);if(!last)return
    const p={x:e.clientX,y:e.clientY}
    if(!moved&&Math.hypot(p.x-start.x,p.y-start.y)<5)return
    moved=true;pointers.set(e.pointerId,p)
    if(pointers.size===2){
      const [d,x,y]=pinch(),b=svg.getBoundingClientRect()
      if(dist)adjust(d/dist,x-b.left,y-b.top)
      dist=d
    }else{cx-=(p.x-last.x)/scale;cy-=(p.y-last.y)/scale;draw()}
  })
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(kind,e=>pointers.delete(e.pointerId))
  svg.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey)return
    e.preventDefault();const b=svg.getBoundingClientRect()
    adjust(e.deltaY>0?.85:1.18,e.clientX-b.left,e.clientY-b.top)
  },{passive:false})
  el('plus').onclick=()=>adjust(1.55);el('minus').onclick=()=>adjust(1/1.55);el('reset').onclick=()=>fit(pins)
  new ResizeObserver(resize).observe(host)
  resize()
  return {update,center}
}
