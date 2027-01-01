import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'

const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ko-KR'})
 p.setDefaultTimeout(7000)
 const errors=[],writes=[]
 p.on('pageerror',err=>errors.push(err.message))
 p.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(r.method())})
 const l=q=>p.locator(q),tap=q=>l(q).tap(),saved=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const enter=async name=>p.getByRole('button',{name,exact:true}).tap()
 const select=k=>tap('[data-pool="'+k+'"]'),back=()=>tap('.lobby-back')
 const pick=n=>tap('[data-draw="'+n+'"]'),roll=async n=>{await pick(n);await tap('[data-yes]')}
 const reload=async()=>{await p.reload();await l('.launch').waitFor();await p.evaluate(()=>document.fonts.ready)}
 const confirmTwice=()=>l('[data-yes]').evaluate(b=>{b.click();b.click()})
 const mock=r=>p.evaluate(value=>{Math.random=()=>value},r)
 const tab=async k=>assert.equal(await l('[data-draw-tab]').getAttribute('data-draw-tab'),k)
 const viewport=(width,height)=>p.setViewportSize({width,height})
 const sizes=[[320,480],[320,568],[360,640],[390,844],[430,932],[1280,720]]
 const fits=async(label)=>{
  for(const [w,h] of sizes){
   await viewport(w,h)
   const issue=await l('.summon').evaluate(root=>{
    if(root.scrollWidth>root.clientWidth+1||root.scrollHeight>root.clientHeight+1)return 'page overflow'
    const grid=root.querySelector('.roll-results,.pool-show')
    if(grid&&grid.scrollHeight>grid.clientHeight+1)return 'grid overflow'
    const bounds=(grid||root).getBoundingClientRect()
    for(const btn of root.querySelectorAll('[data-info],[data-award]')){
     const r=btn.getBoundingClientRect()
     if(r.top<bounds.top-1||r.bottom>bounds.bottom+1||r.right>bounds.right+1||r.left<bounds.left-1)return btn.innerText+' cropped'
     if(btn.matches('[data-award]')&&(btn.scrollHeight>btn.clientHeight+1||btn.scrollWidth>btn.clientWidth+1))return btn.innerText+' clipped'
    }
    return ''
   })
   assert.equal(issue,'',label+' '+w+'×'+h+' '+issue)
  }
  await viewport(390,844)
 }
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await enter('게스트로 시작')
 await l('.launch').waitFor()
 await p.evaluate(()=>{
  const s=JSON.parse(localStorage.ag1||'{}')
  Object.assign(s,{core:0,lesson:'done',cutGuide:true,relicTickets:2})
  delete s.draws // existing v7 profile from before the new pools
  localStorage.ag1=JSON.stringify(s)
 })
 await reload()
 await enter('뽑기')
 await tab('relic')
 assert.deepEqual(await l('[data-pool]').allInnerTexts(),['유물','캐릭터','스킬','고급 장비'])
 for(const k of ['crew','skill','gear']){
  await select(k);await tab(k)
  assert(await l('[data-draw="1"]').isDisabled())
  assert(await l('[data-draw="10"]').isDisabled())
  await fits(k)
  await viewport(320,568)
  await tap('[data-odds]')
  const odds=l('dialog[open].pool-odds')
  assert.match(await odds.innerText(),/독립 추첨/)
  if(k==='gear'){
   assert((await odds.locator('.roll-table strong').count())>=24)
   assert.match(await odds.innerText(),/신화 이상은 나오지 않아요/)
  }else assert.equal(await odds.locator('.roll-odds-line').count(),k==='crew'?3:18)
  assert(await odds.locator('.archive-scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1))
  await tap('dialog[open] .archive-head button')
  await l('[data-info]').first().tap()
  await tap('dialog[open] .archive-head button')
  await viewport(390,844)
 }
 const charge=async k=>{
  const start=(await saved()).core
  await tap('[data-shop]')
  assert.match(await l('.cash-order').innerText(),/0원/)
  await tap('[data-confirm]')
  assert.match(await l('[data-cancel]').innerText(),/뽑기로 돌아가기/)
  await tap('[data-cancel]')
  await tab(k)
  assert.equal((await saved()).core,start+2000)
 }
 await select('crew')
 await charge('crew')
 await pick(10)
 await tap('[data-rates]')
 await tap('.pool-odds .archive-head button')
 await tap('[data-no]')
 assert.equal((await saved()).core,2000)
 await mock(.98)
 await pick(10)
 await confirmTwice()
 await fits('crew receipt')
 const recruited=await saved()
 assert.equal(recruited.core,300)
 assert.deepEqual(recruited.characters,['키온','리프'])
 assert.equal(recruited.crew[2].star,7)
 assert.equal(recruited.draws.history.crew.length,1)
 assert.equal(recruited.relicTickets,2)
 assert.equal(await l('[data-award]').count(),10)
 await tap('[data-award="0"]')
 await tap('.crew-select')
 assert.equal((await saved()).run.pilot,2)
 await tap('dialog[open] header button')
 await tap('[data-dismiss]')
 await tap('[data-log]')
 assert.equal(await l('.roll-log').count(),1)
 assert.match(await l('.roll-log').innerText(),/300 환급/)
 await tap('.archive-head button')
 await select('skill')
 await charge('skill')
 await mock(.62) // Tint's sixth move isn't available to Riff
 await roll(10)
 await fits('skill receipt')
 assert.match(await l('.roll-totals').innerText(),/해금 대기 10회/)
 const boosted=await saved()
 assert.equal(boosted.draws.levels[11],10)
 assert.equal(boosted.core,1800)
 assert.deepEqual(boosted.characters,recruited.characters)
 await tap('[data-award="9"]')
 assert.match(await l('.roll-focus').innerText(),/틴트 합류/)
 await tap('.archive-head button')
 await tap('[data-collection]')
 await l('.to-draw-skill').waitFor()
 await back();await tab('skill')
 await tap('[data-dismiss]')
 await fits('skill with locked boost')
 assert.match(await l('[data-info="11"]').innerText(),/보관/)
 await roll(1)
 assert.match(await l('[data-award="0"]').innerText(),/레드다이아 \+25/)
 assert.equal((await saved()).core,1775)
 await tap('[data-dismiss]')
 await select('gear')
 await mock(.997)
 await pick(10)
 // The storage error is injected only while the confirmation pauses the lobby.
 await p.evaluate(()=>{
  const write=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){
   if(k==='ag1'){
    Storage.prototype.setItem=write
    throw new DOMException('test','QuotaExceededError')
   }
   return write.call(this,k,v)
  }
 })
 await tap('[data-yes]')
 assert.match(await l('.draw-bottom').innerText(),/저장하지 못했어요/)
 assert.equal((await saved()).core,1775)
 assert.equal((await saved()).bag.length,0)
 await pick(10);await confirmTwice()
 await fits('gear receipt')
 const items=await saved()
 assert.equal(items.core,775);assert.equal(items.bag.length,10)
 assert.equal(items.draws.history.gear.length,1)
 assert(items.bag.every(g=>g.rank===4&&g.fresh))
 assert.deepEqual(items.bag.map(g=>g.uid),items.draws.history.gear[0].items.map(g=>g.uid))
 await tap('[data-award="0"]')
 await tap('.piece-equip')
 assert((await saved()).load.includes(items.bag[0].uid))
 await back();await tab('gear')
 assert.equal(await l('[data-award]').count(),10)
 await tap('[data-dismiss]')
 await tap('[data-log]')
 assert.equal(await l('.roll-log').count(),1)
 await tap('.archive-head button')
 await select('relic')
 await pick(1)
 await l('.one-prize').waitFor()
 await tap('[data-dismiss]')
 const after=await saved()
 assert.equal(after.relicTickets,1)
 assert.equal(after.core,775)
 await reload()
 const restored=await saved()
 assert.deepEqual(restored.draws,after.draws)
 assert.deepEqual(restored.characters,after.characters)
 assert.deepEqual(restored.crew,after.crew)
 assert.deepEqual(restored.bag,after.bag)
 assert.deepEqual(restored.load,after.load)
 assert.equal(restored.core,after.core)
 await enter('스킬');await tap('.to-draw-skill');await tab('skill')
 await back();await l('.skill-room').waitFor();await back()
 await enter('장비');await enter('대원')
 await l('.crew-room .catalog button').nth(1).tap()
 await tap('.crew-pick-link');await tab('crew')
 await mock(.7);await roll(1)
 assert.match(await l('[data-award="0"]').innerText(),/첫 합류/)
 assert.equal((await saved()).crew[1].lv,3)
 assert.equal((await saved()).draws.levels[11],10)
 await tap('[data-dismiss]');await back()
 assert.deepEqual(errors,[])
 assert.deepEqual(writes,[])
 console.log('Four pools, mobile layouts, charged/cancelled/failed draws, capped refunds, direct recruit, deferred skills, equip, return and reload passed')
}finally{await b.close()}
