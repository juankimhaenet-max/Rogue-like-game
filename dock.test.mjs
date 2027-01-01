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

 const bar=p.locator('.town-dock'),home=p.locator('.lobby-back')
 assert.equal(await bar.locator('button').count(),7)
 assert.equal(await p.getByText('보급',{exact:true}).count(),0)
 assert.deepEqual(await bar.locator('button>span').allInnerTexts(),['업적','장비','스킬','전투','유물','뽑기','상점'])
 assert(await bar.locator('button').first().isEnabled())
 assert(await p.getByRole('button',{name:'랭킹',exact:true}).isEnabled())
 const draw=bar.getByRole('button',{name:'뽑기',exact:true})
 assert(await draw.isEnabled())
 assert.equal(await bar.locator('button:disabled').count(),0)
 assert.equal(await bar.locator('button').nth(3).getAttribute('aria-label'),'전투')
 assert.equal(await bar.locator('.field-guide').count(),0)
 const here=await draw.boundingBox()
 await p.touchscreen.tap(here.x+here.width/2,here.y+here.height/2);await step(130)
 assert(await p.locator('.draw-actions').isVisible())
 assert(await p.locator('[data-draw="1"]').isDisabled())
 await press('.lobby-back')
 assert(await p.locator('.home .city-run').isVisible())
 assert.equal(await p.locator('dialog[open],.home .weekly-key,.home .next-step').count(),0)
 await press('.city-run .field-guide')
 assert.deepEqual(await p.locator('.combat-book nav button').allInnerTexts(),['이야기','무기','패시브','스킬','진화','장비','적과 보스'])
 await tap('스킬 도감')
 assert.equal(await p.locator('.library-row').count(),49)
 assert.equal(await home.getAttribute('aria-label'),'로비')
 await tap('로비')
 assert.equal(await p.locator('.home .power-invite.power-key').count(),1)
 assert.notEqual(await p.locator('.battle-strip .ability').first().evaluate(el=>getComputedStyle(el).backgroundImage),'none')
 await press('.battle-strip')
 await p.locator('.move-book').waitFor()
 assert(!await bar.isVisible())
 await press('.lobby-back')
 await tap('작전 기록')
 await tap('닫기')
 assert.equal(await p.locator('.growth-key').count(),0)
 await tap('설정')
 await tap('가이드')
 assert.match(await p.locator('.cross-support').innerText(),/시작 보호막 없음/)
 await tap('닫기')
 const s=await state()
 s.gold=12450000;s.alloy=39244;s.core=1300;s.run.best=90
 await fixture(s)
 for(const [width,height,top,bottom] of [[320,568,0,0],[360,740,0,0],[390,844,47,34],[430,932,59,34],[1280,720,0,0]]){
  await p.setViewportSize({width,height})
  await p.evaluate(([a,b])=>{
   const style=document.querySelector('main').style
   style.setProperty('--top',a+'px');style.setProperty('--bottom',b+'px')
  },[top,bottom])
  await step(120)
  const initial=await bar.boundingBox(),key=await bar.locator('.launch').boundingBox()
  assert(key.y>=initial.y&&key.y+key.height<=initial.y+initial.height-bottom+.5)
  assert.equal(await bar.locator('.launch .keyboard-hit').count(),1)
  assert(!/로비/.test(await p.locator('.identity b').innerText()))
  const fits=await p.evaluate(()=>{
   const bounds=s=>document.querySelector(s).getBoundingClientRect()
   const rank=bounds('.reserved-rank'),guide=bounds('.field-guide'),map=bounds('.map-open')
   const skills=bounds('.battle-strip'),route=bounds('.route'),invite=bounds('.power-invite'),ticket=bounds('.ticket-tab')
   return rank.right<=guide.left&&guide.right<=map.left+.5&&Math.abs(guide.top-rank.top)<1&&
    guide.width>=44&&guide.height>=44&&map.right<=ticket.left+.5&&
    Math.abs(skills.top-route.bottom)<1&&Math.abs(skills.bottom-invite.top)<1&&
    Math.abs(skills.left-route.left)<1&&Math.abs(skills.right-route.right)<1&&
    !document.querySelector('.city-run .route,.home .next-step,.home .weekly-key')
  })
  assert(fits,'shortcut or progress strip overlap '+width)
  for(const i of [0,1,3,4,5,6]){
   await tab(i);await step(120)
   assert(!(await bar.isVisible())&&await home.isVisible())
   assert.equal(await home.getAttribute('aria-label'),'뒤로가기')
   assert.equal(await home.locator('svg.return-arrow').count(),1)
   const ready=await home.boundingBox()
   assert(ready.x>key.x+key.width&&ready.y>=initial.y&&ready.width>=44&&ready.height>=44)
   assert(ready.x+ready.width<=initial.x+initial.width&&ready.y+ready.height<=height-bottom+1)
   const check=await p.evaluate(()=>{
    const el=s=>document.querySelector(s),rect=s=>el(s).getBoundingClientRect()
    const a=rect('.menu-art'),t=rect('.menu-art h2'),h=rect('.lobby-back')
    const gear=!!el('.gear-screen'),fund=gear?'.stock-wallet':'.wallet-line',w=rect(fund)
    const problems=[]
    if(!gear&&(w.left<t.right-1||w.right>a.right+1||w.y<a.top||w.bottom>a.bottom+1))problems.push('wallet overlaps')
    if(a.height>79||h.height<44||h.y<a.bottom)problems.push('unsafe header or return control')
    if(!gear&&el(fund).children.length!==3)problems.push('wallet')
    if(gear&&el(fund).querySelectorAll('span').length<2)problems.push('gear wallet')
    for(const q of gear?['.lobby-back','.gear-stock']:['.lobby-back',fund]){
     const b=rect(q)
     if(!el(q).contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)))problems.push(q+' blocked')
    }
    for(const e of document.querySelectorAll('.wallet-line>span,article>nav button,.menu-art,article')){
     if(e.scrollWidth>e.clientWidth+2)problems.push('overflow '+e.className)
    }
    return problems
   })
   assert.deepEqual(check,[],width+' tab '+i+' '+check)
   if(i===1){
    assert.equal(await p.locator('button.gear-hero').count(),1)
    assert.equal(await p.locator('.gear-screen article>nav').count(),0)
    await tap('대원')
    await p.locator('.crew-select').waitFor()
   }else if(i===3){
    await press('.wallet-line .pay-gold')
    assert.match(await p.locator('.cash-order .cash-delta').innerText(),/12,45/)
    await press('.lobby-back')
    assert(await p.locator('.skill-room').isVisible())
   }
   if(await p.locator('dialog[open]').count()){
    const detail=await p.locator('dialog[open]').last().boundingBox()
    assert(detail.y+detail.height<=ready.y+1,'detail covers return key')
    await press('.lobby-back')
    assert.equal(await p.locator('dialog[open]').count(),0)
    assert(!await bar.isVisible(),'return from a detail must keep the parent menu')
   }
   await press('.lobby-back')
   assert.equal(await p.locator('dialog[open]').count(),0)
   assert.deepEqual(await bar.boundingBox(),initial)
  }
  await shot('dock-'+width)
 }
 await tab(2);await step(200)
 await p.locator('.hud-zone').waitFor()
 assert(!await bar.isVisible()&&!await home.isVisible())
 await press('.pauseBtn');await tap('정산 후 종료')
 await tap('로비')
 assert(await bar.isVisible())
 console.log('PASS · mobile lobby dock, compact wallet, 5 viewport sizes, detail exits and direct play')
 assert.deepEqual(errors,[])
}finally{await b.close()}
