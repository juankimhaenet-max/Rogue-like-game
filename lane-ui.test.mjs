import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6500)
 const now=new Date('2026-12-29T07:30:00Z')
 await p.clock.install({time:now})
 await p.clock.pauseAt(new Date(+now+1000))
 await p.goto(process.env.URL||pathToFileURL('Afterglow.html').href)
 await p.getByRole('button',{name:'게스트로 시작',exact:true}).tap()
 const city=p.locator('.city-run'),actor=city.locator('.pilot-unit')
 const label=city.locator('.pilot-skill')
 const advance=ms=>p.clock.runFor(ms)
 const stage=async(pilot,cleared=4,weapon=-1,xp=0,rush=0)=>{
  await p.locator('.launch').waitFor()
  await p.evaluate(({pilot,cleared,weapon,xp,rush})=>{
   localStorage.ag1=JSON.stringify({characters:['키온','틴트','리프'],run:{pilot,cleared,best:cleared,weapon,xp,rush}})
  },{pilot,cleared,weapon,xp,rush})
  await p.reload()
  await p.locator('.launch').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  await advance(130)
  assert.equal(await actor.getAttribute('data-motion'),'run')
  assert(!await label.isVisible(),'no signature on approach')
 }
 const advanceToImpact=async()=>{
  let wind=false
  for(let i=0;i<45;i++){
   await advance(32)
   const m=await actor.getAttribute('data-motion')
   if(m==='windup')wind=true
   if(m==='strike'){assert(wind,'missing anticipation before contact');return}
  }
  assert.fail('no swing at contact')
 }
 const ink=async selector=>city.locator(selector).evaluate(el=>{
  const {data}=el.getContext('2d').getImageData(0,0,el.width,el.height)
  let count=0
  for(let i=3;i<data.length;i+=16)if(data[i]>40)count++
  return count
 })
 const overlap=(a,b)=>a&&b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y
 const names=['퇴근 엔터','삼색 스윙','별빛 코드']
 for(const [h,width,height] of [[0,320,568],[1,390,844],[2,430,932]]){
  await p.setViewportSize({width,height})
  await stage(h)
  if(h===0){
   // The test clock advances rAF by 16 ms. Discarding the remainder on paint
   // would only render 12 positions in this 384 ms stretch of uninterrupted running.
   await actor.evaluate(el=>{
    const xs=new Set()
    const observer=new MutationObserver(()=>xs.add(el.style.left))
    observer.observe(el,{attributes:true,attributeFilter:['style']})
    window.sampleSteps=()=>{observer.disconnect();return xs.size}
   })
   await advance(384)
   assert(await p.evaluate(()=>window.sampleSteps())>=20,'lost every other running frame')
  }
  await advanceToImpact()
  assert(await label.isVisible(),'the active special must be identifiable separately from the boss attack')
  assert((await label.innerText()).includes(names[h]))
  const box=await label.boundingBox(),street=await city.boundingBox()
  assert(box.x>=street.x&&box.x+box.width<=street.x+street.width+.5,'skill label enters outside the street')
  for(const side of ['header .map-open','.history-key[data-action="story"]','.reserved-rank','.field-guide','.lane-skill','.unit b']){
   assert(!overlap(box,await city.locator(side).boundingBox()),side+' covers special')
  }
  assert(!overlap(box,await p.locator('.home .route').boundingBox()),'progress row covers special')
  if(h===0){
   const hero=await actor.boundingBox(),foe=await city.locator('.foe').boundingBox()
   assert(foe.x+foe.width/2-(hero.x+hero.width/2)>hero.height*.85,'melee contact covers the face')
  }
  assert(await ink('.runner')>500)
  assert(await ink('.battle-layer')>80,'no impact or damage feedback')
  assert(await ink('.lane-trails')>100,'missing effect behind the combatants')
  const first=await actor.locator('canvas').evaluate(el=>el.toDataURL())
  await advance(125)
  assert.notEqual(await actor.locator('canvas').evaluate(el=>el.toDataURL()),first,'frozen follow-through')
  await advance(920)
  assert(!await label.isVisible(),'ordinary swings must not re-announce the burst')
 }
 // Fast kill on the first wave must not cut off the strike when the next mob approaches.
 await stage(0,0)
 await advanceToImpact()
 await advance(76)
 assert.equal(await actor.getAttribute('data-motion'),'strike')
 await advance(480)
 assert.equal(await ink('.lane-trails'),0,'expired attack trails must be cleared')
 await p.setViewportSize({width:390,height:844})
 for(const weapon of [3,5]){
  await stage(1,0,weapon)
  await advanceToImpact()
  await advance(352)
  const sky=await city.locator('.battle-layer').evaluate(el=>{
   const {data}=el.getContext('2d').getImageData(0,0,el.width,Math.round(el.height*.23))
   return data.some((v,i)=>i%4===3&&v>8)
  })
  assert(!sky,'area attacks must leave the stage controls clear')
  assert(await ink('.lane-trails')>80,'a pending area attack must still mark the ground')
 }
 // A single attack can clear the whole boss encounter. Still show that hit
 // on the frame the sector advances, then release the next running pose.
 await stage(0,4,-1,100000000)
 for(let i=0;i<44&&await city.locator('header small').innerText()==='이지 1-5';i++)await advance(32)
 assert.match(await city.locator('header small').innerText(),/1-6/)
 assert.equal(await actor.getAttribute('data-motion'),'strike','boss clear discarded the killing blow')
 assert(await ink('.lane-trails')>100)
 await advance(300)
 assert.equal(await actor.getAttribute('data-motion'),'run')
 assert.equal(await ink('.lane-trails'),0)
 await p.emulateMedia({reducedMotion:'reduce'})
 await stage(2,4,1)
 await advanceToImpact()
 assert((await label.innerText()).includes(names[2]),'a borrowed brush cannot replace the guitarist’s burst')
 assert(await ink('.battle-layer')>50,'reduced motion should retain hit feedback')
 await advance(1400)
 assert(!await label.isVisible())
 // A charged boss advances attacks at 3x, while the player's countdown
 // advances once per active second and pauses with the settings screen.
 await stage(0,29,-1,0,120)
 const clock=()=>p.locator('.home .route>div:first-child span').innerText()
 assert.match(await clock(),/보스 45초/)
 assert.match(await p.locator('.supply-open').textContent(),/가속 ×3/)
 await advance(2050)
 assert.match(await clock(),/보스 43초/)
 await p.getByRole('button',{name:'설정',exact:true}).tap()
 await advance(2100)
 await p.getByRole('button',{name:'돌아가기',exact:true}).tap()
 await advance(70)
 assert.match(await clock(),/보스 43초/)
 await advance(1000)
 assert.match(await clock(),/보스 42초/)
 assert.deepEqual(errors,[])
 console.log('Lane motion, effect layers, burst labels, quick kills and reduced motion passed')
}finally{await browser.close()}
