// Local, disposable guest profiles. These probes report observations even if
// a known issue is present. Do not turn undesired behavior into a passing test.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const base=new URL(process.env.URL||'http://127.0.0.1:5188/')
assert(['localhost','127.0.0.1','[::1]'].includes(base.hostname),'Use a local test server')
const browser=await chromium.launch({channel:'chrome'})
const capture=process.argv.includes('--screens')
if(capture)mkdirSync('reports',{recursive:true})
const emit=(test,fields)=>console.log(JSON.stringify({test,...fields}))
const errors=[]

async function observe(test){
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 p.on('pageerror',e=>errors.push(e.message))
 const now=new Date('2026-12-29T08:30:00Z')
 const shot=name=>capture?p.screenshot({path:'reports/'+name+'.png',animations:'disabled'}):undefined
 const step=ms=>p.clock.runFor(ms)
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 try{
  await p.clock.install({time:now})
  await p.clock.pauseAt(new Date(+now+1000))
  await p.addInitScript(()=>{
   let seed=42
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  })
  await test(p,{step,tap,shot})
 }finally{await p.close()}
}
const guest=reload=>async(p,{step,tap,shot})=>{
 const saved=()=>p.evaluate(()=>{
  const s=JSON.parse(localStorage.ag1||'null')
  return s&&{runs:s.runs,seconds:s.seconds,items:s.bag.length,xp:s.run.xp,record:s.goals.record}
 })
 await p.goto(base.href)
 await p.getByRole('button',{name:'게스트로 시작',exact:true}).waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await step(200)
 await tap('게스트로 시작')
 await p.locator('.launch').waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await step(250)
 if(reload){
  const buttons=await p.evaluate(()=>{
   const controls=document.querySelectorAll('button:not([disabled]),[role=button],select,input,summary')
   const sizes=[]
   for(const e of controls){
    const b=e.getBoundingClientRect()
    if(e.closest('[inert]')||b.top<0||b.bottom>innerHeight||b.width<2||getComputedStyle(e).visibility==='hidden')continue
    if(e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))sizes.push(Math.min(b.width,b.height))
   }
   return {visible:sizes.length,below40:sizes.filter(s=>s<39.95).length,smallest:Math.round(Math.min(...sizes))}
  })
  emit('lobby buttons',buttons)
 }
 await p.locator('.town-dock button[data-menu]').nth(2).tap()
 await step(350)
 for(let i=0;i<37;i++){
  await step(1020)
  const first=p.locator('section.rewards:not([hidden]) button:not([disabled])').first()
  if(await first.count())await first.tap()
 }
 const hud=(await p.locator('#hud').innerText()).replace(/\s+/g,' ').slice(0,145)
 await p.locator('.pauseBtn').tap()
 await step(160)
 if(reload){
  await shot('guestDonePause')
  await p.clock.resume()
  await p.reload()
  await p.locator('.launch,.pauseBtn:visible,[data-resume-game]:visible').first().waitFor({timeout:12000})
  await p.evaluate(()=>document.fonts.ready)
  await shot('guestDoneReload')
 }else{
  await tap('정산 후 종료')
  await step(400)
  await shot('guestNormalEnd')
 }
 emit(reload?'reload':'settle',{hud,saved:await saved(),lobby:await p.locator('.launch').isVisible()})
}

async function rapid(p,{step,shot}){
 await p.goto(new URL('?bench=1',base).href)
 await p.waitForFunction(()=>window.benchmark)
 await p.evaluate(()=>document.fonts.ready)
 await p.evaluate(()=>{
  const g=window.test=window.benchmark(0,true)
  g.auto=false;g.wave=()=>{};g.levels.fill(0);g.levels[0]=1;g.evolutions.clear()
  g.xp=g.need-5
  g.drops.push({x:g.x,y:g.y,value:105,chest:-1})
 })
 await step(320)
 const box=await p.locator('section.rewards:not([hidden]) .pick').first().boundingBox()
 const x=Math.floor(box.x+box.width*.52),y=Math.floor(box.y+box.height*.64)
 const state=()=>p.evaluate(([x,y])=>({
  level:window.test.lv,clock:window.test.t,card:document.elementFromPoint(x,y)?.closest('.pick')?.innerText.slice(0,24)
 }),[x,y])
 const first=await state()
 await shot('tapRaceFirst')
 await p.touchscreen.tap(x,y)
 await step(110)
 const second=await state()
 await p.touchscreen.tap(x,y)
 await step(240)
 emit('two taps, 110ms',{first,second,after:await state()})
 await shot('tapRaceAfter')
}
try{
 await observe(guest(true))
 await observe(guest(false))
 await observe(rapid)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
