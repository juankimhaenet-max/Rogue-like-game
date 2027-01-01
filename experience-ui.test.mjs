import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// A controlled pickup route in the existing sandbox. Only the gem positions
// and values are scripted. Use the actual collision, card and touch handlers.
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6500)
 const now=new Date('2026-12-29T08:30:00Z'),step=ms=>p.clock.runFor(ms)
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
 const url=new URL(process.env.URL||pathToFileURL('Afterglow.html'))
 url.searchParams.set('bench','1')
 await p.goto(url.href)
 await p.waitForFunction(()=>window.benchmark)
 await p.evaluate(()=>document.fonts.ready)
 await p.evaluate(()=>{
  const g=window.xpTest=window.benchmark(0,true)
  g.wave=()=>{};g.auto=false;g.levels.fill(0);g.levels[g.hero]=1;g.evolutions.clear()
  g.xp=g.need-5
 })
 const label=p.locator('.hud-xp b')
 await step(850)
 assert.match(await label.innerText(),/^XP \d+%$/)
 assert.equal(await label.getAttribute('data-next'),'무기')
 assert.equal(await p.locator('.pick').count(),0)
 const add=async value=>p.evaluate(amount=>{
  const g=window.xpTest
  g.drops.push({x:g.x,y:g.y,value:amount??g.need-g.xp,chest:-1})
 },value)
 const gems=JSON.parse(readFileSync('src/data/balance.json','utf8')).sortie.levelGems
 await add(5*(gems[0]+gems[1]+gems[2]))
 await step(200)
 const choices=p.locator('section.rewards:not([hidden])')
 const at=await p.evaluate(()=>window.xpTest.t)
 assert(at<1,'first draft should open on pickup')
 for(let lv=2;lv<=16;lv++){
  if(lv>=5)await add()
  // An intentional tap must clear the same-position repeat guard.
  await step(300)
  assert(await choices.isVisible())
  assert.equal(await p.evaluate(()=>window.xpTest.lv),lv)
  assert.equal(await choices.locator('.draft-progress').count(),Number(lv%2===0))
  if(lv<=4)assert.equal(await p.evaluate(()=>window.xpTest.t),at)
  if(lv<4)assert.equal(await choices.locator('.draft-queue').innerText(),'선택 '+(4-lv)+'회 더')
  if(lv===2||lv===4)assert.match(await choices.locator('.signature-link').first().innerText(),/키보드 연동 · /)
  if(lv===2)assert.match(await choices.locator('.draft-path').innerText(),/Lv.3 스킬.*Lv.4 무기/)
  if(lv===4)assert.equal(await choices.locator('.draft-path').count(),0)
  if(lv===2||lv===4){
   assert.match(await choices.locator('.pick').first().innerText(),/초반 추천/)
   assert.equal(await choices.getByText('초반 추천').count(),1)
  }else assert.equal(await choices.getByText('초반 추천').count(),0)
  if(lv===16){
   assert.match(await choices.locator('.draft-progress').innerText(),/2 \/ 3/)
   assert.match(await choices.locator('.pick').first().innerText(),/3종 완성/)
  }
  const heading=choices.locator('.pick-title')
  assert(await heading.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await choices.locator('.pick').first().tap()
 }
 await step(350)
 assert.equal(await p.evaluate(()=>window.xpTest.maxedWeapons),3)
 assert.equal(await p.locator('.rush-award[data-award="arsenal"]').count(),1)
 await add();await step(140)
 assert(await p.locator('section.skillpick').isVisible())
 await choices.locator('.pick').first().tap()
 await add();await step(140)
 assert(await p.locator('section.skillpick').isVisible())
 await choices.locator('.pick').first().tap()
 for(const [width,height] of [[320,568],[360,740],[390,844],[430,932]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>{const g=window.xpTest;g.xp=g.need-1;g.relayCount=1})
  await step(240)
  assert.equal(await label.innerText(),'XP 99%')
  assert.equal(await label.getAttribute('data-next'),'스킬+')
  assert(await label.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 // The available weapon can be the hero (id 0). A booking can be
 // disabled while choosing a card or cancelled after choosing a skill.
 const order=choices.getByRole('switch')
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 for(const [width,height,mode] of [[320,568,'cancel'],[360,740,'manual'],[390,844,'reserve'],[430,932,'reserve']]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>{
   const g=window.xpTest=window.benchmark(0,true)
   g.wave=()=>{};g.auto=false;g.evolutions.clear()
   g.levels.fill(0);g.levels[0]=2;g.levels[3]=g.levels[12]=3
   g.lv=15;g.xp=g.need
  })
  await step(180)
  assert.equal(await order.getAttribute('aria-checked'),'true')
  assert.match(await order.innerText(),/Lv\.17에 엔터 키보드 자동 강화/)
  assert(await order.locator('.order-copy').evaluate(el=>el.offsetHeight>22&&el.scrollWidth<=el.clientWidth+1))
  assert(await choices.locator('.pick').last().evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
  if(mode==='manual'){
   await order.tap()
   assert.equal(await order.getAttribute('aria-checked'),'false')
  }
  await choices.locator('.pick').nth(1).tap()
  await step(250)
  assert.equal(await p.evaluate(()=>window.xpTest.maxedWeapons),2)
  if(mode!=='manual'){
   assert.equal(await label.getAttribute('data-next'),'예약')
   assert.equal(await p.locator('[data-item="0"][data-reserved]').count(),1)
  }
  if(mode==='cancel'){
   await tap('일시 정지')
   const cancel=p.locator('.cancel-order')
   assert(await cancel.locator('.order-copy').evaluate(el=>el.offsetHeight>=12))
   await cancel.tap();await tap('계속하기');await step(180)
  }
  await add();await step(220)
  assert.equal(await p.evaluate(()=>window.xpTest.reservedWeapon),-1)
  assert.equal(await p.evaluate(()=>window.xpTest.lv),17)
  if(mode==='reserve'){
   assert.equal(await p.evaluate(()=>window.xpTest.maxedWeapons),3)
   assert.equal(await p.locator('[data-reserved]').count(),0)
   assert.equal(await label.getAttribute('data-next'),'스킬')
   assert(!await choices.isVisible())
   assert.equal(await p.locator('.rush-award[data-award="arsenal"]').count(),1)
  }else{
   assert.equal(await p.evaluate(()=>window.xpTest.maxedWeapons),2)
   assert(await p.locator('section.skillpick').isVisible())
   await choices.locator('.pick').first().tap()
  }
 }
 // A player who has reached the boss still has all three options without advice.
 await p.evaluate(()=>{
  const g=window.xpTest
  g.circuit.profile.best=300;g.relayCount=0;g.spentCuts=0
  g.levels.fill(0);g.levels[g.hero]=1;g.lv=1;g.xp=0
 })
 await add();await step(180)
 assert.equal(await choices.locator('.pick').count(),3)
 assert.equal(await choices.getByText('초반 추천').count(),0)
 assert.deepEqual(errors,[])
 console.log('Gem-only leveling, touch choices, overflow, reserving and cancelling the next upgrade, 3 max weapons, skill-only follow-ups and 4 phone layouts passed.')
}finally{await browser.close()}
