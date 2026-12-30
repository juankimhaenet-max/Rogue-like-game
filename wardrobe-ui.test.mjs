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
 const step=ms=>p.clock.runFor(ms),tab=i=>p.locator('.town-dock button[data-menu]').nth(i).tap()
 const fixture=async s=>{await p.evaluate(v=>localStorage.ag1=JSON.stringify(v),s);await p.reload();await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(150)}
 await p.goto(url);await tap('게스트로 시작');await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(250);

 const loc=sel=>p.locator(sel)
 const close=async()=>{await tap('창 닫기');await step(80)}
 const bag=loc('.gear-grid button')
 const gear=(id,uid,rank=0,lv=0)=>({uid,id,rank,lv,fresh:false,lock:false})
 const visible=()=>bag.evaluateAll(list=>list.filter(b=>{
  const a=b.getBoundingClientRect(),r=b.closest('.catalog').getBoundingClientRect()
  return a.bottom<=r.bottom+.5&&a.top>=r.top-.5
 }).length)
 const assertLayout=async()=>{
  const bad=await p.evaluate(()=>Array.from(document.querySelectorAll(
   '.gear-screen,.gear-grid,.bag-tools button,.gear-hero,.gear-pic,.gear-flag,.gear-grade,.gear-flag small,dialog[open],.crew-room .catalog button,.crew-room .crew-raise .pay-row>span,.component,.bench,.salvage-row,.combat-book article>nav button'
  )).filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.className+' '+e.innerText.slice(0,15)))
  assert.deepEqual(bad.slice(0,5),[])
 }
 await tab(1)
 assert.equal(await loc('.gear-screen nav').count(),0)
 assert.equal(await loc('button.gear-hero').count(),1)
 assert.deepEqual(await loc('.bag-tools button').allTextContents(),['일괄 합성','자동 장착','분해','조립','정렬'])
 await tap('조립')
 assert.match(await loc('.recipe-hint').innerText(),/해금/)
 assert(await loc('[data-make]').isDisabled())
 await close()
 const all={run:{best:232,cleared:29},characters:['키온','틴트','리프'],gold:8000,core:125,alloy:3000,
  bag:Array.from({length:82},(_,id)=>gear(id,id+1,id%9,id%9===8?45:id%6)),next:83,load:[1,7,13,19,25,31,37,43]}
 await fixture(all);await tab(1);await step(150)
 assert.equal(await bag.count(),82)
 const n=await visible();assert(n>=18)
 await assertLayout()
 const badges=await bag.evaluateAll(nodes=>nodes.map(b=>{
  const pic=b.querySelector('.gear-pic'),style=getComputedStyle(pic)
  return [pic.dataset.rank,style.backgroundImage,style.getPropertyValue('--rim'),pic.querySelector('.set-stamp').dataset.set,pic.querySelector('.swap-signal').dataset.signal,Number(pic.dataset.change),pic.querySelector('use').getAttribute('clip-path')]
 }))
 for(const k of [0,1,2,3,6])assert.equal(new Set(badges.map(row=>row[k])).size,k===6?82:9)
 assert.equal(badges.filter(row=>row[4]==='worn').length,8)
 for(const row of badges)if(row[4]!=='worn')assert.equal(row[4],row[5]>0?'up':row[5]<0?'down':'same')
 await tap('가방 확대');await step(100)
 const more=await visible();assert(more>=36&&more>n)
 await assertLayout()
 await tap('정렬');await tap('전투력 변화순');await tap('장착 장비 숨김');await tap('정렬 적용')
 assert.equal(await bag.count(),74)
 const diffs=await loc('.gear-grid [data-change]').evaluateAll(nodes=>nodes.map(x=>Number(x.dataset.change)))
 assert.deepEqual(diffs,diffs.slice().sort((a,b)=>b-a))
 await bag.first().tap();assert.match(await loc('.set-alert.breaks').innerText(),/해제/)
 await tap('닫기')
 await p.getByLabel('가방 등급').selectOption({label:'영원'})
 assert(await loc('.gear-grid .gear-pic').evaluateAll(xs=>xs.length>1&&xs.every(x=>x.dataset.rank==='8')))
 await tap('착용 보기')
 const swap=await saved()
 await tap('자동 장착')
 await loc('.decision [data-decline]').tap()
 assert.deepEqual((await saved()).load,swap.load)
 await tap('자동 장착');await loc('.decision [data-confirm]').tap()
 assert.notDeepEqual((await saved()).load,swap.load)
 await tap('장착 취소')
 assert.deepEqual((await saved()).load,swap.load)
 for(let h=0;h<3;h++){
  await loc('.gear-hero img').tap()
  assert(await loc('dialog.crew-room').isVisible())
  assert.equal(await loc('section').getAttribute('inert'),'')
  await loc('.crew-room .catalog button').nth(h).tap()
  if(h)await loc('.crew-select').tap()
  await assertLayout()
  await close()
  assert.equal((await saved()).run.pilot,h)
  assert.equal(await p.getByLabel('가방 등급').evaluate(e=>e.selectedIndex),9)
  await bag.first().tap()
  const state=await saved()
  await tap('착용 미리보기')
  await tap('현재 모습');await tap('한 부위');await tap('세트 전체')
  const frames=await loc('.fitting-gear').evaluate(d=>{
   const data=new Set()
   for(const b of d.querySelectorAll('[data-grade]')){b.click();data.add(d.querySelector('canvas').toDataURL())}
   return data.size
  })
  assert.equal(frames,9)
  await close();await tap('닫기')
  const after=await saved()
  for(const key of ['bag','load','weekly','next'])assert.deepEqual(after[key],state[key])
 }
 await tap('로비');await tap('전투 도감');await tap('장비')
 assert.equal(await loc('.library-row').count(),82)
 await p.getByLabel('도감 수집 상태').selectOption({label:'특수 제작'})
 assert.equal(await loc('.library-row').count(),10)
 await p.getByLabel('도감 장비 세트').selectOption({index:1})
 assert.equal(await loc('.library-row').count(),2)
 assert.match(await loc('.library-row').first().innerText(),/재료/)
 const catalog=await saved()
 await loc('.library-row').first().tap();await tap('세트 전체');await tap('영원');await close()
 assert.deepEqual((await saved()).bag,catalog.bag)
 assert.equal(await loc('.library-row').count(),2)
 await assertLayout()
 const supplies={bag:[gear(0,1),gear(12,2,1),gear(0,3,5,5),gear(0,4,6),gear(0,5,6),gear(0,6,6)],next:7,core:8,gold:0,alloy:0,
  run:{best:12,cleared:1},load:[4,0,0,0,0,0,0,0],presets:[[5,0,0,0,0,0,0,0],[],[]]}
 supplies.bag[5].lock=true
 await fixture(supplies);await tab(1);await tap('조립')
 assert.equal(await loc('[data-plan]').count(),10)
 assert.equal(await loc('select[data-part="0"] option').count(),2)
 assert.equal(await loc('.product .gear-pic').getAttribute('data-rank'),'2')
 await loc('select[data-part="0"]').selectOption('3')
 await assertLayout()
 assert.equal(await loc('.product .gear-pic').getAttribute('data-rank'),'5')
 const before=await saved()
 await loc('[data-make]').tap()
 assert.match(await loc('.decision-body').innerText(),/전설 이상/)
 assert.equal(await loc('.workshop').getAttribute('inert'),'')
 await loc('[data-decline]').tap()
 assert.deepEqual((await saved()).bag,before.bag)
 await loc('[data-make]').tap();await loc('[data-confirm]').tap()
 assert.match(await loc('.gear-summary').innerText(),/신화/)
 assert.equal(await loc('.workshop[open]').count(),0)
 const got=await saved()
 assert.deepEqual(got.bag.map(g=>g.uid),[1,4,5,6,7])
 assert.equal(got.bag.at(-1).id,48);assert.equal(got.bag.at(-1).rank,5)
 assert.deepEqual([got.core-before.core,got.gold-before.gold,got.alloy-before.alloy],[-2,150,15])
 await fixture({...supplies,bag:[...supplies.bag,...[7,8,9].map(uid=>gear(0,uid)),gear(1,10,2),gear(1,11,2),gear(48,12,2),gear(48,13,2)],next:14})
 await tab(1);await tap('분해')
 await assertLayout()
 assert.match(await loc('[data-spares]').innerText(),/3개/)
 await loc('[data-spares]').tap()
 await p.getByLabel('분해 등급').selectOption({label:'희귀'})
 assert.match(await loc('[data-spares]').innerText(),/1개/)
 await loc('[data-spares]').tap()
 await tap('4개 선택 확인');await tap('다시 선택');await tap('4개 선택 확인')
 const base=await saved()
 await tap('4개 분해 확정')
 const dismantled=await saved()
 assert.equal(base.bag.length-dismantled.bag.length,4)
 for(const uid of [3,4,5,6,12,13])assert(dismantled.bag.some(x=>x.uid===uid))
 assert.equal(dismantled.armory.parts-(base.armory?.parts??0),7)
 assert.equal(dismantled.alloy-base.alloy,18)
 console.log('Wardrobe 320x568',n,more,'9 grades, three heroes, exact assembly and protected dismantle passed')
 assert.deepEqual(errors,[])
}finally{await b.close()}
