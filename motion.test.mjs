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

 const cues=()=>p.locator('main>.rush-cue').count()
 const room=p.locator('.cast-preview'),control=p.locator('.effect-option')
 const mode=async name=>p.locator('html[data-rush-motion="'+name+'"]').waitFor()
 const motion=()=>p.locator('main>.rush-cue').evaluateAll(els=>els.map(el=>[
  el.dataset.cue,el.textContent,getComputedStyle(el).pointerEvents,el.getAttribute('aria-hidden')
 ]))
 const bag=[{uid:1,id:0,rank:0,lv:0},{uid:2,id:1,rank:2,lv:2},{uid:3,id:6,rank:0,lv:0}].map(g=>({...g,fresh:false,lock:false}))
 const save={bag,load:[1,0,0,0,0,0,0,0],run:{cleared:12,best:13},best:120,seconds:326,runs:1,gold:1600}
 await fixture(save)
 await mode('full')
 assert.equal(await p.locator('.gate-track>div').count(),5)
 assert.equal(await p.locator('.gate-track>.passed').count(),2)
 assert.equal(await p.locator('.gate-track>.here').count(),1)
 const boost=p.locator('[data-stat="0"] button[data-count="1"]')
 await boost.evaluate(b=>{for(let i=0;i<5;i++)b.click()})
 assert.deepEqual(await motion(),[['boost','Lv.5','none','true']])
 assert.equal((await saved()).up[0],5)
 await tab(1)
 assert.equal(await cues(),0)
 await tap('자동 장착')
 assert.match((await motion())[0][1],/^전투력 \+/)
 assert.deepEqual((await saved()).load.slice(0,2),[2,3])
 await tap('전투 준비');await tab(0)
 assert.equal(await cues(),0)
 // Only a real gain may cause an award animation, including on rapid double taps.
 const before=await saved()
 await p.locator('[data-all]').evaluate(b=>{b.click();b.click()})
 const after=await saved()
 const labels=await p.locator('.gain-label').allTextContents()
 assert.deepEqual(labels,['gold','alloy','core','next'].filter(k=>after[k]>before[k]).map(k=>
  (k==='next'?'장비 +':'+')+(after[k]-before[k]).toLocaleString('ko-KR')))
 assert.equal(await cues(),1)
 assert.ok(labels.length>=3)
 await step(1100)
 assert.equal(await cues(),0)
 assert.equal(await p.locator('[data-all]').isDisabled(),true)
 await tap('전투 준비');await tap('설정');await control.tap();await mode('quiet')
 await p.reload();await p.locator('.launch').waitFor()
 await mode('quiet')
 await boost.tap()
 assert.equal((await saved()).up[0],6)
 assert.equal(await cues(),0)
 await tab(3)
 assert.ok(await room.isDisabled())
 await tap('전투 준비');await tap('설정');await control.tap()
 await mode('full')
 await p.emulateMedia({reducedMotion:'reduce'})
 await mode('quiet')
 assert.ok(await control.isDisabled())
 assert.match(await control.innerText(),/기기 설정/)
 await p.emulateMedia({reducedMotion:'no-preference'})
 await mode('full')
 assert.ok(await control.isEnabled())
 await tap('돌아가기')

 // All eighteen casts, including locked skills, paint a distinct strike
 // without spending anything or adding the preview skills to the crew.
 const ink=()=>room.locator('canvas').evaluate(c=>{
  const a=c.getContext('2d').getImageData(318,0,610,c.height).data
  let sum=0
  for(let k=3;k<a.length;k+=16)sum+=a[k]
  return sum
 })
 const names=new Set()
 for(const pilot of [0,1,2]){
  await fixture({characters:['키온','틴트','리프'],run:{pilot,best:30,cleared:22},gold:900,alloy:20})
  await tab(3);await step(200)
  assert.ok(await room.evaluate(el=>getComputedStyle(el).backgroundImage.includes('url(')))
  for(let i=0;i<6;i++){
   await p.locator('.move-cell[data-slot="'+i+'"]').tap()
   names.add(await room.getAttribute('aria-label'))
   const rest=await ink()
   await step(i?760:700)
   assert.notEqual(await ink(),rest,'empty animation '+pilot+'/'+i)
  }
  await room.tap()
  await step(610)
  assert.equal((await saved()).alloy,20)
  assert.ok(await p.locator('.move-cell.sealed').count())
  if(pilot===2){
   await p.emulateMedia({reducedMotion:'reduce'});await mode('quiet')
   assert.ok(await room.isDisabled())
   const still=await ink();await step(380)
   assert.equal(await ink(),still)
   await p.emulateMedia({reducedMotion:'no-preference'});await mode('full')
   assert.ok(await room.isEnabled())
  }
  await tap('전투 준비');await step(130)
  assert.equal(await room.count(),0)
 }
 assert.equal(names.size,18)

 // Exercise the built-in isolated battle sandbox, never the player's run.
 await p.keyboard.press('F2');await tab(2);await tap('보스');await p.keyboard.press('F2');await step(650)
 assert.ok(await p.locator('.hud-guardian svg').isVisible())
 const trail=p.locator('.hud-boss .life-track')
 assert.ok(await trail.locator('.damage-trail + progress').isVisible())
 const warning=await p.locator('.cast-label').boundingBox()
 const radio=await p.locator('#hud h3.opener').boundingBox()
 if(warning&&radio)assert.ok(warning.y+warning.height<=radio.y)
 await p.keyboard.press('F2');await tap('레벨업');await p.keyboard.press('F2');await step(170)
 const cards=p.locator('.pick')
 assert.ok(await cards.count())
 assert.ok(await cards.evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth+1)))
 await cards.first().tap()
 assert.equal(await p.locator('.pick-token').count(),1)
 await step(120)
 await tap('일시 정지')
 assert.equal(await cues(),0)
 assert.ok(await p.locator('.leave-sortie').isVisible())
 // A continuously regenerating player used to keep the damage trail full forever.
 const sandbox=new URL(url)
 sandbox.searchParams.set('bench','1')
 await p.goto(sandbox.href)
 await p.locator('.launch').waitFor()
 await p.evaluate(()=>{window.trial=window.benchmark(8,true)})
 await step(230)
 await p.evaluate(()=>{trial.hp=trial.max*.21})
 await step(120)
 const health=p.locator('.hud-status .health')
 const trailWidth=()=>health.evaluate(bar=>bar.previousElementSibling.getBoundingClientRect().width)
 assert.equal(await p.locator('.hud-status.critical').count(),1)
 assert.ok(await trailWidth()>0)
 const low=await health.evaluate(bar=>bar.value)
 await step(560);await p.waitForTimeout(480)
 assert.ok(await health.evaluate(bar=>bar.value)>low)
 assert.equal(await trailWidth(),0)
 await p.evaluate(()=>{trial.hp=trial.max*.8})
 await step(120)
 assert.equal(await p.locator('.hud-status.critical').count(),0)
 await p.emulateMedia({reducedMotion:'reduce'});await mode('quiet')
 await p.evaluate(()=>{trial.hp=trial.max*.16})
 await step(120)
 assert.equal(await trailWidth(),0)
 console.log('Motion, reward deltas, quiet mode, 18 live previews, combat and pause controls passed')
 assert.deepEqual(errors,[])
}finally{await b.close()}
