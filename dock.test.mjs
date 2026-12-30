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
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.ag1))
 const press=async q=>{await p.locator(q).tap();await step(90)}

 const bar=p.locator('.town-dock'),home=p.locator('.lobby-back')
 assert.equal(await bar.locator('button').count(),7)
 assert.equal(await p.getByText('보급',{exact:true}).count(),0)
 assert.deepEqual(await bar.locator('button>span').allInnerTexts(),['도감','업적','장비','전투','스킬','유물','상점'])
 assert(await bar.locator('button').first().isEnabled())
 assert(await p.getByRole('button',{name:'랭킹',exact:true}).isEnabled())
 await press('.town-dock .field-guide')
 assert.deepEqual(await p.locator('.combat-book nav button').allInnerTexts(),['무기','패시브','스킬','진화','장비','적과 보스'])
 await tap('스킬 도감')
 assert.equal(await p.locator('.library-row').count(),49)
 await tap('로비')
 assert.equal(await bar.locator('.launch .power-key').count(),1)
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
  const initial=await bar.boundingBox()
  for(const i of [0,1,3,4,5]){
   await tab(i);await step(120)
   assert(!(await bar.isVisible())&&await home.isVisible())
   const check=await p.evaluate(()=>{
    const el=s=>document.querySelector(s),rect=s=>el(s).getBoundingClientRect()
    const a=rect('.menu-art'),w=rect('.wallet-line'),t=rect('.menu-art h2'),h=rect('.lobby-back')
    const problems=[]
    if(w.left<t.right-1||w.right>h.left+1||w.y<a.top||w.bottom>a.bottom+1)problems.push('wallet overlaps')
    if(a.height>79||h.height<42||h.bottom>a.bottom+2)problems.push('unsafe header')
    if(el('.wallet-line').children.length!==3)problems.push('wallet')
    for(const q of ['.lobby-back','.wallet-line']){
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
    await press('.wallet-line')
    assert.match(await p.locator('dialog[open]').innerText(),/12,45/)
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
