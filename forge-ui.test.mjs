import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'

const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6500)
 const now=new Date('2026-12-30T10:00:00Z')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
 const tap=label=>p.getByRole('button',{name:label,exact:true}).tap(),step=ms=>p.clock.runFor(ms)
 const shot=async name=>{if(process.argv.includes('--screens'))await p.screenshot({path:'reports/forge-'+name+'.png',animations:'disabled'})}
 const loc=selector=>p.locator(selector)
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const setup=async s=>{
  await p.evaluate(v=>localStorage.ag1=JSON.stringify(v),s)
  await p.reload();await loc('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(150)
  await loc('.town-dock button[data-menu]').nth(1).tap();await step(130)
 }
 const check=async name=>{
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932]]){
   await p.setViewportSize({width,height});await step(65)
   const bad=await p.evaluate(()=>{
    const box=document.querySelector('dialog.salvage[open]')
    const rows=[box,...box.querySelectorAll('button,.salvage-row,.forge-preview,.salvage-receipt,.forge-cost,.salvage-auto,.salvage-cta,.salvage-list,p')]
    const rect=box.getBoundingClientRect()
    const fail=rows.filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(x=>x.tagName+' '+x.className+' '+x.innerText.slice(0,35))
    if(rect.top<0||rect.bottom>innerHeight+1||box.scrollHeight>box.clientHeight+1)fail.push(['dialog',rect.top,rect.bottom,box.clientHeight,box.scrollHeight])
    const end=box.querySelector('[data-take]').getBoundingClientRect()
    if(document.elementFromPoint(end.x+end.width/2,end.y+end.height/2)?.closest('button')!==box.querySelector('[data-take]'))fail.push('covered')
    return fail
   })
   if(width===320||width===390)await shot(name+width)
   assert.deepEqual(bad,[],name+' '+width+' '+JSON.stringify(bad))
  }
  await p.setViewportSize({width:390,height:844})
 }
 const item=(uid,id=0,lv=0,rank=0)=>({uid,id,lv,rank,lock:false,fresh:false})
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await tap('게스트로 시작');await loc('.launch').waitFor();await step(300)
 const s=await saved()
 Object.assign(s,{core:0,alloy:6,gold:60,next:10,bag:[item(1,0,4),item(2),item(3),item(4,2,2),item(5,1),item(6,48),item(7,1),item(8,3),item(9,9)],load:[1,0,0,0,0,0,0,0],presets:[[1],[7],[]]})
 s.bag[7].lock=true
 await setup(s)
 await loc('[data-wear="0"]').tap();await step(100)
 const improve=loc('.gear-improve:enabled').first()
 assert.match(await improve.innerText(),/골드 50 · 다이아 5/)
 await improve.tap()
 const upgraded=await saved()
 assert.deepEqual([upgraded.gold,upgraded.alloy,upgraded.core,upgraded.bag[0].lv],[10,1,0,5])
 await loc('.gear-fuse').tap()
 await check('single')
 assert.equal(await loc('[data-pick]').count(),3)
 await loc('.forge [data-clear]').tap()
 assert(await loc('[data-take]').isDisabled())
 await loc('.forge [data-fill]').tap()
 await loc('.forge [data-minus]').first().tap()
 await loc('.forge [data-plus]').last().tap()
 assert.match(await loc('.forge-cost').innerText(),/골드 30 · 다이아 3/)
 await tap('합성 결과 확인')
 await check('review')
 await tap('다시 선택');await tap('합성 결과 확인');await tap('고급 합성 확정')
 const made=await saved()
 assert.equal(made.bag.length,7)
 assert.deepEqual([made.gold,made.alloy,made.core,made.bag[0].rank,made.bag[0].lv],[40,4,0,1,5])
 assert.deepEqual(made.load,upgraded.load);assert.deepEqual(made.presets,upgraded.presets)
 assert.deepEqual(made.bag.map(x=>x.uid),[1,3,5,6,7,8,9])
 await setup(made)
 assert.match(await loc('[data-wear="0"]').getAttribute('aria-label'),/고급 \+5/)
 const stack={...s,next:44,load:Array(8).fill(0),presets:[[],[],[]],bag:[
  ...Array.from({length:36},(_,i)=>item(i+1,1)),...Array.from({length:3},(_,i)=>item(i+37,0)),
  item(40,4,2),item(41,1,1),item(42,1),item(43,1)]}
 stack.bag.at(-1).lock=true
 await setup(stack)
 await tap('일괄 합성');await check('bulk')
 await loc('[data-show="0"]').tap()
 assert.match(await loc('.salvage-list').innerText(),/36/)
 await tap('취소');assert.deepEqual((await saved()).bag.map(x=>x.uid),stack.bag.map(x=>x.uid))
 await tap('일괄 합성');await loc('[data-take]').tap()
 const after=await saved()
 assert.deepEqual(after.bag.map(x=>x.rank).sort(),[0,0,0,0,1,3])
 assert(after.bag.some(g=>g.lock&&g.uid===43))
 assert.deepEqual(after.bag.slice(0,4).map(x=>x.uid),[40,41,42,43])
 await setup(stack);await tap('분해');await check('salvage')
 assert.match(await loc('[data-spares]').innerText(),/1개/)
 await loc('[data-spares]').tap();await loc('[data-take]').tap();await tap('다시 선택')
 await loc('[data-reset]').tap()
 await loc('.salvage-row').filter({hasText:/\+2/}).locator('[data-pick]').tap()
 await loc('[data-take]').tap();await check('return')
 assert.match(await loc('.split-alert').innerText(),/마지막 보유/)
 assert.match(await loc('dialog.salvage p').innerText(),/골드 30 · 다이아 3/)
 const before=await saved()
 await loc('[data-take]').tap()
 const final=await saved()
 assert.deepEqual([final.gold-before.gold,final.alloy-before.alloy,final.core-before.core],[30,6,0])
 assert(!final.bag.some(x=>x.uid===40));assert.equal(final.bag.length,42)
 assert.deepEqual(errors,[])
 console.log('Wear +5, substitute, confirm, reload, cascade, protect salvage, refund and 4 portrait layouts passed')
}finally{await browser.close()}
