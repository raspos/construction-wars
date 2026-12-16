// Run with Playwright. By default only repository files are served via route.fulfill.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:8940/'
const output=process.argv[3]||'test-results'
require('node:fs').mkdirSync(output,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}})
  if(!process.argv[2]) {
    const root=require('node:path').resolve(__dirname,'..')
    await page.route('**/*',route=>{
      const u=new URL(route.request().url())
      if(u.origin!==new URL(url).origin)return route.abort()
      const file=u.pathname==='/'?'index.html':u.pathname.slice(1)
      if(!/^(data\/)?[A-Za-z.]+$/.test(file))return route.abort()
      return route.fulfill({path:root+'/'+file,contentType:file.endsWith('.mjs')?'application/javascript':undefined})
    })
  }
  page.setDefaultTimeout(8000)
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(String(e))})
  const text=selector=>page.locator(selector).first().innerText()
  const shot=async name=>page.screenshot({path:output+'/'+name+'.png',fullPage:true,timeout:12000})
  const click=selector=>page.locator(selector).first().click()
  async function find(query){
   await page.fill('#query',query)
   await page.press('#query','ArrowDown')
   await page.press('#query','Enter')
  }
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000})
  await page.waitForSelector('.line',{timeout:20000})
  assert.equal(await page.locator('#map path').count(),83)
  assert.match(await text('.line'),/220,008/)
  await shot('desktop')
  async function mapClick(code) {
    const p=page.locator('#map path[data-area="'+code+'"]')
    const point=await p.evaluate(area=>{
      const box=area.getBoundingClientRect()
      for(let i=2;i<9;i++)for(let j=2;j<9;j++){
        const x=box.left+box.width*i/10,y=box.top+box.height*j/10
        if(document.elementFromPoint(x,y)===area)return {x,y}
      }
    })
    assert.ok(point)
    await page.mouse.click(point.x,point.y)
  }
  await mapClick('41820')
  assert.match(await text('#rankHead'),/가평군/)
  await click('#regions button')
  await click('#period button:last-child')
  assert.match(await text('.line'),/126,131/)
  await page.selectOption('#district','11710')
  assert.match(await text('.line'),/롯데건설/)
  await click('#period button:first-child')
  assert.match(await text('.line'),/삼성물산/)
  assert.match(await text('.line'),/대표 단지/)
  await shot('songpa')
  await click('.line');await click('.entry')
  assert.match(await text('#modalBody'),/시공사 원문/)
  await click('#close')
  await find('헬리오시티')
  assert.match(await text('#modalBody'),/9,510가구/)
  assert.match(await text('#modalBody'),/현대건설,삼성물산,현대산업개발/)
  assert.match(await text('#modalBody'),/공동시공/)
  await shot('complex')
  const saved=page.url()
  await page.reload({waitUntil:'domcontentloaded'})
  await page.waitForSelector('dialog[open]')
  assert.equal(page.url(),saved)
  await click('#close')
  await find('수서가람')
  assert.match(await text('#modalBody'),/동원건설 248가구 · 두산건설 248가구/)
  await click('#close')
  await find('대치동')
  assert.match(await text('#rankHead'),/대치동/)
  await page.selectOption('#district','28720')
  await click('#period button:last-child')
  assert.match(await text('#board'),/해당 기간/)
  await click('#showAll')
  await click('#regions button')
  await click('#about')
  assert.match(await text('#modalBody'),/5,815,600/)
  await click('#close');await click('#legend');await click('#close')
  await click('#theme')
  await shot('dark')
  await click('#theme')
  for(const width of [1024,801,768,390,375,360]){
    await page.setViewportSize({width,height:844})
    await page.waitForTimeout(150)
    const size=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth])
    console.log(width,size)
    assert.equal(...size)
    if(width===390||width===768)await shot('map'+width)
    if(width===390){
      await mapClick('41820')
      assert.match(await text('#rankHead'),/가평군/)
      assert.equal(await page.isVisible('#ranking'),true)
      await click('#regions button')
      await click('.mobile-tabs button:first-child')
    }
    if(width<=800){
      await click('.mobile-tabs button:last-child')
      if(width===390)await shot('rank390')
      await find('은마아파트')
      assert.match(await text('#modalBody'),/한보/)
      await click('#close')
      await click('#regions button')
      await click('.mobile-tabs button:first-child')
    }
  }
  assert.deepEqual(errors,[])
  console.log('Browser smoke tests passed',url)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
