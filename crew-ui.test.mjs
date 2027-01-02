import {navigate} from './test-nav.mjs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6500)
 const url=process.env.URL||pathToFileURL('Afterglow.html').href
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const dock=i=>navigate(p,i)
 const main=async()=>{await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready)}
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 await p.goto(url)
 await tap('게스트로 시작');await main()
 if(url.startsWith('http')){
  await p.waitForFunction(()=>['rush-banners','heritage'].every(n=>performance.getEntriesByType('resource').some(r=>r.name.includes('/'+n)&&r.name.includes('.webp'))))
  assert.equal(await p.locator('.battle-strip .skill-mark').count(),6)
  assert(await p.evaluate(()=>!performance.getEntriesByType('resource').some(r=>r.name.includes('/talents')&&r.name.includes('.webp'))))
 }
 await dock(1);await tap('대원')
 assert(await p.getByRole('button',{name:'현재 전투 대원'}).isDisabled())
 for(const [id,gate] of [[1,'이지 5-30 완료 시 합류'],[2,'이지 10-30 완료 시 합류']]){
  await p.locator('.crew-room .catalog button').nth(id).tap()
  const button=p.getByRole('button',{name:gate})
  assert(await button.isDisabled())
  assert.equal(await p.locator('.crew-room .detail button').count(),1)
 }
 await dock(2);await main()
 await p.evaluate(()=>{localStorage.ag1=JSON.stringify({
  characters:['민수','지우','소미'],gold:999999999,core:5000000,alloy:920000,
  bag:Array.from({length:82},(_,id)=>({id,uid:id+1,lv:0,rank:id%7})),load:[2,8,15,22,26,31,41,46],
  vault:Array.from({length:30},()=>({lv:2,rank:0})),active:[1,8,16],
  run:{pilot:0,cleared:45,best:45,skills:[1,7,11],research:Array(40).fill(150)}
 })})
  await p.reload();await main()
 for(const [w,h,top=0,bottom=0] of [[320,568],[360,720],[390,844,47,34],[430,932],[1280,720]]){
  await p.setViewportSize({width:w,height:h})
  await p.evaluate(([t,b])=>{
   const s=document.querySelector('main').style
   s.setProperty('--top',t+'px');s.setProperty('--bottom',b+'px')
  },[top,bottom])
  for(const [i,list] of [[0,'.goal-list'],[1,'.gear-screen .catalog'],[3,'.move-book'],[4,'.showcase'],[5,'.stock']]){
   await dock(i)
   await p.locator(list).waitFor()
   const check=await p.evaluate(sel=>{
    const node=s=>document.querySelector(s)
    const box=s=>node(s).getBoundingClientRect()
    const bad=[],m=box('main'),a=box('.menu-art'),l=box(sel)
    if(a.top<m.top+parseInt(node('main').style.getPropertyValue('--top'))-1)bad.push('unsafe header')
    if(a.left<m.left-1||a.right>m.right+1)bad.push('header width')
    if(node('article').scrollWidth>node('article').clientWidth+1)bad.push('horizontal scroll')
    if(l.height<44)bad.push('small list '+l.height)
    if(node('.wallet-line')&&node('.wallet-line').children.length!==3)bad.push('wallet')
    if(node('.town-dock').children.length!==7||box('.town-dock').height!==0)bad.push('dock lost')
    for(const button of document.querySelectorAll('.lobby-back')){
     const r=button.getBoundingClientRect()
     if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==button)bad.push('dock covered')
    }
    for(const el of document.querySelectorAll('article >nav button,.sr-line button,.goal-row button,.gear-bar button,.bag-tools button,.display-piece,.move-cell')){
     if(el.scrollWidth>el.clientWidth+2)bad.push('label overflow '+el.innerText.slice(0,16))
    }
    return bad
   },list)
   assert.deepEqual(check,[],w+' '+list+' '+check)
   if(i===1){
    await p.locator('.gear-grid button').first().tap()
    await p.locator('.piece-close').tap()
   }
   if(i===4){
    for(const [id,alias] of [[8,'네온온'],[0,'Windaw XP']]){
     await p.locator('.display-piece[data-relic="'+id+'"]').tap()
     assert.equal(await p.locator('.specimen>small').innerText(),alias)
     await p.locator('.archive-head button').tap()
    }
   }
  }
 }
 await p.setViewportSize({width:390,height:844})
 const names=['키온','틴트','리프'],weapons=['엔터 키보드','스플래시 붓','스타 기타'],casts=['퇴근 엔터','삼색 스윙','별빛 코드']
 async function pick(i){
  await dock(1)
  await tap('대원')
  await p.locator('.crew-room .catalog button').nth(i).tap()
  if(await p.locator('.crew-select').isEnabled())await p.locator('.crew-select').tap()
  const state=await saved()
  assert.equal(state.run.pilot,i)
  assert.deepEqual(state.characters,names)
 }
 await dock(1)
 await tap('대원')
 await p.locator('.crew-room .catalog button').nth(1).tap()
 await tap('틴트 선택')
 assert.equal((await saved()).run.pilot,1)
 await p.locator('.crew-room .catalog button').first().tap()
 await tap('키온 선택')
 assert.equal((await saved()).run.pilot,0)
 await tap('창 닫기');await tap('뒤로가기');await tap('전투 도감');await tap('장비')
 assert.equal(await p.locator('.library-row').count(),82)
 await p.getByLabel('도감 수집 상태').selectOption({label:'장착 중'})
 assert.equal(await p.locator('.library-row').count(),8)
 await p.getByLabel('도감 장비 부위').selectOption({index:1})
 assert.equal(await p.locator('.library-row').count(),1)
 await p.getByLabel('도감 수집 상태').selectOption({label:'미수집'})
 await p.locator('.book-empty').waitFor()
 await tap('스킬 도감')
 assert.equal(await p.locator('.library-row').count(),65)
 await p.getByLabel('스킬 발견 상태').selectOption({label:'뽑기 전용'})
 assert.equal(await p.locator('.library-row').count(),16)
 await p.getByLabel('스킬 희귀도').selectOption({label:'공용 L'})
 assert.equal(await p.locator('.library-row').count(),4)
 await p.getByLabel('스킬 희귀도').selectOption({index:0})
 await p.getByLabel('스킬 발견 상태').selectOption({label:'사용 가능'})
 assert.equal(await p.locator('.library-row').count(),12)
 assert.equal(await p.getByRole('button',{name:'진화',exact:true}).count(),1)
 await tap('로비');await tap('전투 도감');await tap('진화')
 assert.equal(await p.locator('.recipe-row').count(),75)
 await p.getByLabel('진화 종류').selectOption({label:'공용 스킬'})
 assert.equal(await p.locator('.recipe-row:not([hidden])').count(),48)
 await p.getByLabel('진화 종류').selectOption({label:'공용끼리'})
 assert.equal(await p.locator('.recipe-row:not([hidden])').count(),16)
 await p.getByLabel('진화 조건').selectOption({label:'재료 보유'})
 assert(await p.locator('.detail .book-empty').isVisible())
 await p.getByLabel('진화 조건').selectOption({index:0})
 await p.getByLabel('진화 종류').selectOption({index:0})
 assert.equal(await p.locator('.route-book').count(),8)
 assert.equal(await p.locator('.route-notes>div').count(),98)
 assert.match(await p.locator('.detail').textContent(),/400마리/)
 await dock(3)
 assert.equal(await p.locator('.move-cell').count(),6)
  for(const i of [1,2,0]){
  await pick(i)
  await p.reload();await main()
  await dock(3)
  assert.match(await p.locator('.forge-head').innerText(),new RegExp(weapons[i]))
  assert.match(await p.locator('.move-facts').innerText(),new RegExp(casts[i]))
  assert.equal((await saved()).run.weapon,undefined)
  await dock(2);await main()
  await p.locator('.launch').tap()
  await p.locator('.hud-zone[data-hero="'+i+'"]').waitFor()
  assert.equal(await p.locator('.hud-special b').textContent(),casts[i])
  assert.equal(await p.locator('.hud-items span[title]').first().getAttribute('title'),weapons[i])
  for(const [width,height,top,bottom] of [[320,568,0,0],[390,844,47,34],[1280,720,0,0]]){
   await p.setViewportSize({width,height})
   const clear=await p.evaluate(([top,bottom])=>{
    const m=document.querySelector('main')
    m.style.setProperty('--top',top+'px');m.style.setProperty('--bottom',bottom+'px')
    const box=s=>document.querySelector(s).getBoundingClientRect(),r=box('main')
    return box('.hud-status').top>=r.top+top&&box('.hud-status').right<box('.hud-clock').left&&
     box('.hud-clock').right<box('.hud-score').left&&box('.hud-score').right<box('.pauseBtn').left&&
     box('.hud-zone').bottom<=box('.hud-items').top&&box('.hud-items').bottom<=r.bottom-bottom&&
     box('.hud-special').right<=r.right&&box('.hud-special').bottom<=r.bottom-bottom
   },[top,bottom])
   assert(clear,'combat layout '+width)
  }
  await p.locator('.pauseBtn').tap()
  assert.match(await p.locator('.sortie-numbers').textContent(),new RegExp(names[i]))
  await tap('정산 후 종료');await tap('로비');await main()
 }
 assert.deepEqual(errors,[])
 console.log('Four mobile menus at 5 sizes, inventory and relic touches, immediate pilot save, per-pilot weapon memory and 3 sortie HUDs passed')
}finally{await b.close()}
