import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome'})
const url=new URL(process.env.URL||pathToFileURL('Afterglow.html'))
url.searchParams.set('bench','1')
try{
 for(const [width,height] of [[320,568],[390,844],[360,740]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(8000)
  const now=new Date('2026-12-29T08:30:00Z')
  const tap=name=>p.getByRole('button',{name,exact:true}).tap()
  const step=ms=>p.clock.runFor(ms)
  const shot=async label=>{
   if(process.env.SHOTS)await p.screenshot({path:'reports/rematch-'+width+'-'+label+'.png',animations:'disabled'})
  }
  await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
  await p.goto(url.href)
  await p.waitForFunction(()=>window.benchmark)
  await p.evaluate(()=>document.fonts.ready)
  // Arrange only the stage, worn pieces, warning index and end condition in
  // the isolated bench. The HUD, receipt, bag and purchase use real handlers.
  await p.evaluate(ready=>{
   const g=window.probe=window.benchmark(0,true),s=g.circuit.profile
   for(let slot=0;slot<8;slot++){
    const uid=s.next++
    s.bag.push({id:slot*6,rank:2,lv:ready?9:slot?2:0,lock:false,fresh:false,uid})
    s.load[slot]=uid;s.smith.levels[slot]=s.bag.at(-1).lv;s.smith.scrolls[slot]=4
   }
   Object.assign(s.run,{cleared:269,best:269})
   Object.assign(s,{gold:1200,alloy:100})
   const match=new g.constructor(s.up,()=>{},0,0,s)
   g.finalRules=match.finalRules;g.mission=match.mission;g.arena=match.arena
   g.seek(30);g.wave();g.boss.guardian.index=g.finalRules.leadEvery-1
   g.auto=false;g.god=false
  },width===360)
  await p.keyboard.down('d');await step(250);await p.keyboard.up('d')
  assert.match(await p.locator('.hud-boss').innerText(),/100%/)
  assert.match(await p.locator('.cast-label').innerText(),/예측/)
  await shot('warning')
  await tap('일시 정지');await step(160)
  assert.match(await p.locator('.boss-readiness').innerText(),width===360?/\+48%/:/\+14%/)
  await shot('pause')
  await tap('계속하기');await step(110)
  await p.evaluate(isTimeout=>{
   const g=window.probe
   g.boss.hp=.211*g.boss.max
   if(isTimeout)g.t=g.timeLimit-.01
   else{g.lastImpact='boss';g.hp=0}
  },width===320)
  await step(310)
  const card=p.locator('.boss-rematch')
  await card.waitFor()
  assert.match(await card.innerText(),/22% 남음/)
  assert.match(await card.innerText(),/권장 \+9/)
  const fits=await card.evaluate(e=>[e,...e.querySelectorAll('.boss-readiness>div,button')].every(n=>{
   const r=n.getBoundingClientRect()
   return r.left>=0&&r.right<=innerWidth+.5&&r.bottom<innerHeight&&n.scrollWidth<=n.clientWidth+1&&parseFloat(getComputedStyle(n).fontSize)>=10
  }))
  assert(fits,'boss advice clipped on '+width)
  await shot('loss')
  const state=()=>p.evaluate(()=>{
   const s=window.probe.circuit.profile
   return {gold:s.gold,alloy:s.alloy,runs:s.runs,gear:s.bag.length,lv:s.bag[0].lv}
  })
  const start=await state()
  if(width===360){
   const name=await p.evaluate(()=>window.probe.boss.guardian.cast.skill.name)
   await p.locator('[data-dodge]').tap();await step(200)
   assert.equal(await p.locator('.trial-skills [aria-pressed=true]').innerText(),name)
   assert.equal(await p.getByRole('button',{name:'예측',exact:true}).getAttribute('aria-pressed'),'true')
   await p.keyboard.down('ArrowDown');await step(420);await p.keyboard.up('ArrowDown')
   await shot('practice')
   await tap('연습 닫기');await step(170)
   assert(await card.isVisible())
   assert.deepEqual(await state(),start)
   assert.deepEqual(errors,[])
   await p.close()
   continue
  }
  await p.locator('[data-improve]').tap();await step(180)
  assert.match(await p.locator('.slot-head strong').innerText(),/손도구 \+0 → \+1/)
  assert.equal(await p.locator('.tune-stage').getAttribute('aria-label'),'폭주엔터 +0')
  assert.deepEqual(await p.locator('.slot-cost b').allInnerTexts(),['10','2','1'])
  await shot('item')
  await p.locator('.gear-improve:enabled').first().tap();await step(220)
  await tap('닫기');await step(140)
  assert.match(await p.locator('.boss-readiness').innerText(),/\+15%/)
  await shot('bag')
  await p.locator('.back-report').tap();await step(200)
  assert.match(await card.innerText(),/\+14%/)
  assert.match(await card.innerText(),/재도전 시 장비 보너스 \+15%/)
  assert.match(await p.locator('[data-improve]').innerText(),/손도구 \+1 → \+2/)
  assert.deepEqual(await state(),{...start,gold:start.gold-10,alloy:start.alloy-2,lv:1})
  await tap('다시 전투');await step(140)
  await tap('일시 정지');await step(130)
  assert.match(await p.locator('.boss-readiness').innerText(),/\+15%/)
  assert.deepEqual(errors,[])
  await p.close()
 }
 console.log('Boss warning, death, timeout, targeted upgrade, single payment and retry OK')
}finally{await browser.close()}
