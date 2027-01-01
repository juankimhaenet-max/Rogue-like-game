import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const skills=JSON.parse(readFileSync('src/data/bossSkills.json','utf8'))
const out='reports/guardians/'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(6000)
 const errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 const stamp=new Date('2026-11-23T09:00:00Z')
 await p.clock.install({time:stamp})
 await p.clock.pauseAt(new Date(+stamp+1000))
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await p.getByRole('button',{name:'게스트로 시작',exact:true}).click()
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const step=ms=>p.clock.runFor(Math.round(ms))
 const snap=(name,node=p)=>node.screenshot({path:out+name+'.png'})
 const toggle=()=>p.keyboard.press('F2')
 const quit=async()=>{await p.locator('.pauseBtn').tap();await tap('정산 후 종료');await tap('로비');await toggle()}
 await p.locator('.launch').waitFor()
 await p.locator('.field-guide').tap();await tap('적과 보스')
 assert.equal(await p.locator('.guardian-note').count(),10)
 assert(await p.locator('.pauseBtn').isHidden())
 assert.equal(await p.locator('.guardian-note .guardian-skill').count(),90)
 assert.equal(await p.locator('.guardian-note .break-key').count(),10)
 assert.equal(await p.locator('.advanced-skills .guardian-skill').count(),40)
 assert(await p.locator('.guardian-note').evaluateAll(cards=>cards.every(card=>{
  const header=card.querySelector('header').getBoundingClientRect(),r=card.getBoundingClientRect()
  return header.top>=r.top&&header.bottom<r.bottom&&card.scrollWidth<=card.clientWidth+1
 })))
 await snap('guide')
 const arena=p.locator('.trial-arena')
 const state=()=>p.locator('.trial-state').innerText()
 const exitPractice=async()=>{
  await tap('연습 닫기')
  await step(40)
  await p.locator('main>canvas').waitFor({state:'attached'})
  assert(!await p.locator('section').evaluate(el=>el.inert))
 }
 const before=await p.evaluate(()=>JSON.stringify(localStorage))
 await tap('화염 도끼 회피 연습')
 await step(810)
 await snap('practice')
 await step(1000)
 assert.equal(await state(),'피격 1회')
 await tap('다시 연습')
 const box=await arena.boundingBox(),x=box.x+box.width/2,y=box.y+box.height*.7
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y-84)
 await step(1200);await p.mouse.up()
 await step(640)
 assert.equal(await state(),'회피 성공')
 await exitPractice()
 await p.setViewportSize({width:320,height:568})
 for(const [chapter,pair] of skills.entries()){
  await tap(pair[0].name+' 회피 연습')
  await tap('폭주')
  for(const [n,s] of pair.entries()){
   if(n)await tap(s.name)
   await step(540)
   assert.match(await state(),/시전/)
   assert.equal(await p.locator('.trial-skills [aria-pressed=true]').innerText(),s.name)
   assert.equal(await p.locator('.trial-actions [aria-pressed=true]').innerText(),'폭주')
   assert(await p.locator('.boss-practice').evaluate(d=>d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth+1),s.id+' overflowing practice')
   await step(1000*(s.wind-.24))
   assert.equal(await state(),'발동')
   if(n===0&&chapter===9)await snap('rage')
  }
  const predictive=p.locator('.trial-actions button').filter({hasText:'예측'})
  if(await predictive.count()){
   await predictive.tap();await step(380)
   assert.equal(await state(),'준비')
   await p.keyboard.down('ArrowDown');await step(290)
   assert.match(await p.locator('.trial-hint').innerText(),/방향 전환/)
   await p.keyboard.up('ArrowDown');await p.keyboard.down('ArrowLeft')
   await step(1000);await p.keyboard.up('ArrowLeft')
   assert(await p.locator('.boss-practice').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
  }
  await exitPractice()
 }
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before)
 assert.deepEqual(errors,[])
 await tap('돌아가기')
 const all=new Set()
 const subset=process.env.CHAPTERS?.split(',').map(Number)??skills.map((_,i)=>i+1)
 for(const chapter of subset){
  const i=chapter-1
  const [width,height]=[[390,844],[320,568],[360,740],[430,932]][i%4]
  await p.setViewportSize({width,height})
  const cleared=30*i+29
  await p.evaluate(cleared=>localStorage.agTest=JSON.stringify({run:{cleared,best:cleared},cutGuide:true,up:[0,200]}),cleared)
  await toggle()
  const city=p.locator('.city-run')
  await step(1420)
  assert.match(await p.locator('.lane-skill').innerText(),new RegExp(skills[i][0].name))
  assert.equal(await p.locator('.lane-skill').getAttribute('data-state'),'charge')
  await snap('idle-'+chapter+'-charge',city)
  await step((skills[i][0].wind*.62-.29)*1000)
  assert.equal(await p.locator('.lane-skill').getAttribute('data-state'),'fire')
  await snap('idle-'+chapter+'-hit',city)
  await step((skills[i][0].lane-skills[i][0].wind*.62+.28)*1000)
  assert.match(await p.locator('.lane-skill').innerText(),new RegExp(skills[i][1].name))
  await step((skills[i][1].wind*.62-.28)*1000)
  assert.equal(await p.locator('.lane-skill').getAttribute('data-state'),'fire')
  await snap('idle-'+chapter+'-second',city)
  await p.locator('.launch').tap();await tap('무적 OFF');await tap('자동 선택 OFF')
  await tap('05:00');await toggle()
  let at=0
  for(const [j,skill] of skills[i].entries()){
   const start=j?skills[i][0].cycle:0
   const warn=start+skill.wind-.32
   await step(1000*(warn-at))
   const label=p.locator('.cast-label')
   assert.equal(await label.getAttribute('data-skill'),skill.id)
   assert.equal(await label.getAttribute('data-phase'),'wind')
   assert(await p.locator('.hud-boss strong').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=10))
   assert(await p.locator('.hud-boss').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
   assert(await p.locator('.hud-items [data-label="무기"] :is(i,[data-route-open])').evaluateAll(items=>items.length===2&&items.every(e=>e.scrollWidth<=e.clientWidth+1)))
   assert.match(await p.locator('.hud-zone').innerText(),new RegExp(skill.hint))
   const rect=await label.boundingBox(),clock=await p.locator('.hud-clock').boundingBox(),bottom=await p.locator('.hud-zone').boundingBox()
   assert(rect.x>=0&&rect.x+rect.width<=width&&bottom.x>=0&&bottom.x+bottom.width<=width)
   assert(rect.y>=clock.y+clock.height-1,skill.id+' overlaps boss HP bar')
   await snap(skill.id+'-warn')
   const time=({spirits:.46,icicles:.51,scan:.51,hashtag:.19,echo:.57,tide:.66,zigzag:.25,reset:.98})[skill.id]??.15
   at=start+skill.wind+time
   await step((at-warn)*1000)
   assert.equal(await label.getAttribute('data-phase'),'active',skill.id)
   await snap(skill.id+'-hit')
   all.add(skill.id)
   assert.deepEqual(errors,[])
  }
  await quit()
 }
 assert.equal(all.size,2*subset.length)
 console.log('Mobile boss tests passed ·',all.size,'distinct casts, warnings, strikes, lane combos and codex',p.url())
}finally{await browser.close()}
