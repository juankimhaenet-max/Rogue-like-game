import {tapDock} from './test-nav.mjs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'

const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 const url=process.env.URL||pathToFileURL('Afterglow.html').href
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(7000)
 const now=new Date('2026-12-29T08:30:00Z')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
 const step=ms=>p.clock.runFor(ms),tab=i=>tapDock(p,i)
 const fixture=async s=>{await p.evaluate(v=>localStorage.ag1=JSON.stringify(v),s);await p.reload();await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(150)}
 await p.goto(url);await tap('게스트로 시작');await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(250);

 const rect=q=>p.locator(q).first().boundingBox()
 const size=async (w,h,t=0,b=0)=>{
  await p.setViewportSize({width:w,height:h})
  await p.evaluate(([top,bottom])=>{
   const m=document.querySelector('main')
   m.style.setProperty('--top',top+'px')
   m.style.setProperty('--bottom',bottom+'px')
  },[t,b])
  await step(130)
 }
 const home=async()=>{await tap('뒤로가기');await step(130)}
 const inRange=(n,a,z)=>assert(n>=a&&n<=z,n+' expected in ['+a+','+z+']')
 const pinned=async (q,expectScroll=false)=>{
  const v=await p.locator(q+' article').evaluate(el=>{
   const report=el.querySelector('.sortie-report')
   const buttons=[...el.querySelectorAll(':scope>button')]
   const read=()=>{
    const box=report.getBoundingClientRect()
    return buttons.map(b=>{
     const r=b.getBoundingClientRect()
     const below=el.closest('section').classList.contains('debrief')
     if(r.height<42||(below?r.top<box.bottom:r.bottom>box.top)||r.y<0||r.bottom>innerHeight+1||r.x<0||r.right>innerWidth+1||
        !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return null
     return r.y
    })
   }
   const before=read()
   report.scrollTop=report.scrollHeight
   return {before,after:read(),distance:report.scrollTop,crop:report.scrollWidth-report.clientWidth}
  })
  assert.equal(v.before.length,2)
  assert(!v.before.includes(null),JSON.stringify(v))
  assert.deepEqual(v.after,v.before)
  assert(v.crop<=1,'sideways scroll in '+q+': '+v.crop)
  if(expectScroll)assert(v.distance>0,'test requires a long report')
 }
 await size(390,844)
 const bag=Array.from({length:56},(_,i)=>({uid:i+1,id:i%48,rank:i%9,lv:i%4,lock:false,fresh:false}))
 await fixture({bag,run:{best:10,cleared:8},seconds:300,gold:112})
 assert.equal((await rect('.city-run')).width,390)
 inRange((await rect('.face')).width,46,51)
 inRange((await rect('.training-row')).height,48,56)
 inRange((await rect('.town-dock')).height,54,61)
 await tab(1);await step(130)
 inRange((await rect('.outfit')).height,274,302)
 assert.equal(await p.locator('.gear-deck [data-stock]').count(),8)
 assert.equal(await p.locator('.gear-deck [data-wear]').count(),8)
 assert((await rect('.smith-open')).height>=44)
 inRange((await rect('.gear-grid button')).width,40,45)
 const cols=await p.locator('.gear-grid button').evaluateAll(items=>items.filter(b=>b.offsetTop===items[0].offsetTop).length)
 assert.equal(cols,8)
 await home();await tab(5);await step(130)
 inRange((await rect('.pack')).height,90,106)
 await home()

 // Enter a populated training battle without writing simulation data to the guest save.
 const runs=(await saved()).runs
 await p.keyboard.press('F2');await tab(2)
 await tap('01:40');await tap('무기 MAX');await tap('패시브 MAX')
 await p.keyboard.press('F2');await step(150)
 for(const viewport of [[390,844],[430,932,59,34],[320,568]]){
  await size(...viewport)
  const view=await rect('main'),hud=await rect('#hud'),deck=await rect('.hud-items'),pause=await rect('.pauseBtn')
  assert.equal(hud.width,view.width)
  assert.equal(hud.height,view.height)
  assert(Math.abs(deck.x+deck.width/2-(view.x+view.width/2))<1)
  assert(deck.y+deck.height<=view.height-(viewport[3]||0))
  assert(pause.width>=43.9&&pause.height>=43.9&&pause.y>=(viewport[2]||0))
  await tap('일시 정지');await step(110)
  assert.match(await p.locator('.leave-sortie').innerText(),/로비로 나가기/)
  await pinned('.intermission',viewport[0]===320)
  await tap('계속하기');await step(150)
  assert(await p.locator('.pauseBtn').isVisible())
 }
 await tap('일시 정지');await tap('정산 후 종료');await step(150)
 await pinned('.debrief')
 await tap('로비');await step(130);assert.equal((await saved()).runs,runs)
 console.log('Mobile density, safe areas, centered HUD, scrollable report and pinned actions passed')
 assert.deepEqual(errors,[])
}finally{await b.close()}
