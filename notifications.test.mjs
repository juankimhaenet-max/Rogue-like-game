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

 const q=sel=>p.locator(sel)
 const hit=async sel=>{await q(sel).first().tap();await step(140)}
 const back=async()=>{await tap('전투 준비');await step(160)}
 const check=async expected=>{
  const showing=await q('.town-dock button[data-notice]').evaluateAll(list=>list.filter(b=>{
   const pseudo=getComputedStyle(b,'::after')
   return pseudo.content==='""'&&parseFloat(pseudo.width)>=10&&pseudo.backgroundImage!=='none'
  }).map(b=>b.innerText.trim()))
  assert.deepEqual(showing,expected)
 }
 const g=(uid,id,rank=0,lv=0)=>({uid,id,rank,lv,fresh:false,lock:false})
 const load=[1,0,0,0,0,0,0,0]
 await check([])
 // A copy with no actual improvement and unopened plus entitlements must be silent.
 await fixture({bag:[g(1,0),g(2,0)],load,best:30,seconds:30,beta:{claims:['track-0-free']}})
 await check(['업적'])
 await tab(0);await hit('[data-all]')
 await back();await check([])
 const initial={bag:[g(1,0),g(2,1,2,2),g(3,6)],load,best:60,seconds:60,runs:1}
 await fixture(initial)
 await check(['업적','장비','상점'])
 await tab(1);await step(110)
 assert.equal(await q('.gear-screen [data-notice]').count(),0)
 assert.equal(await q('.gear-grid [data-signal=up]').count(),2)
 assert.equal(await q('.gear-grid [data-worn] .swap-signal').count(),0)
 assert.equal(await q('.gear-grid .gear-flag .set-stamp').count(),3)
 await back();await check(['업적','장비','상점'])
 await tab(1);await tap('자동 장착');await step(150)
 assert.equal(await q('.gear-screen button[data-notice]').count(),0)
 await tap('장착 취소');await step(100)
 assert.equal(await q('.gear-grid [data-notice]').count(),0)
 await tap('자동 장착');await back();await check(['업적','상점'])
 await tab(0);await step(130)
 assert(await q('nav button[data-notice]').count()>0)
 assert.equal(await q('[data-claim][data-notice]').count(),await q('.goal-row.available').count())
 await hit('[data-all]')
 assert.equal(await q('.achievements [data-notice]').count(),0)
 await back();await check(['상점'])
 await tab(5);await step(150)
 assert(await q('[data-tab=pass]').getAttribute('data-notice'))
 await tap('러시 패스');await step(100)
 assert.equal(await q('.track-free[data-notice]').count(),1)
 assert.equal(await q('.track-plus[data-notice]').count(),0)
 await hit('[data-claim-beta=collect]')
 assert.equal(await q('.beta-store [data-notice]').count(),0)
 await back();await check([])
 await tab(5);await hit('[data-offer=pass]');await hit('[data-confirm]');await hit('[data-cancel]')
 assert.equal(await q('.track-plus[data-notice]').count(),1)
 await back();await check(['상점'])
 await tab(5);await hit('[data-show-pass]');await hit('[data-claim-beta=collect]')
 await p.reload();await q('.launch').waitFor();await step(150)
 await check([])
 // A full outfit may be worth more than a rarer unmatched piece.
 const complete=id=>fixture({bag:[...Array.from({length:8},(_,i)=>g(i+1,i*6,1,3)),g(9,id,2)],load:[1,2,3,4,5,6,7,8]})
 await complete(1)
 assert.match(await q('[data-menu="2"]').getAttribute('data-notice'),/\+11$/)
 await tab(1);await step(150)
 assert.equal(await q('.gear-grid [data-change="11"] [data-signal=up]').count(),1)
 assert.equal(await q('.gear-grid [data-notice]').count(),0)
 await complete(3)
 assert.equal(await q('[data-menu="2"][data-notice]').count(),0)
 await tab(1);await step(150)
 assert.equal(await q('.bag-tools [data-notice]').count(),0)
 assert.equal(await q('.gear-grid button .gear-pic[data-change="-37"]').count(),1)
 // One unread copy in a stack deserves one dot, independent of power.
 await fixture({bag:[g(1,0,3),{...g(2,1),fresh:true},g(3,1)],load,next:4})
 await tab(1);await step(100)
 const tagged='.gear-grid button[data-notice]'
 assert.equal(await q(tagged).count(),1)
 assert.equal(await q(tagged+' .stack-count').innerText(),'×2')
 assert.equal(await q(tagged+' [data-signal=down]').count(),1)
 await hit(tagged);await tap('닫기')
 assert.equal(await q(tagged).count(),0)
 assert((await saved()).bag.every(g=>!g.fresh))
 console.log('PASS · lobby actions, fresh stacks, gear signals, undo, pass rewards and reload')
 assert.deepEqual(errors,[])
}finally{await b.close()}
