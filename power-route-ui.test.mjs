import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const url=process.env.URL||pathToFileURL('Afterglow.html').href
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(7500)
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const shot=name=>p.screenshot({path:'reports/'+name+'.png'})
 const now=new Date('2026-12-29T08:30:00Z')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
 const step=ms=>p.clock.runFor(ms)
 await p.addInitScript(()=>{let seed=199714;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)});await p.goto(url);await tap('게스트로 시작');await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(250);
 const session=await p.context().newCDPSession(p)
 const finger=(type,x=0,y=0)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 const guide=()=>p.locator('.hud-zone').innerText()
 const move=async(dx,dy,time)=>{await finger('touchStart',190,480);await finger('touchMove',190+dx,480+dy);await step(Math.round(time));await finger('touchEnd');await step(100)}
 const debug=()=>p.keyboard.press('F2')
 await p.evaluate(()=>localStorage.agTest=JSON.stringify({run:{cleared:4,best:4}}));await debug();await p.locator('.launch').tap()
 await tap('무적 OFF');await tap('자동 선택 OFF')
 for(let i=0;i<3;i++){
  if(i)await debug()
  await tap('다음 전원');await debug();await step(245)
  const sign=(5+i)%2===0?1:-1,flip=(5+2*i)%3===0?-1:1
  const dx=flip*125,dy=sign*(210+16*i)
  await move(dx*.26,dy*.26,Math.hypot(dx,dy)*1000/195);await step(2200)
  assert((await guide()).includes(['전력 분배','이동 회로','회전 방화벽'][i]))
  assert(await p.locator('.route-guide span').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.agTest).run.outage.count),i+1)
  if(!i){
   await p.locator('.pauseBtn').tap()
   const clock=await p.locator('.hud-clock b').innerText()
   await step(10000)
   assert.equal(await p.locator('.hud-clock b').innerText(),clock)
   await tap('계속하기')
  }
  await shot('endgame-route'+i)
  if(!i)await move(-62,0,770)
  else if(i===1)await move(65,38*flip,890)
  else {await move(0,70,920);await shot('endgame-wall');assert.match(await guide(),/중앙으로/);await move(0,-63,860);assert.match(await guide(),/회전 방화벽/);await move(51,44*flip,830)}
  assert((await guide()).includes('회로 '+(i+1)+'/3'))
 }
 await shot("endgame-ready");
 await debug();await tap('05:00');await tap('무기 MAX');await tap('패시브 MAX');for(let i=0;i<3;i++)await tap('진화 상자');await debug();await step(300)
 const hp=()=>p.locator('.hud-boss progress').evaluate(n=>n.value/n.max)

 // Advance the full three-minute timer if necessary. Slow down the polling
 // near the 15% threshold to catch the switch before the next automatic attack.
 for(let elapsed=0;elapsed<=180000;){
  if(await p.locator('.debrief').isVisible())break
  const v=await hp()
  if(await p.locator('.route-guide.terminate').isVisible()){
   await shot('endgame-end');assert.match(await guide(),/금색 전원/);assert(v<=.151);await move(-65,0,750);await step(900);await shot('endgame-fin');break
  }
  const span=v<.21?180:1000
  await step(span);elapsed+=span
 }
 assert.match(await p.locator('.route-summary.shutdown').innerText(),/서버 셧다운 성공/)
 assert.match(await p.locator('.route-summary.shutdown').innerText(),/보스 피해 \+8% · 보호막 24%/)
 assert.match(await p.locator('.cut-card').innerText(),/778 → 638.*18%/)
 const test=await p.evaluate(()=>JSON.parse(localStorage.agTest))
 assert.equal(test.runs,1);assert.equal(test.wins,1)
 assert.equal(test.run.outage.count,3)
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.ag1).wins),0)
 console.log('Touch · pause · shield · blade · firewall collision and retry · final shutdown · saved 18% passed')
 assert.deepEqual(errors,[])
}finally{await b.close()}
