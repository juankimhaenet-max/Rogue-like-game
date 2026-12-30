import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
 p.setDefaultTimeout(10000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))errors.push(r.url())})
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await p.getByRole('button',{name:'게스트로 시작',exact:true}).tap()
 await p.locator('.launch').waitFor()
 await p.evaluate(()=>document.fonts.ready)
 assert.equal(await p.locator('.training-row').count(),6)
 assert.equal(await p.locator('.training').evaluate(e=>e.scrollHeight-e.clientHeight),0)
 await p.locator('.face').tap()
 await p.locator('.player-card[open]').waitFor()
 await p.locator('.player-card [data-close]').tap()
 await p.locator('.launch').waitFor()
 await p.evaluate(()=>{
  localStorage.ag1=JSON.stringify({gold:972199999,core:1251604,alloy:99999370,up:[9997,2488,301,9800,398,9996],
   run:{cleared:299,best:299,skills:[12,15,21],research:Array(40).fill(450)}})
 })
 await p.reload()
 await p.locator('.city-run[data-area="9"] .foe').first().waitFor()
 await p.evaluate(()=>document.fonts.ready)
 const frames=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 const sizes=[[320,568],[360,640],[375,667],[390,844],[412,915],[430,932],[768,1024],[1366,768],[1920,1080],
  [375,812,44,34],[390,844,47,34],[393,852,59,34],[430,932,59,34]]
 for(const [width,height,top,bottom] of sizes){
  await p.setViewportSize({width,height})
  if(top)await p.addStyleTag({content:'main{--top:'+top+'px!important;--bottom:'+bottom+'px!important}'})
  await frames()
  const problems=await p.evaluate(()=>{
   const bad=[]
   const box=s=>document.querySelector(s).getBoundingClientRect()
   if(box('.pilot-life').bottom>box('.route').top)bad.push('covered HP')
   if(box('.training').bottom>box('.town-dock').top+1)bad.push('covered upgrades')
   for(const el of document.querySelectorAll('.train-info,.training-row,.bonus,button,.identity,.lobby-top b,.route,.route span')){
    if(el.clientWidth&&el.scrollWidth>el.clientWidth+1)bad.push('overflow '+el.className)
   }
   for(const el of document.querySelectorAll('.lobby-top button,.lobby-top [role=button],.map-open,.history-key,.power-key,.battle-strip,.town-dock button')){
    const r=el.getBoundingClientRect()
    if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push('blocked '+el.className)
   }
   const list=document.querySelector('.training')
   const more=list.scrollHeight-list.scrollTop>list.clientHeight+2
   if(more!==(getComputedStyle(list.querySelector('.scroll-cue')).visibility==='visible'))bad.push('scroll cue')
   return bad
  })
  assert.deepEqual(problems,[],width+'×'+height+' '+problems)
  if(top)assert.equal(await p.locator('.training').evaluate(e=>e.scrollHeight-e.clientHeight),0,'safe area '+width)
  if(width===320){
   const list=p.locator('.training')
   await list.evaluate(e=>e.scrollTop=e.scrollHeight)
   await frames()
   assert.equal(await p.locator('.scroll-cue').isVisible(),false)
   assert(await list.locator('button').last().evaluate(e=>e.getBoundingClientRect().bottom<=e.closest('.training').getBoundingClientRect().bottom))
   await list.evaluate(e=>e.scrollTop=0)
  }
 }
 assert.deepEqual(errors,[])
 console.log('Guest, portrait shortcut, six upgrades, scrolling and touch targets in '+sizes.length+' layouts passed')
}finally{await browser.close()}
