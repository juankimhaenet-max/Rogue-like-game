import {tapDock} from './test-nav.mjs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'

const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('dialog',async d=>{errors.push(d.message());await d.dismiss()})
 p.setDefaultTimeout(7000)
 const url=process.env.URL||pathToFileURL('Afterglow.html').href
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const data=name=>JSON.parse(readFileSync(new URL('./src/data/'+name+'.json',import.meta.url),'utf8'))
 const now=new Date('2026-12-29T08:30:00Z')
 await p.clock.install({time:now})
 await p.clock.pauseAt(new Date(+now+1000))
 const step=ms=>p.clock.runFor(ms)
 const tab=i=>tapDock(p,i)
 const fixture=async s=>{
  await p.evaluate(v=>localStorage.ag1=JSON.stringify(v),s)
  await p.reload()
  await p.locator('.launch').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  await step(190)
 }
 const award=p.locator('.rush-award')
 const checkAward=async (key,label)=>{
  assert.equal(await award.count(),1,key)
  const report=await award.evaluate(root=>{
   const banner=root.querySelector('.rush-banner').getBoundingClientRect()
   const bounds=root.getBoundingClientRect()
   const bit=root.querySelector('.rush-bit')
   return {name:root.dataset.award,text:root.innerText,count:root.querySelectorAll('.rush-bit').length,
    fits:banner.x>=bounds.x&&banner.right<=bounds.right&&banner.y>=bounds.y&&banner.bottom<=bounds.bottom,
    ignored:root.ariaHidden,fill:getComputedStyle(bit).backgroundImage,hit:getComputedStyle(bit).pointerEvents}
  })
  assert.equal(report.name,key)
  assert.match(report.text,label)
  assert.ok(report.count>=8&&report.count<=24&&report.fits,JSON.stringify(report))
  assert.equal(report.ignored,'true')
  assert.equal(report.hit,'none')
  assert.equal(report.fill,'none')
 }
 await p.goto(url)
 await tap('게스트로 시작')
 await p.locator('.launch').waitFor()
 await p.evaluate(()=>document.fonts.ready)
 for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[1280,720]]){
  await p.setViewportSize({width,height})
  await step(176)
  const ok=await p.evaluate(()=>{
   const city=document.querySelector('.city-run'),rect=q=>city.querySelector(q).getBoundingClientRect()
   const record=rect('[data-action=story]'),rank=rect('.reserved-rank'),route=document.querySelector('.home .route').getBoundingClientRect(),pilot=rect('.pilot-talk')
   const hit=(r,q)=>document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest(q)
   return !city.querySelector('.nameplate,.growth-key')&&record.width>=44&&record.height>=44&&
    record.x===rank.x&&record.width===rank.width&&record.height===rank.height&&
    record.bottom+6<=route.top&&record.top>rank.bottom&&!!hit(record,'[data-action=story]')&&
    !!hit(rank,'.reserved-rank')&&!!hit(pilot,'.pilot-talk')
  })
  assert.ok(ok,'lobby controls '+width+'x'+height)
 }
 await p.setViewportSize({width:320,height:568})
 await step(130)
 await tap('작전 기록')
 await tap('닫기')
 const sample={gold:18000,alloy:250,run:{best:14,cleared:12},best:120,seconds:12000,runs:1}
 await fixture(sample)
 await tap('설정')
 assert.equal(await p.locator('.help-key i').innerText(),'?')
 await tap('가이드')
 const guide=p.locator('dialog.growth-guide')
 assert.equal(await guide.getAttribute('data-page'),'growth')
 await tap('전원 차단 방법')
 assert.equal(await guide.locator('.station-tip').count(),10)
 await tap('스킬 진화')
 assert.equal(await guide.locator('.guide-example .ability').count(),6)
 assert.ok(await guide.evaluate(d=>{
  const body=d.querySelector('.guide-body')
  body.scrollTop=body.scrollHeight
  return body.scrollTop>0&&body.scrollWidth<=body.clientWidth+1&&
   d.querySelector('nav').getBoundingClientRect().top>0&&d.querySelector('.brief-launch').getBoundingClientRect().bottom<=innerHeight
 }))
 await tap('진화 도감 열기')
 await step(240)
 const evolutions=await p.locator('.combat-book .combo-emblem').evaluateAll(nodes=>nodes.map(n=>n.dataset.glyph))
 const start=data('skills').length+data('fieldSkills').length
 const common=data('sharedSkills').flatMap((d,i)=>[d.b,d.alternate.b,start+d.link.target].map(b=>({a:start+i,b})))
 const expected=[...data('combos'),...data('fieldCombos'),...common].map(c=>'pair-'+c.a+'-'+c.b)
 assert.deepEqual(evolutions.sort(),expected.sort())
 await tap('스킬 도감')
 const all=await p.locator('button[data-inspect] .skill-mark').evaluateAll(nodes=>nodes.map(n=>n.dataset.glyph))
 assert.equal(new Set(all).size,65)
 await p.locator('[data-inspect="11"]').tap()
 const inspector=p.locator('.skill-inspector')
 assert.equal(await inspector.locator('.inspect-levels div').count(),3)
 await inspector.getByRole('button',{name:'강제 로그아웃 목표 고정'}).tap()
 assert.equal((await saved()).evolutionLog.pins[0],'40+11')
 assert.equal(await inspector.locator('[aria-pressed=true]').count(),1)
 await tap('창 닫기')
 await tap('로비')
 await tap('설정')
 await tap('가이드')
 await tap('스킬 진화')
 assert.match(await guide.innerText(),/내가 고정한 조합/)
 assert.match(await guide.innerText(),/강제 로그아웃/)
 await tap('닫기')
 await tap('로비')
 await tab(3)
 const advance=p.locator('.move-level')
 await advance.tap()
 await advance.tap()
 await checkAward('auto-unlock',/복붙 연타/)
 await tap('뒤로가기')
 await step(70)
 assert.equal(await award.count(),0)
 await tab(0)
 const unpaid=await saved()
 // Identical loot in both runs, since discovering a new model can grant an extra achievement.
 const seedBoxes=()=>p.evaluate(()=>{
  let seed=125
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 })
 await seedBoxes()
 await p.locator('[data-all]').evaluate(b=>{b.click();b.click()})
 await checkAward('claim',/업적 일괄 수령/)
 const collected=await saved()
 await p.locator('[data-all]').evaluate(b=>b.click())
 const after=await saved()
 for(const k of ['gold','core','alloy','next'])assert.equal(after[k],collected[k])
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.locator('html[data-rush-motion=quiet]').waitFor()
 await step(100)
 assert.ok(!await award.isVisible())
 await fixture(unpaid)
 await tab(0)
 await seedBoxes()
 await p.locator('[data-all]').tap()
 assert.equal(await award.count(),0)
 const quiet=await saved()
 for(const k of ['gold','core','alloy','next','bag','goals'])assert.deepEqual(quiet[k],collected[k])
 assert.ok(quiet.gold>unpaid.gold)
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.locator('html[data-rush-motion=full]').waitFor()

 // Start benchmark mode from an empty guest fixture, isolated from the above save.
 await p.evaluate(()=>localStorage.removeItem('ag1'))
 await p.goto(url+'?bench')
 await p.waitForFunction(()=>!!window.benchmark,null,{polling:90})
 await p.evaluate(()=>{
  const g=window.testRun=window.benchmark(0,false)
  g.evolutions.clear();g.levels.fill(0);g.levels[0]=1
  g.t=4;g.auto=false;g.circuit.profile.seconds=12000;g.circuit.profile.run.best=30;g.discovery=undefined
 })
 await step(260)
 const offset=data('weapons').length+data('passives').length+data('fieldWeapons').length
 await p.evaluate(offset=>{
  const g=window.testRun
  g.circuit.take(40,true);g.circuit.take(40,true)
  g.choices=[11,9,2,16].map(i=>i+offset);g.relayCount=1
 },offset)
 await step(250)
 const choice=p.locator('.pick').first()
 assert.equal(await p.locator('.pick').count(),4)
 assert.match(await choice.innerText(),/지금 진화/)
 assert.equal(await choice.locator('.fusion-line[data-ready="true"] .skill-mark').count(),2)
 await choice.tap()
 await step(180)
 await checkAward('fusion',/첫 진화!\s*강제 로그아웃/)
 assert.equal(await p.locator('#hud h3[data-type=evolve]').isVisible(),false)
 assert.equal(await p.evaluate(()=>testRun.circuit.evo.size),1)
 await step(1820)
 assert.equal(await award.count(),0)
 assert.ok(await p.locator('#hud h3[data-type=evolve]').isVisible())
 await p.evaluate(()=>{testRun.auto=true;testRun.spawn(9);testRun.enemies.at(-1).hp=-1})
 await step(160)
 await checkAward('boss',/보스 격파/)
 await step(1650)
 await p.evaluate(()=>{testRun.won=true})
 await step(160)
 await checkAward('win',/첫 승리 달성/)
 assert.deepEqual(errors,[])
 console.log('Pass: lobby hit targets, guide, 49 skills, 27 recipes, goal, unlock, claims, reduced motion, in-battle evolution, boss and settlement')
}finally{await browser.close()}
