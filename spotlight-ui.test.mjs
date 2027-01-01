// Portrait controls, concert route, and rare prize receipts on a disposable browser profile.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
const {chapters}=JSON.parse(readFileSync('src/data/concert.json','utf8'))
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
 const q=selector=>p.locator(selector),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6500)
 const now=new Date('2027-01-01T12:00:00Z')
 await p.clock.install({time:now})
 await p.clock.pauseAt(new Date(+now+500))
 const step=ms=>p.clock.runFor(ms)
 const tap=async sel=>{await q(sel).tap();await step(80)}
 const fit=async sel=>{
  const issues=await q(sel).evaluateAll(els=>els.map(el=>{
   const b=el.getBoundingClientRect(),at=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
   if(b.top<-.5||b.bottom>innerHeight+.5||b.x<-.5||b.right>innerWidth+.5||
      b.width<40||b.height<40||!el.contains(at))return [el.className,el.textContent.slice(0,30),[b.x,b.y,b.width,b.height],at?.tagName,at?.className,document.querySelector('section').inert,document.querySelector('dialog[open]')?.className]
  }).filter(Boolean))
  assert.deepEqual(issues,[],sel)
 }
 const save=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const fixture=async state=>{
  await p.evaluate(s=>localStorage.ag1=JSON.stringify(s),state)
  await p.reload();await q('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(150)
 }
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await q('.entry-guest').waitFor();await step(150)
 await fit('.entry-guest,.entry-google')
 await tap('.entry-guest');await q('.launch').waitFor();await step(150)
 await tap('.post-details')
 assert.match(await q('.album-dialog').innerText(),/공연.*매진/)
 await fit('[data-exit],[data-line]')
 await tap('[data-mode]')
 await fit('[data-exit],[data-onward]')
 await tap('[data-onward]')
 // Native dialog close events are queued separately from the simulated page clock.
 await q('.album-dialog').waitFor({state:'detached'})
 assert.equal(await q('.album-dialog').count(),0)
 await tap('.ticket-tab');await tap('[data-mode]')
 assert.equal(await q('[data-ep]:disabled').count(),9)
 await tap('[data-exit]')
 const s=await save()
 assert(s.album.intro)
 Object.assign(s,{lesson:'done',relicTickets:20,core:20000})
 Object.assign(s.run,{cleared:300,best:300,difficulty:0})
 s.album={intro:true,read:0,early:1}
 await fixture(s)
 assert.equal(await q('.entry-post').count(),0)
 for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[1366,768]]){
  await p.setViewportSize({width,height});await step(100)
  await fit('.launch,.ticket-tab,.map-open')
  const bar=await q('.town-dock').boundingBox(),battle=await q('.launch').boundingBox()
  assert(battle.y>=bar.y-1&&battle.y+battle.height<=bar.y+bar.height+1)
  await tap('.reserved-rank')
  await fit('.rank-room .wallet-line>[data-recharge],.lobby-back')
  const wallet=await q('.rank-room .wallet-line').boundingBox(),back=await q('.lobby-back').boundingBox()
  assert(wallet.x+wallet.width+2<back.x,'home must not cover red diamonds '+width+' '+JSON.stringify([wallet,back]))
  await tap('.lobby-back')
  await tap('.ticket-tab');await tap('[data-mode]');await tap('[data-ep="0"]')
  for(let i=0;i<10;i++){
   assert(await q('.script-lines article').first().evaluate(el=>el.clientWidth>=el.closest('.story-pages').clientWidth*.82))
   await tap('.comic-notes summary')
   assert.equal(await q('.chap-copy h2').innerText(),chapters[i].title)
   if(i===4||i===9)assert.match(await q('.cast-note').first().innerText(),i===4?/함께한 동료/:/새 동료/)
   await fit('[data-exit],[data-prev],[data-onward]')
   assert.equal(await q('.album-dialog nav').evaluate(el=>el.scrollWidth-el.clientWidth),0)
   assert(await q('[data-onward]').evaluate(el=>{
    const range=document.createRange()
    range.selectNodeContents(el)
    return range.getBoundingClientRect().right+2<=el.getBoundingClientRect().right-parseFloat(getComputedStyle(el).paddingRight)
   }), 'keep next destination clear of ticket perforation')
   assert.equal(await q('.story-pages').evaluate(el=>el.scrollWidth-el.clientWidth),0)
   await tap('[data-onward]')
  }
  await tap('.comic-notes summary')
  assert.match(await q('.end-print').innerText(),/한미정/)
  await tap('[data-onward]')
 }
 assert.equal((await save()).album.read,10)
 assert.equal((await save()).core,20000)
 assert.equal((await save()).run.best,300)
 await p.setViewportSize({width:320,height:568});await step(150)
 await tap('[aria-label="설정"]')
 await fit('.preferences [data-option],.revisit-practice')
 for(const flag of ['large','simple','marks'])await tap('[data-option='+flag+']')
 await p.reload();await q('.launch').waitFor();await step(150)
 assert(await p.evaluate(()=>document.documentElement.hasAttribute('data-large-copy')))
 await tap('[aria-label="설정"]')
 assert.equal(await q('[data-option][aria-pressed=true]').count(),3)
 await tap('.lobby-back')
 await tap('.town-dock [aria-label="뽑기"]')
 const rng={
  relic:[.02,.55,.96,.96,.96,.5,.3,.2,.6,.65],
  crew:[.1,.92,.78,.12,.35,.84,.71,.93,.12,.88],
  skill:[.01,.054,.412,.23,.35,.65,.31,.195,.66,.62],
  gear:[.1,.02,.31,.4,.99,.72,.29,.54,.39,.79,.01,.05,.81,.92,.4,.91,.22,.54,.76,.33]
 }
 for(const k of ['relic','crew','skill','gear']){
  if(k!=='relic')await tap('[data-pool='+k+']')
  await fit('[data-draw]')
  await tap('[data-draw="10"]')
  await q('[data-yes]').evaluate((el,list)=>{
   const original=Math.random
   try{Math.random=()=>list.shift()??.18;el.click()}finally{Math.random=original}
  },rng[k])
  await step(150)
  await q('section:not([inert]) .star-prize').waitFor()
  await fit('.star-prize,[data-dismiss],[data-collection]')
  assert.equal(await q('.prize-report [data-star-index]').getAttribute('data-tier'),'3')
  assert.equal(await q('.prize-report .featured-pick').count(),1)
  const info=await q('.star-copy').innerText()
  if(k==='relic')assert.match(info,/0% → 22%/)
  if(k==='skill')assert.match(info,/0% → 42%/)
  if(k==='gear')assert.match(info,/0% → 4%/)
  if(k==='crew')assert.match(info,/리프/)
  await tap('.star-prize')
  const modal=q('dialog[open]').last()
  await modal.waitFor()
  if(k==='gear'||k==='crew')assert((await modal.innerText()).includes(info.split('\n')[1]))
  await p.keyboard.press('Escape');await step(150);await q('section:not([inert])').waitFor()
  if(k==='gear'){
   await tap('.lobby-back')
   assert.equal(await q('.star-copy').innerText(),info)
  }
  await tap('[data-dismiss]')
 }
 const check=await save()
 assert.equal(check.relicTickets,10)
 assert.equal(check.draws.levels[0],6)
 for(const k of ['skill','crew','gear'])assert.equal(check.draws.history[k].length,1)
 await p.reload();await q('.launch').waitFor();await step(350)
 const again=await save()
 assert.equal(again.relicTickets,check.relicTickets)
 assert.equal(again.core,check.core)
 assert.deepEqual(again.draws,check.draws)
 assert.deepEqual(again.vault,check.vault)
 assert.deepEqual(errors,[])
 console.log('PASS · entry, all ten chapters and final show on five layouts, focus, combined rewards and reload')
}finally{await browser.close()}
