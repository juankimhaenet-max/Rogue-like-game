import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync,mkdirSync} from 'node:fs'
const read=name=>JSON.parse(readFileSync('src/data/'+name+'.json','utf8'))
const base=read('bossSkills'),extra=read('bossDuels'),mastery=read('bossMastery')
const browser=await chromium.launch({channel:'chrome'})
const url=new URL(process.env.URL||pathToFileURL('Afterglow.html'))
url.searchParams.set('bench','1')
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[],steps=ms=>p.clock.runFor(ms),q=s=>p.locator(s)
 const now=new Date('2027-01-01T11:00:00Z')
 const report='reports/duel-mobile/'
 const screenshot=async name=>{
  if(!process.env.SHOTS)return
  await p.screenshot({path:report+name+'.png',animations:'disabled'})
 }
 mkdirSync(report,{recursive:true})
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>errors.push(e.message))
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
 await p.goto(url.href);await p.waitForFunction(()=>window.benchmark)
 await p.evaluate(()=>document.fonts.ready)
 await p.evaluate(()=>{
  const g=window.probe=window.benchmark(0,true)
  g.auto=false;g.evolutions.clear()
  g.seek(29.945);g.kills=2999
 })
 await steps(240)
 assert.equal(await q('.hud-clock b').textContent(),'1마리')
 await steps(1100)
 assert(await p.evaluate(()=>window.probe.t>300&&!window.probe.duel))
 await p.evaluate(()=>{window.probe.kills=3000})
 await steps(210)
 assert.equal(await q('.hud-clock b').textContent(),'03:00')
 assert(await p.evaluate(()=>window.probe.duel.started>300&&window.probe.timeLimit-window.probe.duel.started===180))
 await screenshot('00-clock')
 const fit=async name=>{
  const bad=await p.evaluate(()=>{
   const bad=[]
   const els=document.querySelectorAll('.hud-clock,.hud-boss,.cast-label,.hud-zone,.grid-guide strong,.grid-guide b')
   for(const el of els){
    const box=el.getBoundingClientRect()
    if(box.x<-.5||box.y<-.5||box.right>innerWidth+1||box.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2)bad.push([el.className,el.textContent])
   }
   const r=q=>document.querySelector(q)?.getBoundingClientRect()
   if(r('.hud-zone').bottom>r('.hud-items').top+1)bad.push('overlap deck')
   if(r('#hud h3:not(:empty)')?.top<Math.max(r('.hud-boss').bottom,r('.cast-label')?.bottom||0)-1)bad.push('overlap notification')
   if(r('.cast-label')?.top<r('.hud-boss').bottom-1)bad.push('overlap HP')
   return bad
  })
  assert.deepEqual(bad,[],name+' '+JSON.stringify(bad))
 }
 let total=0
 for(let c=0;c<10;c++){
  const [width,height]=[[320,568],[360,640],[390,844],[430,932]][c%4]
  await p.setViewportSize({width,height})
  await steps(90)
  await p.evaluate(c=>{
   const g=window.probe,s=g.circuit.profile
   Object.assign(s.run,{cleared:30*c+29,best:1200+30*c+29,difficulty:4})
   const sample=new g.constructor(s.up,()=>{},0,0,s)
   g.mission=sample.mission;g.arena=sample.arena;g.finalRules=sample.finalRules
  },c)
  const moves=[...base[c],...extra[c].moves,...mastery[c]]
  for(const [slot,skill] of moves.entries()){
   await p.evaluate(slot=>{
    const g=window.probe
    g.seek(30);g.wave()
    g.boss.guardian.tick(g.boss,g,{x:0,y:0},g.t,true,()=>{},()=>{},slot)
   },slot)
   await steps(310)
   const card=q('.hud-warning .cast-label')
   assert.equal(await card.getAttribute('data-skill'),skill.id)
   assert.equal(await card.getAttribute('data-phase'),'wind')
   await fit(skill.id)
   if(slot===7)await screenshot('agi-'+(c+1))
   if(slot===1&&c===0){
    await p.evaluate(()=>window.probe.msg('전역 보석 회수 · XP +10'))
    await steps(30);await fit('loot')
   }
   const wind=await p.evaluate(()=>{const g=window.probe,r=g.boss.guardian.cast;return r.wind+r.started-g.t})
   await steps(Math.ceil(wind*1000)+152)
   assert.equal(await card.getAttribute('data-phase'),'active')
   total++
  }
  await p.evaluate(()=>{
   const g=window.probe;g.seek(30);g.wave()
   g.duel.next=g.t
  })
  await steps(300)
  assert((await q('.hud-zone').innerText()).includes(extra[c].name))
  await fit('break '+c);await screenshot('link-'+(c+1))
  if(!c){
   await q('.pauseBtn').tap();await steps(110)
   const clock=await p.evaluate(()=>window.probe.t)
   await steps(1200);assert.equal(await p.evaluate(()=>window.probe.t),clock)
   await p.getByRole('button',{name:'계속하기',exact:true}).tap()
   await steps(200)
   assert(await p.evaluate(()=>window.probe.t>300))
  }
  await p.evaluate(()=>{
   const g=window.probe
   for(let i=0;i<420&&g.duel.task;i++){
    const m=g.duel.task.marker,x=m.x-g.x,y=m.y-g.y
    if(Math.hypot(x,y)<8)g.tick(1/60,0,0)
    else g.tick(1/60,x,y)
   }
  })
  await steps(180)
  assert.match(await q('.hud-zone').innerText(),/약점 노출/)
  await fit('broken '+c)
  if(c===0)await screenshot('success')
 }
 for(const [width,height] of [[320,568],[390,844]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>{
   const g=window.probe
   g.seek(30);g.wave();g.duel.next=g.t
   g.tick(1/60,0,0);g.t=g.duel.task.leftAt
  })
  await steps(320)
  assert.equal(await q('.cast-label').getAttribute('data-skill'),'feedback')
  assert.match(await q('.hud-zone').innerText(),/붉은 띠/)
  await fit('feedback '+width);await screenshot('feedback-'+width)
  await q('.pauseBtn').tap();await steps(86)
  const time=await p.evaluate(()=>window.probe.t)
  await screenshot('pause-'+width)
  await q('.feedback-practice').tap();await steps(370)
  assert.equal(await q('.boss-practice').getAttribute('data-trial'),'feedback')
  assert.equal(await q('.trial-skills [aria-pressed=true]').textContent(),'서버 역류')
  assert(await q('.boss-practice').evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1))
  await screenshot('escape-'+width)
  await p.keyboard.down('ArrowDown');await steps(830);await p.keyboard.up('ArrowDown');await steps(500)
  assert.equal(await q('.trial-state').textContent(),'회피 성공')
  await p.getByRole('button',{name:'연습 닫기'}).tap();await steps(90)
  assert.equal(await p.evaluate(()=>window.probe.t),time)
  assert.equal(await q('main canvas').count(),1)
  await p.getByRole('button',{name:'계속하기',exact:true}).tap();await steps(92)
  assert(await p.evaluate(()=>window.probe.t>300&&window.probe.boss.guardian.cast.skill.id==='feedback'))
 }
 await p.evaluate(()=>{
  const g=window.probe;g.seek(30);g.wave();g.t=420
 })
 await steps(300)
 assert.match(await q('.hud-clock small').innerText(),/과열/)
 await fit('heat');await screenshot('heat')
 assert.deepEqual(errors,[])
 console.log('Battle · 3000 kills → 03:00,',total,'live warnings and strikes, 10 objectives with break and pause, heat at 120s')
}finally{await browser.close()}
