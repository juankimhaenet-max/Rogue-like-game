import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
const shots=process.env.SURGE_SHOTS
if(shots)mkdirSync(shots,{recursive:true})
const url=new URL(process.env.URL||pathToFileURL('Afterglow.html'))
url.searchParams.set('bench','1')
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const now=new Date('2026-12-28T04:00:00Z')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
 const step=n=>p.clock.runFor(n)
 const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'.png'})}
 const tap=async selector=>{
  const el=p.locator(selector).first()
  const point=await el.boundingBox()
  assert(point,selector)
  await p.touchscreen.tap(point.x+point.width/2,point.y+point.height/2)
  await step(34)
 }
 p.setDefaultTimeout(6500)
 await p.goto(url.href);await p.waitForFunction(()=>window.benchmark)
 await p.evaluate(()=>document.fonts.ready)
 await p.evaluate(()=>{
  const g=window.sample=window.benchmark(0,false)
  g.auto=false;g.evolutions.clear();g.levels.fill(0)
  g.levels[0]=1
 })
 await step(430)
 await shot('01-scout')
 assert.equal(await p.locator('.hud-clock small').textContent(),'중간 보스까지')
 await p.evaluate(()=>{
  const g=window.sample
  g.levels.fill(3,6,12)
  g.levels[0]=g.levels[3]=g.levels[5]=3
  g.levels[10]=0
  g.kills=738;g.event=5;g.lv=11
  g.reward(10)
 })
 await step(344)
 await shot('02-evolution')
 await step(350)
 await tap('[data-route-open]')
 assert.equal(await p.locator('.route-modal').count(),1)
 const before=await p.evaluate(()=>window.sample.t)
 await tap('[data-route-passive="4"]')
 assert(await p.locator('[data-route-link]').isDisabled())
 await tap('[data-route-passive="1"]')
 await step(420)
 for(const [width,height] of [[390,844],[320,568],[360,640],[430,932]]){
  await p.setViewportSize({width,height})
  await step(120)
  await shot('03-links-'+width)
  const failures=await p.evaluate(()=>{
   const els=document.querySelectorAll('.route-modal,.route-paths button,.route-modal strong,.route-actions button,.route-tabs button')
   const bad=[]
   for(const e of els){
    const r=e.getBoundingClientRect()
    if(r.x<0||r.right>innerWidth+1||r.y<0||r.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+1)bad.push([e.className,e.textContent.slice(0,20),r.toJSON()])
   }
   return bad
  })
  assert.deepEqual(failures,[])
  await tap('[data-route-mode="active"]')
  await tap('[data-route-partner="5"]')
  await tap('[data-route-lens="1"]')
  assert.equal(await p.locator('.route-preview strong').textContent(),'로켓 타건')
  assert(await p.locator('[data-route-lens="4"]').isDisabled())
  assert(await p.locator('.route-modal').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1&&
   [...e.querySelectorAll('button,strong,span')].every(b=>b.scrollWidth<=b.clientWidth+1)))
  await tap('[data-route-lens="1"]')
  assert.equal(await p.locator('[data-route-lens="1"]').getAttribute('aria-pressed'),'false')
  await tap('[data-route-mode="passive"]')
  await tap('[data-route-passive="1"]')
 }
 assert.equal(await p.evaluate(()=>window.sample.t),before)
 await tap('[data-route-mode="active"]')
 await tap('[data-route-partner="5"]')
 await tap('[data-route-lens="1"]')
 const cooldown=await p.evaluate(()=>window.sample.cd[0])
 await tap('[data-route-link]')
 assert.deepEqual(await p.evaluate(()=>{
  const g=window.sample
  return [g.recipe(0).partner,g.links.lenses.get(0),g.cd[0],g.links.cores,g.levels[5],g.t]
 }),[5,1,cooldown,0,3,before])
 await tap('[data-route-weapon="5"]')
 await tap('[data-route-mode="active"]')
 await tap('[data-route-partner="0"]')
 assert.equal(await p.locator('.route-preview strong').textContent(),'키캡 폭격')
 await tap('[data-route-weapon="0"]')
 assert.equal(await p.locator('[data-route-lens="1"]').getAttribute('aria-pressed'),'true')
 await tap('[data-route-mode="passive"]')
 await tap('[data-route-passive="1"]')
 await tap('[data-route-link]')
 assert.equal(await p.evaluate(()=>window.sample.recipe(0).passive),1)
 assert.equal(await p.evaluate(()=>window.sample.links.lenses.has(0)),false)
 await tap('[data-route-weapon="3"]')
 await tap('[data-route-passive="2"]')
 await tap('[data-route-link]')
 await tap('.route-actions [data-route-close]')
 await step(200)
 assert((await p.evaluate(()=>window.sample.t))>before)
 await p.evaluate(()=>window.sample.reward(15))
 await step(305)
 await shot('04-cross')
 assert.equal(await p.evaluate(()=>window.sample.recipe(3).passive),2)
 assert.equal(await p.locator('[data-evolved]').count(),2)
 await p.evaluate(()=>{const g=window.sample;g.reward(20);g.kills=3000;g.event=11})
 await step(370)
 assert.equal(await p.locator('.hud-clock b').textContent(),'03:00')
 await step(1050)
 await shot('05-duel')
 await tap('[data-route-open]')
 const stop=await p.evaluate(()=>window.sample.t)
 await step(290)
 assert.equal(await p.evaluate(()=>window.sample.t),stop)
 await p.keyboard.press('Escape')
 await step(200)
 assert((await p.evaluate(()=>window.sample.t))>stop)
 // The longest branch names and tooltips still have to fit on a small phone.
 await p.setViewportSize({width:320,height:568})
 await step(200)
 await p.evaluate(()=>{
  const g=window.sample
  g.circuit.v.pet=2;g.circuit.v.orbit=3
  g.circuit.evo.add(5);g.circuit.evo.add(11)
  g.circuit.fog.push({x:g.x-100,y:g.y-180,end:g.t+3})
 })
 await step(245)
 await tap('[data-route-open]')
 const all=await p.evaluate(()=>{
  const g=window.sample
  const failures=[]
  for(const w of [0,1,2,3,4,5,12,13]){
   g.levels.fill(0);g.levels.fill(3,6,12);g.levels[w]=3
   g.hero=w<3?w:0;g.levels[g.hero]=3
   document.querySelector('[data-route-weapon]').click()
   const tab=document.querySelector('[data-route-weapon="'+w+'"]')
   if(!tab){failures.push('missing weapon '+w);continue}
   tab.click()
   for(let p=0;p<6;p++){
    document.querySelector('[data-route-passive="'+p+'"]').click()
    const host=document.querySelector('.route-modal')
    const r=host.getBoundingClientRect()
    const bad=Array.from(host.querySelectorAll('strong,button,.route-preview')).find(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1)
    if(bad||r.bottom>innerHeight+1||r.top<0||host.scrollHeight>host.clientHeight+1)failures.push([w,p,bad?.textContent,r.height])
   }
  }
  return failures
 })
 assert.deepEqual(all,[])
 assert.deepEqual(errors,[])
 console.log('Passed touch, real HUD, locked preview, branch changes, 4 portrait sizes and duel pause')
}finally{await browser.close()}
