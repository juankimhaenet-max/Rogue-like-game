import {tapDock} from './test-nav.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const url=process.env.URL||pathToFileURL('Afterglow.html').href
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(7500)
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const shot=name=>p.screenshot({path:'reports/'+name+'.png'})
 const now=new Date('2026-12-29T08:30:00Z')
 await p.clock.install({time:now});await p.clock.pauseAt(new Date(+now+1000))
 const step=ms=>p.clock.runFor(ms),tab=i=>tapDock(p,i)
 const fixture=async s=>{await p.evaluate(v=>localStorage.ag1=JSON.stringify(v),s);await p.reload();await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(150)}
 await p.goto(url);await tap('게스트로 시작');await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(250);
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const press=async q=>{await p.locator(q).tap();await step(90)}

 const s=await state()
 assert.equal(await p.locator('.battle-strip>i.sealed').count(),5)
 await tab(3)
 assert.equal(await p.locator('.move-cell').count(),6)
 assert.equal(await p.locator('.move-cell.sealed').count(),5)
 await press('[data-slot="1"]')
 assert.match(await p.locator('.move-facts').innerText(),/대원 Lv.3.*1-5 돌파/)
 assert(await p.locator('.move-level').isDisabled())
 assert(await p.locator('.move-forge').isDisabled())
 assert.equal(await p.locator('.sr-train,select').count(),0)
 await shot('skill-lock')
 s.gold=9000;s.alloy=250;s.run.best=s.run.cleared=5
 s.run.research=Array(40).fill(25);delete s.armory
 await fixture(s)
 await tab(3)
 assert.match(await p.locator('.move-converted').innerText(),/100개/)
 await press('.move-converted')
 await press('.move-level');await press('.move-level')
 assert.equal(await p.locator('.move-cell.sealed').count(),4)
 assert.match(await p.locator('.move-facts').innerText(),/복붙 연타/)
 assert.match(await p.locator('.move-feedback').innerText(),/복붙 연타 해금/)
 assert.equal((await state()).gold,8955)
 await press('.move-forge')
 let v=await state()
 assert.equal(v.armory.parts,97)
 assert.deepEqual(v.armory.levels,[1,0,0])
 assert(!('research' in v.run||'trainingTarget' in v.run))
 await p.reload();await p.locator('.launch').waitFor()
 assert.equal(await p.locator('.battle-strip>i.sealed').count(),4)
 await tab(3)
 assert.equal(await p.locator('.move-converted').count(),0)
 assert.match(await p.locator('.forge-head').innerText(),/엔터 키보드.*\+1/)
 assert.equal((await state()).armory.parts,97)
 v.characters=['키온','틴트','리프']
 v.crew.forEach(c=>c.lv=20);v.run.best=180;v.run.cleared=179
 const names=new Set()
 for(let h=0;h<3;h++){
  v.run.pilot=h
  await fixture(v);await tab(3)
  assert.equal(await p.locator('.move-cell.sealed').count(),0)
  for(let i=0;i<6;i++){
   await press('[data-slot="'+i+'"]')
   const text=await p.locator('.move-facts b').innerText()
   assert(text&&!names.has(text))
   names.add(text)
  }
  assert.equal(await p.locator('.move-cell i svg').evaluateAll(els=>els.filter(el=>el.getBoundingClientRect().width>36).length),6)
  await shot('skill-kit-'+h)
 }
 assert.equal(names.size,18)
 const base=await state()
 base.bag=Array.from({length:8},(_,i)=>({id:i===7?2:0,uid:i+1,rank:i===7?4:0,lv:i===5?2:0,lock:i===6}))
 base.smith.levels[0]=2
 base.load[0]=1;base.presets=[[2],[],[]];base.next=9
 await fixture(base);await tab(3);await press('.to-gear')
 assert.equal(await p.locator('.salvage-row').count(),2)
 assert(await p.locator('[data-spares]').isDisabled())
 await p.locator('[data-split=rank]').selectOption('0')
 assert.match(await p.locator('[data-spares]').innerText(),/4개/)
 await press('[data-spares]')
 assert.match(await p.locator('.salvage-receipt').innerText(),/부품 \+4/)
 await press('[data-cancel]')
 assert.equal((await state()).bag.length,8)
 await press('[data-take]');await step(410);await press('[data-take]');await press('.smithy [data-close]')
 assert.equal((await state()).armory.parts,101)
 assert.equal((await state()).smith.scrolls[0],8)
 assert.equal((await state()).smith.levels[0],2)
 assert.deepEqual((await state()).bag.map(g=>g.uid),[1,2,7,8])
 await press('.move-forge')
 assert.deepEqual((await state()).armory.levels,[1,0,1])
 console.log('PASS · 18 distinct skill cards, crew and stage gates, conversion, filtered salvage and per-hero forging')
 assert.deepEqual(errors,[])
}finally{await b.close()}
