// Disposable guest profiles and an isolated, deterministic input stream.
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
  assert(buttons.visible>0);assert.equal(buttons.below40,0)
 }
 await p.locator('.town-dock').getByRole('button',{name:'전투',exact:true}).tap()
 await step(350)
 for(let i=0;i<37;i++){
  await step(1020)
  const first=p.locator('section.rewards:not([hidden]) button:not([disabled])').first()
  if(await first.count())await first.tap()
 }
 const hud=(await p.locator('#hud').innerText()).replace(/\s+/g,' ').slice(0,145)
 await p.locator('.pauseBtn').tap()
 await step(160)
 const paused=await p.evaluate(()=>({raw:localStorage.ag1,now:Date.now()}))
 const receipt=JSON.parse(paused.raw).interrupted
 assert(receipt?.t>30)
 if(reload){
  await shot('guestDonePause')
  await p.clock.resume()
  await p.reload()
  await p.locator('.launch,.pauseBtn:visible,[data-resume-game]:visible').first().waitFor({timeout:12000})
  await p.evaluate(()=>document.fonts.ready)
  await shot('guestDoneReload')
  for(const [width,height] of [[320,568],[360,600],[360,640],[375,667],[390,760],[390,844],[412,915],[430,932],[1366,768]]){
   await p.setViewportSize({width,height})
   const rows=p.locator('.run-receipt:is([open]) :is(dt,dd)')
   assert.equal(await rows.count(),10)
   assert(await rows.evaluateAll(list=>list.every(x=>{
    const {top,bottom}=x.getBoundingClientRect()
    return top>=0&&bottom<=innerHeight&&parseFloat(getComputedStyle(x).fontSize)>=13&&x.scrollWidth<=x.clientWidth+1
   })))
  }
 }else{
  await tap('정산 후 종료')
  await step(400)
  await shot('guestNormalEnd')
 }
 const data=await saved()
 emit(reload?'reload':'settle',{hud,saved:data,lobby:await p.locator('.launch').isVisible()})
 assert.equal(data.runs,1)
 assert(data.record>0&&data.items>0&&data.xp>=300)
 const loot=await p.evaluate(()=>JSON.parse(localStorage.ag1).bag)
 if(reload){
  assert(await p.locator('.run-receipt[open]').isVisible())
  assert.equal(data.seconds,receipt.t)
  await p.reload()
  await p.locator('.launch').waitFor()
  assert.equal(await p.locator('.run-receipt').count(),0)
  assert.deepEqual(await saved(),data)
 }else{
  // Reuse this very pause. Two independent browser runs may differ by a frame.
  assert.equal(data.seconds,receipt.t)
  const shadow=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
   storageState:{cookies:[],origins:[{origin:base.origin,localStorage:[{name:'ag1',value:paused.raw}]}]}})
  try{
   shadow.on('pageerror',e=>errors.push(e.message))
   await shadow.clock.setFixedTime(new Date(paused.now))
   await shadow.goto(base.href)
   await shadow.locator('.run-receipt[open]').waitFor({timeout:10000})
   const recovered=await shadow.evaluate(()=>JSON.parse(localStorage.ag1))
   const settled=await p.evaluate(()=>JSON.parse(localStorage.ag1))
   for(const key of ['runs','seconds','boxSeconds','gold','alloy','core','best','wins','bag','seen','known','unseen'])
    assert.deepEqual(recovered[key],settled[key],key)
   assert.deepEqual(recovered.bag,loot)
   assert.equal(recovered.goals.record,data.record)
   assert.equal(recovered.run.xp,data.xp)
   assert.equal(recovered.run.lastSortie,receipt.id)
   assert(!recovered.interrupted)
  }finally{await shadow.close()}
 }
}

async function rapid(p,{step,shot}){
 await p.goto(new URL('?bench=1',base).href)
 await p.waitForFunction(()=>window.benchmark)
 await p.evaluate(()=>document.fonts.ready)
 await p.evaluate(()=>{
  const g=window.test=window.benchmark(0,true)
  g.auto=false;g.wave=()=>{};g.levels.fill(0);g.levels[0]=1;g.evolutions.clear()
  g.xp=g.need-5
  // Stack enough XP for the next three levels with the current gem curve.
  g.drops.push({x:g.x,y:g.y,value:355,chest:-1})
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
 const after=await state()
 emit('two taps, 110ms',{first,second,after})
 assert.equal(second.level,first.level+1)
 assert.deepEqual(after,second)
 await p.touchscreen.tap(x,y)
 await step(80)
 assert.equal((await state()).level,second.level+1)
 await p.keyboard.press('1')
 await step(60)
 assert.equal(await p.locator('section.rewards:visible .pick').count(),0)
 await shot('tapRaceAfter')
}
async function additions(p,{step,tap,shot}){
 p.setDefaultTimeout(7000)
 await p.goto(base.href);await tap('게스트로 시작')
 await p.locator('.launch').waitFor()
 for(const [width,height] of [[320,568],[360,600],[360,640],[375,667],[390,760],[390,844],[412,915],[430,932],[1366,768]]){
  await p.setViewportSize({width,height});await step(300)
  const issues=await p.evaluate(()=>{
   const buttons=Array.from(document.querySelectorAll('button:not([disabled]),[role=button]')).filter(el=>!el.closest('[inert]')).map(el=>({el,b:el.getBoundingClientRect()})).filter(({el,b})=>b.width>0&&b.height>0&&b.top>=0&&b.bottom<=innerHeight&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
   const errors=[]
   for(const [i,{el,b}] of buttons.entries()){
    const name=el.getAttribute('aria-label')||el.className
    if(Math.min(b.width,b.height)<39.95)errors.push([name,b.width,b.height])
    for(const {el:other,b:n} of buttons.slice(i+1))if(Math.min(b.right,n.right)-Math.max(b.left,n.left)>1&&Math.min(b.bottom,n.bottom)-Math.max(b.top,n.top)>1)
     errors.push([name,other.getAttribute('aria-label')||other.className,b.x,n.right,b.width,getComputedStyle(el).left,getComputedStyle(el).getPropertyValue('--speaker-x')])
   }
   return errors
  })
  assert.deepEqual(issues,[],'Tap regions '+width+' '+JSON.stringify(issues))
 }
 const fixture=async data=>{
  await p.evaluate(d=>localStorage.ag1=JSON.stringify(d),data)
  await p.reload();await p.locator('.launch').waitFor();await step(250)
 }
 await fixture({run:{last:await p.evaluate(()=>Date.now()-3600000)},times:{0:{ms:65300,average:2.5,hero:0}}})
 const receipt=p.locator('#cache-receipt[open]')
 const msg=(await receipt.innerText()).replace(/\s+/g,' ')
 assert.match(msg,/보상 시간 42분.*구역 유지/);assert.match(msg,/골드 \+504.*다이아 \+42.*레드다이아 \+2/)
 assert(await receipt.evaluate(e=>e.clientHeight<innerHeight&&e.scrollWidth<=e.clientWidth+1&&
  e.querySelector('.cache-actions').getBoundingClientRect().bottom<=innerHeight))
 await shot('retested-away')
 await tap('방치 보상 닫기');await tap('내 프로필')
 await p.locator('.clear-times summary').tap();await step(240)
 assert.match(await p.locator('.clear-times li').innerText(),/이지 1장[\s\S]*키온[\s\S]*2.5[\s\S]*65.30초/)
 assert(await p.locator('.clear-times li').evaluate(e=>[...e.children].every(n=>parseFloat(getComputedStyle(n).fontSize)>=12)))
 await shot('retested-time')
 for(const [lv,best,match] of [[1,0,/Lv.3 · 1-5 돌파/],[3,0,/^1-5 돌파$/],[1,5,/^Lv.3$/],[3,5,/초|준비/]]){
  await fixture({run:{best,cleared:best},crew:[{lv,star:1,awake:0}]});await tap('스킬');await step(220)
  assert.match(await p.locator('.move-cell[data-slot="1"] small').innerText(),match)
 }
 await p.goto(new URL('?bench',base).href);await p.waitForFunction(()=>window.benchmark)
 await p.evaluate(()=>{
  const g=window.probe=window.benchmark(0,true)
  g.sortieId='1-a9tx'
  const goal=3000
  Object.assign(g,{t:300,kills:goal,elite:6,bossKills:5})
  g.enterFinal()
  g.t+=65;g.boss.hp=0;g.tick(1/60,0,0)
 })
 await step(290)
 const link=k=>p.locator('.loot-links [data-loot="'+k+'"]')
 const runs=()=>p.evaluate(()=>window.probe.circuit.profile.runs)
 assert.equal(await runs(),1)
 await link('better').scrollIntoViewIfNeeded();await shot('retested-outcome')
 for(const kind of ['discovered','outfits','better']){
  await link(kind).tap();await step(210)
  const sheet=p.locator('.loot-review[open]')
  await sheet.waitFor()
  assert(await sheet.locator('.loot-list button').count()>=1)
  assert(await sheet.evaluate(d=>[d,...d.querySelectorAll('button')].every(e=>e.scrollWidth<=e.clientWidth+1)))
  assert(await sheet.locator('.loot-list strong').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=12))
  await shot('retested-'+kind)
  await sheet.locator('button:enabled:not([data-close])').first().tap();await step(180)
  assert(await p.locator('.piece-sheet[open]').isVisible())
  await tap('닫기');await step(130)
  await p.locator('.back-report').tap();await step(210)
  assert.equal(await runs(),1)
 }
 console.log('Mobile regions, away rewards, four skill states, record, all three loot filters and receipt return passed')
}
try{
 await observe(additions)
 if(!process.argv.includes('--extra')){
 await observe(guest(true))
 await observe(guest(false))
 await observe(rapid)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
