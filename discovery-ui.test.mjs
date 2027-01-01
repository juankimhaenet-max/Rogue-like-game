import {tapDock} from './test-nav.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(5000)
 const url=process.env.URL||pathToFileURL('Afterglow.html').href
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const shot=name=>p.screenshot({path:'reports/'+name+'.png'})
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const now=new Date('2026-12-29T08:30:00Z')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
 const step=ms=>p.clock.runFor(ms),tab=i=>tapDock(p,i)
 const fixture=async s=>{await p.evaluate(v=>localStorage.ag1=JSON.stringify(v),s);await p.reload();await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(150)}
 await p.goto(url);await tap('게스트로 시작');await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(250);
 await tap('전투 도감');await tap('스킬 도감')
 await step(180);await shot('beta-codex')
 const filter=p.getByLabel('스킬 발견 상태')
 assert.match(await p.locator('.note').innerText(),/키온 사용 가능 12종/)
 await filter.selectOption({label:'사용 가능'})
 assert.equal(await p.locator('.library-row').count(),12)
 await filter.selectOption({label:'해금 예정'})
 assert.equal(await p.locator('.library-row').count(),35)
 await fixture({seconds:28,best:28,runs:1})
 await p.locator('.launch').tap();await step(2150)
 const banner=p.locator('.rush-award[data-award="skill"]')
 assert.match(await banner.innerText(),/새 스킬 해금\s*잉크 팡/)
 assert(!await p.locator('h3[data-skill]').isVisible())
 await step(1300)
 assert.equal(await banner.count(),0)
 assert.match(await p.locator('h3[data-skill]').innerText(),/잉크 팡/)
 assert(await p.locator('h3[data-skill] em').evaluate(e=>e.clientWidth>=e.scrollWidth&&e.clientHeight>=e.scrollHeight))
 await shot('beta-discovery')
 if(await p.locator('.rewards:visible').count()){await p.locator('.pick').first().tap();await step(400)}
 await p.locator('.pauseBtn').tap()
 await step(180);await shot('beta-pause')
 await tap('정산 후 종료');await step(150);await shot('beta-collect')
 assert.deepEqual((await read()).unseen,[12])
 await tap('로비')
 await p.reload()
 await p.locator('.launch').waitFor();await step(100)
 await tap('전투 도감');await tap('스킬 도감');await step(120)
 await shot('beta-opened')
 assert.match(await p.locator('.next-skill').innerText(),/에너지 흡수/)
 assert.match(await p.locator('.note').innerText(),/키온 사용 가능 13종/)
 assert.match(await p.locator('.library-row').filter({hasText:'잉크 팡'}).innerText(),/첫 등장 예정/)
 await filter.selectOption({label:'해금 예정'})
 assert.equal(await p.locator('.library-row').count(),34)
 await tap('로비')
 await p.locator('.launch').tap()

 const c=await p.context().newCDPSession(p)
 let touch=false,k=0,t=0
 const send=(type,a)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[a==null?{x:194,y:515}:{x:194+Math.cos(a)*60,y:515+Math.sin(a)*60}]})
 const lift=async()=>{if(touch)await send('touchEnd');touch=false}
 // Slower opening XP needs more movement before the second draft.
 for(let i=0;i<175;i++){
  await step(410);t+=.41
  const pick=p.locator('.rewards:not([hidden]) .pick')
  if(await pick.count()){
   await lift()
   await step(230)
   assert(++k<=2,'Each draft should require just one tap after moving')
   if(await p.locator('.debut').count()){
    await shot('beta-first')
    await p.locator('.debut').tap()
    await step(180)
    assert(await p.locator('.pauseBtn').isVisible())
    break
   }
   await pick.first().tap()
  }else{
   if(!touch){await send('touchStart',null);touch=true}
   await send('touchMove',t*.6)
  }
 }
 assert.equal(k,2)
 await p.locator('.pauseBtn').tap()
 assert.match(await p.locator('.sortie-loadout').innerText(),/잉크 팡\s*Lv\.1/)
 await tap('정산 후 종료')
 const end=await read()
 // The preceding debut should leave the queue. Slower gem gathering
 // can also cross the next unlock while the player is still moving.
 assert(!end.unseen.includes(12))
 assert(end.unseen.every(id=>id===27&&end.seconds>=60))
 assert.deepEqual(end.known,[12])
 assert.deepEqual(errors,[])
 console.log('PASS · unlock notification, settlement, reload, queued debut, touch after dragging')
}finally{await b.close()}
