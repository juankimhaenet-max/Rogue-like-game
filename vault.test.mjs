import {tapDock} from './test-nav.mjs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'

const {build}=createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild')
const entries=['meta','domain/relics','infrastructure/profileCodec','application/relicDraw','application/betaShop']
const code=await build({stdin:{contents:entries.map(f=>"export * from './src/"+f+"'").join('\n'),resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',external:['./render']})
const mod={exports:{}}
new Function('module','require',code.outputFiles[0].text)(mod,()=>({}))
const m=mod.exports
const reload=s=>m.migrate(m.encode(s))
const accept=()=>true
const totals=[1,3,6,10,15,21,28,36,45,55]
assert.deepEqual(m.thresholds,totals)
assert.equal(m.maxTier,10)
assert.equal(m.maxCopies,55)
assert.equal(m.capacity,660)
assert.equal(m.relics.length,12)
assert.equal(new Set(m.relics.map(t=>t.alias)).size,12)
assert.equal(new Set(m.relics.map(t=>t.stat)).size,12)
assert.deepEqual(m.relics.map(r=>r.id),Array.from({length:12},(_,i)=>i))
{
 const old={...m.initial(),version:6,core:40,alloy:10,vault:Array.from({length:30},(_,id)=>({lv:id===29?5:0,rank:id===29?4:0,frag:1})),active:[29],fieldRelics:[29],focusRelic:29}
 const p=m.migrate(JSON.stringify(old))
 assert.equal(p.version,7)
 assert.deepEqual(p.legacyVault.vault[29],{lv:5,rank:4})
 assert.deepEqual(p.legacyVault.active,[29])
 assert.deepEqual(p.legacyVault.fieldRelics,[29])
 assert.equal(p.legacyVault.focusRelic,29)
 assert(!('fieldRelics' in p||'active' in p||'focusRelic' in p))
 assert.equal(p.alloy,40)
 assert.equal(p.core,40)
 assert.equal(p.relicTickets,0)
 assert.equal(m.totalOwned(p),0)
 assert.deepEqual(m.relicStats(p),{})
 const twice=reload(reload(p))
 assert.deepEqual(twice.legacyVault,p.legacyVault)
 assert.equal(twice.alloy,40)
 assert.equal(twice.core,40)
 assert.deepEqual(twice.vault,m.initial().vault)
 for(const invalid of [-1,.5,56,null])assert.throws(()=>reload({...p,vault:[{copies:invalid},...p.vault.slice(1)]}))
 for(const invalid of [-1,.3,661,null])assert.throws(()=>reload({...p,relicTickets:invalid}))
 assert.throws(()=>reload({...p,vault:p.vault.slice(1)}))
 assert.deepEqual(reload({...p,relicLog:[null,{at:1,ids:[12]}]}).relicLog,[])
}
{
 const s=m.initial()
 s.core=199
 assert(!m.redeem(s,'ticket-red-1'))
 assert(!m.drawRelics(s,1,accept))
 s.core=2200
 assert(m.redeem(s,'ticket-red-10'))
 assert(m.redeem(s,'ticket-red-1'))
 assert.equal(s.core,0)
 assert.equal(s.relicTickets,11)
 for(let i=0;i<2;i++)assert(m.redeem(s,'ticket-cash-10'))
 assert(m.redeem(s,'ticket-cash-1'))
 assert.equal(s.relicTickets,32)
 assert.equal(s.core+s.gold+s.alloy,0)
 assert.equal(reload(s).beta.history.length,5)
 assert.equal(s.beta.claims.length,0)
 const before=m.encode(s)
 for(const n of [0,-1,.5,2,9,11,33,NaN])assert(!m.drawRelics(s,n,accept))
 for(const invalid of [-1,1,Infinity,NaN])assert(!m.drawRelics(s,1,accept,()=>invalid))
 assert(!m.drawRelics(s,10,()=>{s.run.peak=77777;return false}))
 assert.throws(()=>m.drawRelics(s,10,()=>{throw Error('disk full')}),/disk full/)
 assert.equal(m.encode(s),before)
 assert(m.drawRelics(s,10,accept,()=>0))
 assert.equal(s.relicTickets,22)
 assert.equal(s.vault[0].copies,10)
 assert.equal(m.levelOf(s.vault[0].copies),4)
}
{
 const s=m.initial()
 for(let i=0;i<66;i++)assert(m.redeem(s,'ticket-cash-10'))
 assert.equal(m.ticketLimit(s),0)
 assert(!m.redeem(s,'ticket-cash-1'))
 for(const {id,stat,step} of m.relics){
  const start=['auto','sortie'].map(mode=>m.calc(s,0,mode)[stat]??0)
  for(let copies=1;copies<=55;copies++){
   const [got]=m.drawRelics(s,1,accept,()=>0)
   assert.equal(got.id,id)
   assert.equal(got.before,copies-1)
   const tier=totals.filter(n=>n<=copies).length
   assert.equal(got.level,tier)
   assert.equal(got.advanced,totals.includes(copies))
   const progress=m.progressOf(copies)
   assert.equal(progress.left,(totals[tier]??55)-copies)
   assert.equal(progress.need,tier===10?0:tier+1)
   for(const [i,mode] of ['auto','sortie'].entries())assert(Math.abs(m.calc(s,0,mode)[stat]-start[i]-tier*step)<1e-8,mode+' '+stat)
  }
  assert.equal(m.eligible(s).length,11-id)
  assert.equal(m.totalOwned(s),id+1)
 }
 assert.equal(m.unfilled(s),0)
 assert.equal(m.drawSize(s),0)
 assert(!m.drawRelics(s,1,accept))
 assert(!m.redeem(s,'ticket-cash-1'))
 assert.equal(s.relicTickets,0)
 assert.equal(s.relicLog.length,20)
 const next=reload(s)
 assert.deepEqual(next.relicLog,s.relicLog)
 assert.deepEqual(next.vault,s.vault)
 assert.deepEqual(next.beta.history,s.beta.history)
}
{
 const p=m.initial()
 p.vault[0].copies=54
 p.relicTickets=10
 assert.deepEqual(m.drawRelics(p,10,accept,()=>0).map(d=>d.id),[0,1,1,1,1,1,1,1,1,1])
 assert.equal(p.vault[0].copies,55)
 assert.equal(p.vault[1].copies,9)
 for(const v of p.vault)v.copies=55
 p.vault[9].copies=51
 assert.equal(m.drawSize(p),4)
 assert(!m.redeem(p,'ticket-cash-10'))
 for(let n=0;n<4;n++)assert(m.redeem(p,'ticket-cash-1'))
 assert(!m.redeem(p,'ticket-cash-1'))
 assert(!m.drawRelics(p,3,accept))
 assert.deepEqual(m.drawRelics(p,4,accept).map(r=>r.id),[9,9,9,9])
 assert.equal(m.unfilled(p),0)
 assert.equal(p.relicTickets,0)
}
console.log('12 relics, ten tiers, save migration, 660 pulls, both modes, rollback and last-batch limits passed')

const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(6000)
 const errors=[],writes=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(r.method())})
 const l=q=>p.locator(q),tap=q=>l(q).tap(),back=()=>tap('.menu-return')
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const fixture=async data=>{
  await p.evaluate(v=>localStorage.ag1=JSON.stringify(v),data)
  await p.reload()
  await l('.launch').waitFor()
 }
 const shot=name=>p.screenshot({path:'reports/'+name+'.png'})
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await p.getByRole('button',{name:'게스트로 시작',exact:true}).tap()
 await l('.launch').waitFor()
 await tapDock(p,4)
 assert.equal(await l('.display-piece[data-state=missing]').count(),12)
 assert.equal(await l('.display-piece .plate-effect').count(),12)
 assert.equal(await l('.archive-room [data-do],.relic-slot,.prepare-key').count(),0)
 assert.doesNotMatch(await l('.archive-foot').innerText(),/단계 달성/)
 await tap('[data-relic="9"]')
 assert.equal(await l('.specimen>small').innerText(),'따이홈피')
 assert.equal(await l('.tier-row').count(),10)
 assert.match(await l('[data-tier="10"]').innerText(),/55개/)
 await back()
 await tap('[data-status]')
 assert.equal(await l('.collection-line[data-state=missing]').count(),12)
 await back()
 await tap('[data-open-draw]')
 assert(await l('[data-draw="1"]').isDisabled())
 assert(await l('[data-draw="10"]').isDisabled())
 await tap('[data-odds]')
 assert.equal(await l('[data-chance]').count(),12)
 assert.match(await l('[data-chance="0"]').innerText(),/8\.33%/)
 await back()
 await tap('[data-shop]')
 assert(await l('[data-offer=ticket-red-1]').isDisabled())
 await tap('[data-offer=ticket-cash-10]')
 assert.match(await l('.ticket-order').innerText(),/실결제 0원/)
 await back()
 assert(await l('.ticket-account').isVisible())
 assert.equal((await saved()).relicTickets,0)
 await tap('[data-offer=ticket-cash-10]')
 await tap('[data-confirm]')
 assert.equal((await saved()).relicTickets,10)
 await tap('[data-to-draw]')
 await tap('[data-draw="10"]')
 await tap('[data-no]')
 assert.equal((await saved()).relicTickets,10)
 await tap('[data-draw="10"]')
 await tap('[data-yes]')
 assert.equal(await l('.prize-grid [data-prize]').count(),10)
 const after=await saved()
 assert.equal(after.relicTickets,0)
 assert.equal(after.vault.reduce((n,r)=>n+r.copies,0),10)
 assert.deepEqual(after.relicLog[0].ids,await l('[data-prize]').evaluateAll(a=>a.map(e=>Number(e.dataset.prize))))
 await tap('[data-dismiss]')
 await tap('[data-log]')
 assert.equal(await l('.draw-record').count(),1)
 await back()
 for(const selector of ['.ticket-shop','.draw-actions','.showcase','.launch']){
  await back();await l(selector).waitFor()
 }
 await p.reload();await l('.launch').waitFor()
 assert.deepEqual((await saved()).vault,after.vault)
 assert.deepEqual((await saved()).relicLog,after.relicLog)
 const data=m.initial()
 data.vault=[0,...totals,54].map(copies=>({copies}))
 data.relicTickets=10
 await fixture(data)
 await tapDock(p,4)
 await p.evaluate(()=>document.fonts.ready)
 assert.equal(await l('.display-piece[data-state=max]').count(),1)
 for(let tier=1;tier<=10;tier++){
  const cell=l('[data-relic="'+tier+'"]')
  assert.equal((await cell.locator('.relic-stars').textContent()).length,5)
  assert.equal((await cell.locator('.red-stars').allTextContents()).join('').length,Math.max(0,tier-5))
  assert.equal((await cell.locator('.gold-stars').textContent()).length,tier>5?10-tier:tier)
  assert.equal(await cell.locator('.plate-effect').innerText(),m.effectText(tier,tier))
  if(tier>5)assert.equal(await cell.locator('.red-stars').evaluate(e=>getComputedStyle(e).color),'rgb(255, 65, 86)')
 }
 for(const [width,height,bottom] of [[320,480,0],[320,568,0],[340,600,16],[360,740,20],[390,844,34],[430,932,34],[1280,720,0]]){
  await p.setViewportSize({width,height})
  await p.evaluate(async b=>{
   document.querySelector('main').style.setProperty('--bottom',b+'px')
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   await Promise.allSettled(document.querySelector('.menu-return').getAnimations().map(a=>a.finished))
  },bottom)
  const issues=await p.evaluate(()=>{
   const q=s=>document.querySelector(s),box=s=>q(s).getBoundingClientRect()
   const a=box('[data-open-draw]'),b=box('.menu-return')
   const out=[]
   if(a.right>=b.left||Math.abs(a.y-b.y)>1||a.height<44||b.height<44)out.push('footer '+[a.right,b.left,a.y,b.y,a.height,b.height])
   for(const el of document.querySelectorAll('.display-piece,.nameplate b,.plate-effect,.showcase')){
    if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)out.push(el.className+' '+el.innerText)
   }
   return out
  })
  assert.deepEqual(issues,[],width+' '+issues)
  await tap('[data-status]')
  const rows=l('.collection-line')
  assert.equal(await rows.count(),12)
  assert.equal(await l('.collection-line[data-state=max]').count(),1)
  assert.equal(await l('.collection-line[data-state=missing]').count(),1)
  const list=l('.collection-status .archive-scroll')
  assert(await list.evaluate(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1),width+' status should fit')
  const status=await l('.collection-status').boundingBox(),arrow=await l('.menu-return').boundingBox()
  assert(status.y+status.height<=arrow.y+1,width+' return key must stay clear')
  for(const [i,row] of (await rows.all()).entries()){
   const copies=data.vault[i].copies,stat=m.progressOf(copies)
   assert.equal(await row.locator('.owned-copies').innerText(),copies+'개')
   assert.equal(await row.locator('.copy-gauge strong').innerText(),stat.maxed?'완성':stat.left+'개 더')
   assert.equal(await row.locator('progress').getAttribute('max'),String(stat.maxed?1:stat.need))
   assert.equal(await row.locator('progress').getAttribute('value'),String(stat.maxed?1:stat.filled))
  }
  await back()
  if(width<400)await shot('relic-cabinet-'+width)
 }
 await p.setViewportSize({width:320,height:568})
 await tap('[data-relic="10"]')
 assert.match(await l('.specimen-bonus').innerText(),/피해 감소/)
 await back()
 await tap('[data-open-draw]')
 await tap('[data-odds]')
 assert.match(await l('[data-chance="10"]').innerText(),/제외/)
 assert.match(await l('[data-chance="0"]').innerText(),/9\.09%/)
 await back()
 await tap('[data-draw="10"]')
 await back()
 assert.equal((await saved()).relicTickets,10)
 await tap('[data-draw="10"]')
 await tap('[data-yes]')
 assert.equal(await l('.prize-grid [data-prize="10"]').count(),0)
 assert.equal((await saved()).relicTickets,0)
 await shot('relic-rewards')
 const tail=m.initial()
 for(const v of tail.vault)v.copies=55
 tail.vault[5].copies=52
 tail.relicTickets=3
 await fixture(tail)
 await tapDock(p,6)
 await tap('[data-draw="3"]')
 await tap('[data-yes]')
 assert.deepEqual((await saved()).relicLog[0].ids,[5,5,5])
 assert.equal(await l('.prize-grid .red-stars').last().textContent(),'★★★★★')
 await back()
 assert.equal(await l('[data-draw]').count(),0)
 await tap('[data-shop]')
 assert.equal(await l('.ticket-stock [data-offer]:enabled,.ticket-shop [data-offer]:enabled').count(),0)
 await back()
 await tap('[data-all-complete]')
 assert.equal(await l('.display-piece[data-state=max]').count(),12)
 // A quota error must not charge tickets or red diamonds. Retrying a
 // failed action once must produce just one receipt and one reward.
 const wallet=m.initial()
 wallet.core=200;wallet.relicTickets=1
 await fixture(wallet)
 const failNextSave=()=>p.evaluate(()=>{
  const write=Storage.prototype.setItem
  Storage.prototype.setItem=function(key,value){
   if(key==='ag1'){
    Storage.prototype.setItem=write
    throw new DOMException('Test quota','QuotaExceededError')
   }
   return write.call(this,key,value)
  }
 })
 await tapDock(p,6)
 await failNextSave()
 await tap('[data-draw="1"]')
 assert.match(await l('.draw-bottom [role=status]').innerText(),/사용되지 않았어요/)
 assert.equal((await saved()).relicTickets,1)
 assert.equal((await saved()).relicLog.length,0)
 await tap('[data-shop]')
 await tap('[data-offer=ticket-red-1]')
 await failNextSave()
 await tap('[data-confirm]')
 assert.equal((await saved()).core,200)
 assert.equal((await saved()).beta.history.length,0)
 await tap('[data-offer=ticket-red-1]')
 await tap('[data-confirm]')
 await tap('[data-to-draw]')
 await tap('[data-draw="1"]')
 const retry=await saved()
 assert.deepEqual([retry.core,retry.relicTickets,retry.relicLog.length,retry.beta.history.length],[0,1,1,1])
 assert.deepEqual(errors,[])
 assert.deepEqual(writes,[])
 console.log('Relic showcase, shop, back stack, ticket draw, odds, results, reload and mobile viewports passed')
}finally{await b.close()}
