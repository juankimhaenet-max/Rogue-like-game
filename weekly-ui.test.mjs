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

 assert.equal(await p.locator('.home .weekly-key').count(),0)
 await p.locator('.lobby-top .face').tap()
 await p.locator('.profile-week').tap()
 assert.match(await p.locator('.server-lock').innerText(),/영원 장비/)
 await tap('장비 보러 가기')
 await p.locator('.gear-hero').waitFor()
 await tap('뒤로가기')
 assert(await p.locator('.server-lock').isVisible())
 await tap('로비')
 const veteran=({run:{cleared:299,best:1499,difficulty:4},bag:Array.from({length:8},(_,i)=>({uid:i+1,id:i*6+(i+1)%6,rank:8,lv:45,lock:false,fresh:false})),load:[1,2,3,4,5,6,7,8],weekly:{unlocked:true,access:2},seconds:3600,crew:Array.from({length:3},()=>({lv:20,star:4,awake:1})),characters:['키온','틴트','리프']})
 // An old save without weekly records is entitled to tier one only.
 delete veteran.weekly
 await fixture(veteran)
 assert.equal(await p.locator('.home .weekly-key').count(),0)
 await p.locator('.lobby-top .face').tap()
 await p.locator('.profile-week').tap()
 assert(await p.locator('[data-tier="1"]').isDisabled())
 assert(await p.locator('[data-tier="2"]').isDisabled())
 await p.locator('[data-runner="2"]').tap()
 await p.locator('.server-go').tap()
 await step(4580)
 assert.equal(await p.locator('.weekly-hud').count(),1)
 await tap('일시 정지')
 await tap('도전 포기')
 await p.locator('.server-go').waitFor()
 const before=await saved()
 assert.equal(before.run.pilot,0)
 assert.equal(before.weekly.careers[2].plays,0)
 await p.locator('[data-runner="0"]').tap()
 await p.locator('.server-go').tap()
 await step(10000)
 await tap('일시 정지')
 assert.match(await p.locator('.server-review').innerText(),/포기하면/)
 await tap('계속하기')
 for(let i=0;i<84;i++){
  if(await p.locator('.server-total').count())break
  if(i%2===0){
   const keys=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp']
   await p.keyboard.up(keys[(i/2+3)%4])
   await p.keyboard.down(keys[(i/2)%4])
  }
  await step(1000)
 }
 await p.locator('.server-total').waitFor()
 assert(await p.locator('.server-total small').last().evaluate(e=>e.getBoundingClientRect().height<33))
 const after=await saved(),card=after.weekly.bests[0][0]
 assert.equal(card.seconds,90)
 assert(card.cleared&&card.points>0)
 assert.equal(after.weekly.careers[0].plays,1)
 for(const key of ['gold','alloy','core','bag','load','seconds','wins','evolutionLog','journey'])assert.deepEqual(after[key],before[key],key)
 for(const key of ['best','cleared','outage','pilot','progress'])assert.deepEqual(after.run[key],before.run[key],key)
 await tap('로비');await step(130)
 assert.equal(await p.locator('.home .weekly-key').count(),0)
 await p.locator('.lobby-top .face').tap()
 await p.locator('.profile-week').tap()
 assert.match(await p.locator('.server-record').innerText(),new RegExp(card.points.toLocaleString('ko-KR')))
 await p.reload()
 await p.locator('.launch').waitFor()
 assert.deepEqual((await saved()).weekly,after.weekly)
 console.log('Eternal migration, locked tiers, retire, 90s finish, score and separate rewards')
 assert.deepEqual(errors,[])
}finally{await b.close()}
