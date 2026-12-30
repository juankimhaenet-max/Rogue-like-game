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
 const step=ms=>p.clock.runFor(ms),tab=i=>p.locator('.town-dock button[data-menu]').nth(i).tap()
 const fixture=async s=>{await p.evaluate(v=>localStorage.ag1=JSON.stringify(v),s);await p.reload();await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(150)}
 await p.goto(url);await tap('게스트로 시작');await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(250);
 const s=await p.evaluate(()=>JSON.parse(localStorage.ag1))
 s.gold=90000;s.core=500;s.alloy=20000;s.smith.scrolls[1]=4000;s.run.peak=9800
 s.bag=[8,7,7,6,5,5,4,3,2,6].map((rank,i)=>({uid:i+1,id:i===2?7:i===9?20:(i%8)*6,rank,lv:0,lock:i===4,fresh:true}));s.next=s.bag.length+1
 await fixture(s);await tab(1);await step(100);await shot('endgame-bag')
 await tap('등급표');await step(100);await shot('endgame-ranks')

 const guide=p.locator('.rank-guide')
 assert.match(await guide.innerText(),/신화 드롭 해금/)
 assert.match(await guide.innerText(),/0\.0001%/)
 assert.match(await guide.innerText(),/3%/)
 assert.equal(await guide.locator('.rank-ladder span').count(),36)
 for(const size of [[320,568],[360,640],[390,844],[430,932]]){
  await p.setViewportSize({width:size[0],height:size[1]})
  await step(120)
  assert(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  assert(await guide.locator('.rank-ladder span').evaluateAll(rows=>rows.every(x=>parseFloat(getComputedStyle(x).fontSize)>=11)))
  assert.match(await p.locator('.gear-bar').innerText(),/기본 전투력/)
  assert(await p.locator('.gear-bar').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  assert(await p.locator('.gear-grade').evaluateAll(rows=>rows.length&&rows.every(x=>x.scrollWidth<=x.clientWidth+1&&x.clientWidth>15)))
 }
 await p.setViewportSize({width:390,height:844})
 await tap('닫기')
 const open=async rank=>{await p.locator('.gear-grid [data-rank="'+rank+'"]').first().tap();await step(100)}
 await open(5)
 assert(await p.getByRole('button',{name:/합성 → 초월/}).isDisabled())
 await tap('닫기')
 await open(7)
 await shot('endgame-fusion')
 const merge=p.getByRole('button',{name:/합성 → 영원/})
 assert(await merge.isEnabled())
 await merge.tap();await tap('자동 선택');await tap('합성 결과 확인');await tap('영원 합성 확정')
 const save=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const won=await save()
 assert.equal(won.core,500);assert.equal(won.bag.length,9)
 assert.equal(won.bag.filter(g=>g.rank===8).length,2)
 assert.match(await p.locator('.detail').innerText(),/최고 등급/)
 await tap('최대');await p.locator('.gear-improve').tap()
 const forged=won.bag.find(x=>x.rank===8&&x.uid!==1)
 assert([2,3].includes(forged.uid))
 assert.equal((await save()).bag.find(x=>x.uid===forged.uid).lv,45)
 await tap('장착')
 const final=await save()
 assert.equal(final.load[1],forged.uid);assert.equal(final.core,500)
 await fixture(final);await tab(1)
 assert(await p.locator('.outfit [data-rank="8"]').isVisible())
 await tap('조립');await tap('등급표 · 신화 드롭 확률')
 assert(await guide.isVisible())
 await tap('닫기')
 s.bag=Array.from({length:13},(_,i)=>({id:i%6,uid:i+1,lv:0,rank:4,lock:i===12,fresh:true}));s.next=14
 await fixture(s);await tab(1);await p.locator('.gear-grid button').nth(1).tap()
 const batch=p.getByRole('button',{name:/신화 6개 한 번에 합성/})
 await batch.tap();await p.locator('.decision [data-decline]').tap();assert.equal((await save()).bag.length,13)
 await batch.tap();await p.locator('.decision [data-confirm]').tap()
 const fused=await save()
 assert.equal(fused.bag.filter(g=>g.rank===5).length,6)
 assert.equal(fused.bag.length,7);assert.equal(fused.core,500)
 assert(fused.bag.some(x=>x.uid===13&&x.lock))
 console.log('Mobile rank table and protected gear · manual and batch fusion · +45 upgrade · save and equip passed')
 assert.deepEqual(errors,[])
}finally{await b.close()}
