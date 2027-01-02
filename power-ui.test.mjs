import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
const grid=JSON.parse(readFileSync('src/data/powerGrid.json','utf8'))
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 // Exercise pause/settle while the deployed page is still fetching the soundtrack.
 await p.route('**/audio/chase-*.mp3',async route=>{
  await new Promise(resolve=>setTimeout(resolve,1800))
  await route.continue().catch(()=>{})
 })
 p.setDefaultTimeout(6500)
 const now=new Date('2026-05-25T00:00:00Z')
 await p.clock.install({time:now})
 await p.clock.pauseAt(new Date(+now+1000))
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await p.getByRole('button',{name:'게스트로 시작',exact:true}).click()
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const step=ms=>p.clock.runFor(ms)
 const snap=name=>p.screenshot({path:'reports/power-'+name+'.png'})
 const debug=()=>p.keyboard.press('F2')
 const session=await p.context().newCDPSession(p)
 const finger=(type,x=0,y=0)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 const seed=async cleared=>{
  await p.evaluate(cleared=>localStorage.agTest=JSON.stringify({run:{cleared,best:cleared}}),cleared)
  await debug()
 }
 const launch=async()=>{
  await p.locator('.launch').tap()
  await tap('무적 OFF');await tap('자동 선택 OFF');await tap('다음 전원')
  await debug();await step(245)
 }
 const stored=()=>p.evaluate(()=>JSON.parse(localStorage.agTest))
 const pause=()=>p.locator('.pauseBtn').tap()
 const quit=async()=>{await pause();await tap('정산 후 종료');await step(40)}
 await p.locator('.launch').waitFor()
 await seed(4);await launch()
 for(let i=0;i<3;i++){
  if(i){await debug();await tap('다음 전원');await debug();await step(200)}
  const sign=(5+i)%2===0?1:-1,flip=(5+2*i)%3===0?-1:1
  const dx=flip*125,dy=sign*(210+16*i)
  const compass=p.locator('.grid-guide .relay-bearing')
  assert(await compass.isVisible(),'direction to the active plug')
  await finger('touchStart',190,525)
  await finger('touchMove',190+dx*.26,525+dy*.26)
  await step(Math.round(Math.hypot(dx,dy)*1000/195))
  await finger('touchEnd')
  await step(110)
  assert.match(await p.locator('.grid-guide span').innerText(),/유지/)
  assert(!await compass.isVisible(),'hide direction on contact')
  if(!i){
   await pause()
   const clock=await p.locator('.hud-clock b').innerText()
   await step(20000)
   assert.equal(await p.locator('.hud-clock b').innerText(),clock)
   await snap('paused');await tap('계속하기')
  }
  await step(960)
  assert.equal((await stored()).run.outage.count,i+1)
  assert.match(await p.locator('.hud-power').innerText(),new RegExp((i+1)+'/3'))
  const reward=await p.locator('.cut-success b').boundingBox()
  const benefit=await p.locator('.cut-success span').boundingBox()
  assert(reward.y+reward.height<=benefit.y+.5)
  if(!i)await snap('pulse')
 }
 await quit()
 assert.match(await p.locator('.cut-card').innerText(),/778 → 638.*18%/)
 assert.equal((await stored()).runs,1)
 assert.match(await p.locator('.debrief article>button.primary').innerText(),/로비로.*1-5 보스 HP −18%/)
 await snap('result');await tap('로비');await step(120)
 const checkBoss=async()=>{
  assert.match(await p.locator('.power-key').innerText(),/1-5.*18%/)
  assert.match(await p.locator('.route').innerText(),/HP 82%/)
  assert.equal(await p.locator('.foe').first().getAttribute('data-cuts'),'3')
  assert.equal(await p.locator('.route').evaluate(el=>el.style.getPropertyValue('--missing')),'18%')
  assert.equal(await p.locator('.mob-hp div').first().evaluate(el=>el.style.width),'82%')
 }
 await checkBoss()
 await p.reload();await p.locator('.launch').waitFor();await debug();await step(140)
 await checkBoss();await snap('retained')
 await tap('설정');await tap('가이드');await tap('전원 차단 방법')
 assert.equal(await p.locator('.power-info .station-tip').count(),10)
 assert.equal(await p.locator('.power-info').evaluate(d=>d.scrollTop),0)
 await snap('instructions');await tap('닫기');await tap('돌아가기')
 await launch();await quit()
 assert.equal((await stored()).run.outage.count,3)
 await tap('로비')
 for(let i=0;i<30&&(await stored()).run.cleared===4;i++)await step(1000)
 assert.equal((await stored()).run.cleared,5)
 assert.equal((await stored()).run.outage,null)
 assert.match(await p.locator('.power-key').innerText(),/1-10 차단/)
 await snap('cleared')
 for(let i=0;i<10;i++){
  await debug()
  const [width,height]=[[320,568],[390,844],[430,932],[360,740]][i%4]
  await p.setViewportSize({width,height})
  await seed(30*i+4)
  await launch()
  const strip=p.locator('.grid-guide')
  assert((await strip.innerText()).includes(grid.stations[i].name))
  const box=await strip.boundingBox(),items=await p.locator('.hud-items').boundingBox()
  assert(box.x>=0&&box.x+box.width<=width&&box.y+box.height<items.y)
  assert(await strip.locator('span').evaluate(s=>s.clientWidth>=s.scrollWidth-1))
  await snap('chapter-'+(i+1))
  await quit();await tap('로비');await step(220)
  const tag=await p.locator('.power-key').boundingBox()
  assert(tag.x+tag.width<=width)
 }
 assert.deepEqual(errors,[])
 console.log('Power UI OK · 3 touch cuts, pause, settlement, reload, 82% boss HP, 10 chapters across 4 phone sizes',p.url())
}finally{await b.close()}
