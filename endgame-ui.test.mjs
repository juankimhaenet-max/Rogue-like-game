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
 const s=await p.evaluate(()=>JSON.parse(localStorage.ag1))
 s.gold=1800000;s.core=500;s.alloy=20000;s.smith.scrolls[1]=4000;s.run.peak=9800
 s.bag=[8,7,7,6,5,5,4,3,2,6].map((rank,i)=>({uid:i+1,id:i===2?7:i===9?20:(i%8)*6,rank,lv:0,lock:i===4,fresh:true}));s.next=s.bag.length+1
 await fixture(s);await tap('설정');await tap('가이드')
 await tap('등급표');await step(100);await shot('endgame-ranks')

 const guide=p.locator('.grade-guide')
 assert.match(await guide.innerText(),/신화 드롭 해금/)
 assert.match(await guide.innerText(),/0\.0001%/)
 assert.match(await guide.innerText(),/3%/)
 assert.equal(await guide.locator('.grade-table').first().locator('tbody tr').count(),9)
  assert.equal(await guide.locator('.grade-table').nth(1).locator('tbody tr').count(),5)
 for(const size of [[320,568],[360,640],[390,844],[430,932]]){
  await p.setViewportSize({width:size[0],height:size[1]})
  await step(120)
  assert(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  assert(await guide.locator('.grade-table th').evaluateAll(rows=>rows.length>=9&&rows.every(x=>parseFloat(getComputedStyle(x).fontSize)>=11)))
 }
 await tap('닫기');await tap('로비');await tab(1);await step(100);await shot('endgame-bag')
 assert.equal(await p.locator('.gear-screen select').count(),0)
 for(const [width,height] of [[320,568],[360,640],[390,844],[430,932]]){
  await p.setViewportSize({width,height});await step(120)
  assert.match(await p.locator('.gear-bar').innerText(),/기본 전투력/)
  assert(await p.locator('.gear-bar').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  assert(await p.locator('.gear-grade').evaluateAll(rows=>rows.length&&rows.every(x=>{
   const grade=x.getBoundingClientRect(),level=x.nextElementSibling.getBoundingClientRect(),flag=x.parentElement.getBoundingClientRect()
   return grade.width>0&&grade.left>=flag.left&&grade.right<=level.left+1&&level.right<=flag.right+1
  })))
 }
 await p.setViewportSize({width:390,height:844})
 await p.locator('button.gear-bar').tap();await step(130)
 const sheet=p.locator('.gear-specs')
 assert.equal(await sheet.locator('.spec-item').count(),8)
 assert(await sheet.locator('.spec-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight>el.clientHeight))
 assert.equal(await sheet.locator('.spec-hero strong b').innerText(),(await p.locator('.gear-bar').getAttribute('aria-label')).match(/[\d,]+/)[0])
 await sheet.locator('[data-close]').tap()
 const open=async rank=>{await p.locator('.gear-grid [data-rank="'+rank+'"]').first().tap();await step(100)}
 await open(5)
 assert.equal(await p.locator('.piece-sheet .gear-fuse').count(),0)
 assert.match(await p.locator('.piece-head').innerText(),/★/)
 await tap('닫기')
 await open(7)
 await tap('닫기');await tap('장비 튜닝');await tap('합성')
 await shot('endgame-fusion')
 assert.match(await p.locator('.forge-result').innerText(),/★★★ → ★★★★/)
 await tap('자동 선택');await tap('합성 결과 확인');await step(400);await tap('★★★★ 합성 확정')
 const save=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const won=await save()
 assert.equal(won.core,500);assert.equal(won.bag.length,9)
 assert.equal(won.bag.filter(g=>g.rank===8).length,2)
 assert.match(await p.locator('.prize-row').innerText(),/★★★★/)
 await p.locator('[data-finish]').tap()
 await tap('강화')
 for(let lv=1;lv<=45;lv++)await p.locator('.gear-improve').tap()
 const forged=won.bag.find(x=>x.rank===8&&x.uid!==1)
 assert([2,3].includes(forged.uid))
 assert.equal((await save()).bag.find(x=>x.uid===forged.uid).lv,45)
 await tap('닫기')
 await p.locator('.gear-grid button.selected').first().tap()
 await tap('장착')
 const final=await save()
 assert.equal(final.load[1],forged.uid);assert.equal(final.core,500)
 await fixture(final);await tab(1)
 assert(await p.locator('.outfit [data-rank="8"]').isVisible())
 await tap('장비 튜닝');await tap('강화·합성·분해 안내')
 assert(await p.locator('.tune-guide').isVisible())
 await p.locator('.tune-guide').getByRole('button',{name:'닫기',exact:true}).tap()
 await step(100)
 assert(await p.locator('.smithy:not([inert])').isVisible())
 s.bag=Array.from({length:13},(_,i)=>({id:i%6,uid:i+1,lv:0,rank:4,lock:i===12,fresh:true}));s.next=14
 await fixture(s);await tab(1);await tap('장비 튜닝');await tap('합성');await tap('일괄 합성')
 const batch=p.locator('.smithy [data-take]')
 const chooseRank=async rank=>{
  await p.locator('[data-model="0"][data-grade="'+rank+'"]').tap()
  await p.locator('.target-dialog [data-apply]').tap();await step(150)
 }
 await chooseRank(4)
 assert(await batch.isDisabled())
 await p.locator('[data-edit-part="0"]').tap()
 await chooseRank(5)
 assert.match(await batch.innerText(),/1회/)
 await batch.tap();await tap('돌아가기');assert.equal((await save()).bag.length,13)
 await batch.tap();await step(410);await batch.tap()
 const fused=await save()
 assert.equal(fused.bag.filter(g=>g.rank===5).length,1)
 assert.equal(fused.bag.length,12);assert.equal(fused.core,500)
 assert(fused.bag.some(x=>x.uid===13&&x.lock))
 console.log('Mobile rank table and protected gear · manual and batch fusion · +45 upgrade · save and equip passed')
 assert.deepEqual(errors,[])
}finally{await b.close()}
