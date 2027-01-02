import {navigate} from './test-nav.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:640}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))errors.push(r.url())})
 p.setDefaultTimeout(9000)
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 const positions=new Set()
 const scene=e=>{const css=getComputedStyle(e,e.matches('.place-0')?null:'::before');return [css.backgroundPosition,css.backgroundImage.slice(-64)]}
 await p.setViewportSize({width:320,height:568})
 for(let i=0;i<10;i++){
  await p.evaluate(i=>localStorage.ag1=JSON.stringify({lesson:"done",cutGuide:true,run:{cleared:30*i+29,best:30*i+29}}),i)
  await p.reload()
  await p.locator('.city-run[data-area="'+i+'"] .foe[data-size=boss]').waitFor()
  const data=await p.locator('.street-set .concert-place').evaluate(scene)
  positions.add(data.join())
  await p.evaluate(()=>document.fonts.ready)
  const fits=await p.evaluate(()=>{
   const rect=q=>document.querySelector(q).getBoundingClientRect()
   const guide=rect('.field-guide'),map=rect('.map-open'),route=document.querySelector('.home .route')
   return guide.right<=map.left+.5&&map.right<=rect('.ticket-tab').left+.5&&
    route.scrollHeight<=route.clientHeight+1&&route.scrollWidth<=route.clientWidth+1
  })
  assert(fits,'chapter '+(i+1)+' overlaps guide or progress')
  await p.locator('.map-open').tap()
  assert.deepEqual(await p.locator('.map-summary .concert-place').evaluate(scene),data)
  assert.equal(await p.locator('.map-boss svg').count(),2)
  assert.equal(await p.locator('.trail [data-state=현재]').count(),1)
  await p.locator('.stage-map>button').tap()
  if(i===9)await p.locator('.city-run').screenshot({path:'reports/final-district.png'})
 }
 assert.equal(positions.size,10)
 for(const [width,height] of [[320,568],[390,844],[430,932]]){
  await p.setViewportSize({width,height})
  for(const i of [6,0,1,3,4,2]){
   if(i===6){
    await p.locator('.field-guide').tap()
    assert.equal(await p.locator('.story-shelf').count(),1)
    await p.getByRole('button',{name:'무기',exact:true}).tap()
   }
   else await navigate(p,i)
   const bad=await p.locator('section article,.showcase,.move-book,.entries,.catalog,.detail,.town-dock').evaluateAll(a=>a.filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.className))
   assert.deepEqual(bad,[],width+' tab '+i+' '+bad)
   if(i===6){
    assert.equal(await p.locator('.route-book').count(),8)
    assert.equal(await p.locator('.route-notes>div').count(),98)
    await p.locator('.route-book summary').first().tap()
    assert.equal(await p.locator('details[open] .route-notes>div').count(),11)
    if(width===390)await p.screenshot({path:'reports/town-guide.png'})
   }
  }
 }
 assert.deepEqual(errors,[])
 console.log('10 districts, map alignment, 3 portrait widths passed')
}finally{await browser.close()}
