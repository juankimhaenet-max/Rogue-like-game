// Real bundled UI, disposable browser contexts, localhost only. No profile import
// or browser storage from a player's Chrome profile. Screens stay outside Git.
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {bundle,engine,baseline} from './engine.mjs'
import assert from 'node:assert/strict'

const out=resolve(process.argv[2]??'../output/NeonRush-Growth/screens')
const study=resolve(process.argv[3]??'../tmp/nr-growth/study')
mkdirSync(out,{recursive:true})
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:0,open:false},logLevel:'error'})
const url='http://127.0.0.1:'+server.httpServer.address().port+'/'
const m=engine(await bundle()),old=engine(await baseline())
const browser=await chromium.launch({channel:'chrome',headless:true})
const screens=[],errors=[],requests=[]
const sizes=[[320,568],[360,720],[390,844],[430,932]]
let page
function first(profile){
 profile.lesson='done';profile.cutGuide=true
 profile.album={...profile.album,seen:Array.from({length:11},(_,i)=>i)}
 profile.run.last=0
 return profile
}
async function boot(raw,[width,height],hosted=false){
 // Exercise the hosted code path without a connection to the public game.
 const entry=hosted?url.replace('127.0.0.1','127.0.0.2'):url
 if(page)await page.context().close()
 const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'ko-KR',timezoneId:'Asia/Seoul',serviceWorkers:'block'})
 await c.route('**/*',async route=>{
  const target=route.request().url()
  if(hosted&&target.startsWith(entry)){
   if(target===entry+'api/time')return route.fulfill({json:{now:Date.now()}})
   return route.fulfill({response:await route.fetch({url:url+target.slice(entry.length)})})
  }
  if(target.startsWith(url)||/^(blob:|data:)/.test(target))return route.continue()
  requests.push(new URL(target).origin)
  return route.abort()
 })
 page=await c.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('dialog',async d=>{errors.push(d.message());await d.accept()})
 page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/api/time'))errors.push(r.status()+' '+r.url())})
 page.setDefaultTimeout(8500)
 await page.addInitScript(s=>{
  if(!sessionStorage.getItem('nr-mobile-seed')){
   localStorage.setItem('ag1',s)
   sessionStorage.setItem('nr-mobile-seed','ok')
  }
 },raw)
 await page.goto(entry,{waitUntil:'domcontentloaded'})
 await page.locator('.launch').waitFor()
 await page.evaluate(()=>document.fonts.ready)
}
const l=sel=>page.locator(sel).first()
const tap=sel=>l(sel).tap()
const wallet=()=>page.evaluate(()=>JSON.parse(localStorage.ag1))
const close=async()=>{await tap('#economy-sheet header button');await page.locator('#economy-sheet').waitFor({state:'detached'})}
async function inspect(name,selector='#economy-sheet'){
 const el=l(selector);await el.waitFor()
 await page.waitForTimeout(280)
 const result=await el.evaluate(node=>{
  const w=innerWidth,h=innerHeight
  const bounds=e=>e.getBoundingClientRect()
  const b=bounds(node)
  const overflow=e=>e.scrollWidth>e.clientWidth+2||bounds(e).x< -2||bounds(e).right>w+2
  const buttons=[...node.querySelectorAll('button')].filter(e=>e.offsetHeight&&e.offsetWidth)
  const outside=buttons.filter(e=>overflow(e)||(e.closest('.eco-actions')&&(bounds(e).bottom>b.bottom-2||bounds(e).top<b.top))).map(e=>e.innerText.trim().slice(0,35))
  const tiny=buttons.filter(e=>Math.min(e.offsetWidth,e.offsetHeight)<30).map(e=>e.className||e.innerText.slice(0,10))
  return {w,h,outside,tiny,bounds:[b.x,b.y,b.right,b.bottom].map(Math.round),bodyWidth:document.documentElement.scrollWidth}
 })
 const id=result.w+'-'+name
 await page.screenshot({path:resolve(out,id+'.png')})
 screens.push({id,...result})
 const [left,top,right,bottom]=result.bounds
 assert(left>=-2&&top>=-2&&right<=result.w+2&&bottom<=result.h+2&&result.bodyWidth<=result.w+2,id+' outside viewport '+JSON.stringify(result))
 assert.deepEqual(result.outside,[],id+' controls clip')
 assert.deepEqual(result.tiny,[],id+' touch target smaller than 30px')
 if(selector==='.home'){
  const [toggle,spend]=await Promise.all([l('.home .tactic-page').boundingBox(),l('.home .train-all').boundingBox()])
  if(toggle&&spend){
   assert(toggle.height>=36&&spend.height>=36,id+' training touch targets')
   assert(spend.y-toggle.y-toggle.height>=3,id+' adjacent training actions')
  }
 }
}
try{
 await boot(m.encode(first(m.initial())),sizes[1],true)
 await tap('.supply-open');await tap('[data-eco="0"]')
 assert.equal(await page.locator('[data-hunt=ad]').count(),0)
 assert(await l('[data-hunt=quick]').isEnabled())
 await tap('[data-hunt=quick]');await tap('[data-take-hunt]')
 assert.equal((await wallet()).growth.today.quick,1)
 await close()
 await tap('.town-dock [aria-label="상점"]')
 await tap('[data-services]');await tap('[data-service=member]')
 assert(await l('[data-order]').isEnabled())
 await inspect('hosted-store')
 await tap('[data-order]')
 assert.equal((await wallet()).growth.subEnd-(await wallet()).growth.subStart,30)
 assert(!(await wallet()).growth.lab)
 if(!process.argv.includes('--hosted-only')){
 for(const size of sizes){
  const s=first(old.initial());s.gold=10000;s.core=650;s.run.best=s.run.cleared=60
  const raw=old.encode(s)
  await boot(raw,size)
  const backup=()=>page.evaluate(()=>localStorage.getItem('ag1.pre-economy-1'))
  assert.equal(await backup(),raw)
  await inspect('lobby','.home')
  await tap('.supply-open')
  await inspect('calendar')
  await tap('[data-check]')
  assert.equal((await wallet()).growth.today.check,true)
  await tap('[data-eco="0"]')
  await inspect('income')
  await tap('[data-hunt=quick]')
  await inspect('quick')
  await tap('[data-take-hunt]')
  assert.equal((await wallet()).growth.today.quick,1)
  assert(await l('[data-hunt=quick]').isDisabled())
  const balance=(await wallet()).core
  await tap('[data-hunt=red]')
  await tap('[data-eco="0"]')
  assert.equal((await wallet()).core,balance)
  await tap('[data-hunt=red]');await tap('[data-take-hunt]')
  assert.equal((await wallet()).growth.today.paid,1)
  assert.equal((await wallet()).growth.lab,false)
  await close()
  await tap('[data-stat="0"] .train-info')
  for(const key of ['10','100','max','next'])await tap('[data-levels="'+key+'"]')
  await inspect('training')
  await tap('[data-pay-stat]')
  const after=(await wallet()).up[0]
  assert.equal(after,10)
  await tap('[data-close]');await tap('.tactic-page')
  await inspect('tactics','.home')
  await tap('.map-open')
  await tap('.map-key[data-scout]')
  await inspect('scout')
  await close()
  await page.reload({waitUntil:'domcontentloaded'})
  await l('.launch').waitFor()
  assert.equal(await backup(),raw)
  assert.equal((await wallet()).up[0],after)
  assert.equal((await wallet()).growth.today.quick,1)
  await tap('.town-dock [aria-label="상점"]')
  await tap('[data-services]')
  await inspect('services')
  await tap('[data-service=hour4]');await inspect('pack')
  await tap('[data-prev]')
  assert.equal((await wallet()).growth.lab,false)
  await tap('[data-service=member]');await tap('[data-order]')
  await l('#economy-sheet [role=status]').waitFor()
  const member=await wallet()
  assert.equal(member.growth.lab,false)
  assert.equal(member.growth.subEnd-member.growth.subStart,30)
  assert.equal((await wallet()).growth.today.member,true)
  await close()
  await page.reload({waitUntil:'domcontentloaded'});await l('.launch').waitFor()
  assert.equal((await wallet()).growth.subEnd,member.growth.subEnd)
  await tap('.supply-open');await tap('[data-eco="0"]')
  assert(await l('[data-hunt=quick]').isEnabled())
  await tap('[data-hunt=ad]');await tap('[data-take-hunt]')
  assert.equal((await wallet()).growth.today.ad,1)
  assert(await l('[data-hunt=ad]').isDisabled())
  await tap('[data-eco="2"]')
  await inspect('receipts')
  await close()
  assert.equal(await backup(),raw)
  console.log(size.join('×'),'local transaction, modal flows and retry OK')
 }
 // Gacha before the chapter unlock must preview a duplicate, not a first recruit.
 const early=first(m.initial())
 early.characters.push('틴트')
 early.run.best=early.run.cleared=60
 m.unlockTraining(early.up,early.run.best)
 await boot(m.encode(early),sizes[0])
 assert.match(await l('.supply-open').innerText(),/틴트 ★2 승성/)
 await inspect('recruit-gift','.home')
 const tier=first(m.initial())
 tier.run.best=tier.run.cleared=m.endStage;tier.run.rush=120
 m.unlockTraining(tier.up,tier.run.best)
 await boot(m.encode(tier),sizes[0])
 assert.match(await l('.supply-open').innerText(),/지도에서 다음 난이도 도전/)
 await inspect('tier-goal','.home')
 const weak=first(m.initial())
 weak.run.cleared=weak.run.best=299
 weak.run.last=Date.now()-5*3600000
 weak.growth.failures=10
 m.unlockTraining(weak.up,weak.run.best)
 await boot(m.encode(weak),sizes[1])
 assert.match(await l('#cache-receipt').innerText(),/보스 분석/)
 await tap('#cache-receipt .cache-primary')
 await l('.coach-open').waitFor({timeout:75000})
 assert.equal((await wallet()).run.best,299)
 assert((await wallet()).growth.failures>10)
 assert.equal(m.idleIntel(await wallet()),2)
 await tap('.coach-open');await inspect('retry')
 assert.match(await l('#economy-sheet').innerText(),/방치|자리 비운/)
 await tap('#economy-sheet [data-link="0"]')
 await l('[data-hunt=quick]').waitFor()
 await close()
 const file=resolve(study,'main/mixed-1.json')
 if(existsSync(file)){
  const data=JSON.parse(readFileSync(file))
  const s=first(m.migrate(data.profiles.at(-1)));s.growth=m.newGrowth()
  for(const size of [sizes[0],sizes[2]]){
   await boot(m.encode(s),size)
   await inspect('final','.home')
   assert.match(await l('.supply-open').innerText(),/도시 복구 · 최대 강화/)
   await tap('.supply-open');await tap('[data-eco="0"]')
   await inspect('final-income')
   if(await l('[data-recycle]').isVisible()){
    await tap('[data-recycle]');await inspect('recycle')
    const before=await wallet()
    await tap('[data-take-hunt]')
    assert((await wallet()).gold>before.gold)
   }
   await close()
  }
 }
 const end=first(m.initial())
 end.run.best=m.allStages;end.run.cleared=m.endStage;end.run.difficulty=m.difficulties.length-1
 end.up=m.training.map((_,k)=>m.statCap(k));end.gold=12*m.restorationPrice
 await boot(m.encode(end),sizes[0])
 assert.match(await l('.supply-open').innerText(),/도시 복구 해금/)
 await tap('[aria-label="도시 복구"]');await inspect('city')
 await tap('[data-city="10"]');await inspect('city-confirm')
 await tap('[data-city-back]')
 assert.equal((await wallet()).growth.restored,0)
 await tap('[data-city="10"]');await tap('[data-city-confirm]')
 await inspect('city-lit')
 assert.equal((await wallet()).growth.restored,10)
 await close()
 await page.reload({waitUntil:'domcontentloaded'});await l('.launch').waitFor()
 assert.equal((await wallet()).beta.claims.length,3)
 assert(!(await wallet()).growth.lab)
 await tap('.town-dock [aria-label="상점"]');await tap('[data-tab=looks]')
 await tap('[data-style="0"]')
 assert.equal((await wallet()).identity.frame,1)
 }
 assert.deepEqual(errors,[])
 console.log(screens.length,'artifacts, no uncaught errors or offscreen controls')
}catch(e){
 if(page&&!page.isClosed()){
  await page.screenshot({path:resolve(out,'failure.png')})
  console.error('Last successful screen',screens.at(-1)?.id)
 }
 throw e
}finally{
 writeFileSync(resolve(out,'checks.json'),JSON.stringify({screens,errors,blockedOrigins:[...new Set(requests)]},null,2))
 await browser.close();await server.close()
}
