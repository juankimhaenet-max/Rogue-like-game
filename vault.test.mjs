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

 await tab(4)
 assert.match(await p.locator('.first-relic').innerText(),/첫 유물/)
 assert.equal(await p.locator('.first-routes progress').count(),2)
 await press('[data-all]')
 const card=i=>'.relic-cell[data-relic="'+i+'"]'
 assert.equal(await p.locator('.relic-cell>.keepsake').count(),30)
 assert.equal(await p.locator('.relic-cell.sealed').count(),30)
 assert(await p.locator('.relic-cell>.keepsake').evaluateAll(all=>all.every(e=>e.clientWidth>=30&&getComputedStyle(e).backgroundImage!=='none')))
 await press(card(29))
 assert.match(await p.locator('.relic-lock').innerText(),/9-30.*45분/)
 assert.equal(await p.locator('[data-do]').count(),0)
 const s=await state()
 s.gold=1000;s.alloy=300;s.core=7;s.seconds=3000
 await fixture(s);await tab(4)
 await press('[data-do=restoreEquip]')
 assert.deepEqual((await state()).active,[0])
 assert.deepEqual((await state()).fieldRelics,[])
 assert.equal((await state()).alloy,297)
 await press('[data-do=lv]')
 assert.equal((await state()).vault[0].lv,2)
 await press('[data-bulk]')
 assert.match(await p.locator('[data-do=max]').innerText(),/Lv.5/)
 await press('[data-do=max]');await press('[data-do=rank]')
 const post=await state()
 assert.deepEqual(post.vault[0],{lv:5,rank:1})
 assert.deepEqual([post.gold,post.alloy,post.core],[650,253,6])
 for(const id of [1,2]){await press(card(id));await press('[data-do=restoreEquip]')}
 assert.match(await p.locator('.relic-hint').innerText(),/불꽃 축제/)
 await press(card(8));await press('[data-do=restoreEquip]')
 assert.deepEqual((await state()).active,[0,1,2])
 assert.equal((await state()).vault[8].lv,0)
 await press('[data-close]')
 assert.equal((await state()).alloy,247)
 await press(card(9));await press('[data-do=lv]');await press('[data-do=equip]')
 await press('[data-change="2"]')
 assert.deepEqual((await state()).active,[0,1,9])
 await press('[data-mode=sortie]')
 await press(card(9));await press('[data-do=equip]')
 assert.deepEqual((await state()).fieldRelics,[9])
 await press('[data-filter="1"]')
 assert.equal(await p.locator('.relic-cell').count(),4)
 await press('[data-filter="2"]')
 assert.equal(await p.locator('.relic-cell').count(),4)
 await press('[data-build="0"]');await press('[data-build="2"]')
 assert.deepEqual((await state()).fieldRelics,[9])
 assert.deepEqual((await state()).active,[0,1,9])
 await press('[data-apply]')
 const after=await state()
 assert.deepEqual(after.fieldRelics,[0,2,1])
 assert.deepEqual(after.active,[0,1,9])
 assert.deepEqual([after.gold,after.alloy,after.core],[650,244,6])
 await p.reload();await p.locator('.launch').waitFor()
 await tab(4);await press('[data-mode=sortie]')
 assert.equal(await p.locator('.relic-slot .keepsake').count(),3)
 await press('.relic-slot[data-relic="2"]')
 await press('[data-do=equip]')
 assert.deepEqual((await state()).fieldRelics,[0,1])
 assert.deepEqual((await state()).active,[0,1,9])
 for(const [width,height] of [[320,568],[360,740],[390,844],[430,932]]){
  await p.setViewportSize({width,height});await step(140)
  await press(card(29))
  const bad=await p.locator('.vault article,.relic-list,.relic-info,.relic-cell,.relic-slot,.relic-actions button').evaluateAll(els=>els.filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.className))
  assert.deepEqual(bad,[])
  await shot('vault-'+width)
 }
 console.log('PASS · relic deck isolation, gate hints, payment, multi-level, presets, slot replacement, persistence and 4 widths')
 assert.deepEqual(errors,[])
}finally{await b.close()}
