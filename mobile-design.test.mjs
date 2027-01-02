import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {tapDock} from './test-nav.mjs'

const recipes=JSON.parse(readFileSync('src/data/evolutions.json','utf8'))
const sizes=[[320,568],[390,844],[430,932]]
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'})
 p.setDefaultTimeout(6000)
 const q=s=>p.locator(s)
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 const size=async(w,h)=>{await p.setViewportSize({width:w,height:h});await settle()}
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await tap('게스트로 시작')
 await q('.launch').waitFor()
 await p.evaluate(()=>{localStorage.ag1=JSON.stringify({
  gold:23400,alloy:540,core:150,lesson:'done',best:125,seconds:370,run:{pilot:0,best:750,cleared:46},
  bag:Array.from({length:82},(_,id)=>({id,uid:id+1,rank:id%9,lv:45,lock:false})),
  load:[1,7,13,19,25,31,37,43],next:83
 })})
 await p.reload();await q('.launch').waitFor()
 await p.evaluate(async()=>{
  await document.fonts.ready
  window.glints=0
  new MutationObserver(m=>{for(const r of m)for(const n of r.addedNodes)if(n.classList?.contains('tap-glint'))window.glints++}).observe(document.body,{childList:true,subtree:true})
 })
 await tap('설정')
 await p.waitForFunction(()=>window.glints===1&&!document.querySelector('.tap-glint'))
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForFunction(()=>document.documentElement.dataset.rushMotion==='quiet')
 await tap('배경음 끄기')
 assert.equal(await q('[data-sound=all]').getAttribute('aria-pressed'),'mixed')
 assert.equal(await p.evaluate(()=>window.glints),1)
 await tap('배경음 켜기')
 for(const wh of sizes){
  await size(...wh)
  assert(await p.evaluate(()=>{
   const box=s=>document.querySelector(s).getBoundingClientRect()
   const help=box('.help-key'),back=box('.lobby-back')
   return box('.preferences header').bottom<=box('.preferences .profile').top&&help.right<=back.left&&
    help.height>=43.8&&box('.sound-controls').bottom<=box('.effect-option').top
  }),'Settings overlap at '+wh)
 }
 await q('.lobby-back').tap()
 await tap('전투 도감')
 await tap('무기')
 const names=async()=>q('.route-notes b').allTextContents()
 const expected=recipes.map(r=>r.name).sort()
 const pairs=JSON.parse(readFileSync('src/data/activeFusions.json','utf8'))
 assert.deepEqual((await names()).sort(),[...expected,...pairs.map(r=>r.name)].sort())
 await tap('패시브')
 assert.deepEqual((await names()).sort(),expected)
 assert.equal(await q('.route-book:has(.route-notes>div:nth-child(8))').count(),6)
 await q('.lobby-back').tap()
 await tap('스테이지 맵')
 let pins=0
 for(const wh of sizes){
  await size(...wh)
  const sectors=new Set()
  for(let i=0;i<10;i++){
   await q('.map-title select').selectOption(String(i))
   const r=await q('.stage-map').evaluate(d=>{
    const trail=d.querySelector('.trail'),safe=trail.getBoundingClientRect(),region=getComputedStyle(trail)
    const nodes=[...d.querySelectorAll('[data-node]')]
    return {
     district:region.getPropertyValue('--sector-x')+'/'+region.getPropertyValue('--sector-y'),
     fit:d.querySelector('.frontier').getBoundingClientRect().bottom<=d.getBoundingClientRect().bottom+1,
     n:nodes.length,bad:nodes.filter(e=>{
      const a=e.getBoundingClientRect()
      const mark=e.querySelector('.boss-pin')?.getBoundingClientRect()||a
      return mark.top<safe.top-1||mark.right>safe.right+1||a.bottom>safe.bottom+1||
       !e.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2))
     }).map(e=>e.dataset.node)
    }
   })
   sectors.add(r.district);assert(r.fit);assert.equal(r.n,30);assert.deepEqual(r.bad,[],wh+' district '+i)
   pins+=r.n
  }
  assert.equal(sectors.size,10)
 }
 await tap('닫기')
 await tapDock(p,1)
 let labels=0
 for(const wh of sizes){
  await size(...wh)
  const result=await q('.gear-pic .gear-grade').evaluateAll(tags=>{
   let gap=100
   for(const tag of tags){
    const box=e=>e.getBoundingClientRect(),g=box(tag),set=box(tag.previousElementSibling),level=box(tag.nextElementSibling)
    if(g.width<=0||g.height<=0)return {gap:-10,count:0}
    gap=Math.min(gap,g.left-set.right,level.left-g.right,box(tag.parentElement).right-level.right)
   }
   return {gap,count:tags.length}
  })
  assert(result.count>=82&&result.gap>=-.1,wh+' '+JSON.stringify(result))
  labels+=result.count
 }
 await q('.lobby-back').tap()
 await tapDock(p,0)
 for(const wh of sizes){
  await size(...wh)
  assert(await q('.claim-tray').evaluate(tray=>{
   const b=tray.querySelector('[data-all]'),r=b.getBoundingClientRect()
   return r.bottom<=innerHeight&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))&&
    tray.querySelector('.claim-summary').getBoundingClientRect().right<r.left+1
  }))
 }
 await q('.lobby-back').tap()
 await tapDock(p,2)
 await q('.pauseBtn').waitFor()
 for(const wh of sizes){
  await size(...wh)
  assert(await p.evaluate(()=>{
   const box=s=>document.querySelector(s).getBoundingClientRect(),hp=box('.hud-status')
   const pause=box('.pauseBtn'),t=box('.hud-clock')
   return box('.hud-bars').top>=hp.top-1&&hp.right<t.left&&t.right<box('.hud-score').left&&
    box('.hud-score').right<pause.left&&pause.height>=43.8&&pause.width>=43.8&&
    box('.hud-zone').bottom<=box('.hud-items').top
  }),'Combat controls at '+wh)
 }
 await tap('일시 정지')
 await tap('정산 후 종료')
 await q('.sortie-report[data-outcome=return]').waitFor()
 assert.deepEqual(errors,[])
 console.log('Touch feedback, settings, all '+expected.length+' recipe pairs both ways, '+pins+' map targets, '+labels+' grade labels, rewards and combat passed')
}finally{await b.close()}
