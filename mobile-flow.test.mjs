import {tapDock} from './test-nav.mjs'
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
 const step=ms=>p.clock.runFor(ms),tab=i=>tapDock(p,i)
 const fixture=async s=>{await p.evaluate(v=>localStorage.ag1=JSON.stringify(v),s);await p.reload();await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(150)}
 await p.goto(url);await tap('게스트로 시작');await p.locator('.launch').waitFor();await p.evaluate(()=>document.fonts.ready);await step(250);

 const loc=selector=>p.locator(selector)
 const hit=async q=>{await loc(q).first().tap();await step(100)}
 const back=async()=>{await loc('.lobby-back').tap();await step(150)}
 const viewports=[[320,568,0,0],[360,640,0,0],[390,844,47,34],[430,932,59,34]]
 const measure=async (selector,minHeight=41)=>assert.deepEqual(await p.evaluate(([q,size])=>{
  const rect=e=>e.getBoundingClientRect(),view=rect(document.querySelector('main'))
  return Array.from(document.querySelectorAll(q)).filter(el=>{
   const r=rect(el)
   if(!r.width||el.closest('[hidden]'))return false
   const node=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
   return !el.contains(node)||r.height<size||r.left<view.left-1||r.right>view.right+1||
    r.bottom>view.bottom+1||r.top<view.top-1||el.scrollWidth>el.clientWidth+1
  }).map(el=>el.ariaLabel||el.innerText.slice(0,20)||el.className)
 },[selector,minHeight]),[],selector)
 await tap('설정')
 await tap('배경음 끄기')
 assert.equal(await loc('[data-sound=fx]').getAttribute('aria-pressed'),'true')
 await p.reload();await loc('.launch').waitFor();await step(130)
 await tap('설정')
 assert.equal(await loc('[data-sound=music]').getAttribute('aria-pressed'),'false')
 await tap('소리 끄기');await tap('소리 켜기')
 assert.equal(await loc('[data-sound=music]').getAttribute('aria-pressed'),'true')
 await back()
 for(const name of ['작전 기록','가이드']){
  if(name==='가이드')await tap('설정')
  await tap(name);await step(150)
  await loc('dialog[open]').evaluate(e=>e.scrollTop=e.scrollHeight)
  await measure('dialog header button')
  await tap('닫기');await step(100)
 }
 await fixture({run:{best:10,cleared:10},best:125,seconds:200,gold:100,alloy:10,core:3})
 for(const [width,height,a,z] of viewports){
  await p.setViewportSize({width,height})
  await p.evaluate(([t,b])=>{
   const m=document.querySelector('main')
   m.style.setProperty('--top',t+'px');m.style.setProperty('--bottom',b+'px')
  },[a,z])
  await step(150)
  await measure('.town-dock button')
  await tap('전투 도감');await step(120)
  for(const name of ['패시브','스킬 도감','장비','진화','적과 보스','무기']){
   await tap(name);await step(80)
   await measure('.combat-book nav button')
   assert.equal(await loc('.combat-book [aria-current=page]').count(),1)
   assert.equal(await loc('.town-dock').isVisible(),false)
  }
  await back();await tab(3);await step(100)
  await measure('.skill-room nav button')
  assert.deepEqual(await loc('.skill-room nav button').allInnerTexts(),['자동 스킬','공용 스킬','전투 특성'])
  await back();await tab(5);await step(100)
  await measure('.beta-store nav button')
  await hit('[data-offer=pass]')
  await measure('.order-actions button')
  assert.equal(await loc('.checkout').evaluate(e=>e.scrollHeight-e.clientHeight),0)
  await tap('취소');await back()
  await tab(2);await step(430)
  await tap('일시 정지');await step(120)
  await measure('.intermission article>button')
  await tap('계속하기');await step(300)
  await tap('일시 정지');await tap('정산 후 종료');await step(150)
  await measure('.debrief article>button')
  await measure('.debrief [data-result]')
  const before=await saved()
  await hit('[data-result=pass]')
  assert.equal(await loc('.beta-store [data-tab="pass"]').getAttribute('aria-pressed'),'true')
  await hit('.back-report')
  assert(await loc('.debrief .sortie-report').isVisible(),'pass returned to receipt')
  assert.equal(await loc('.beta-store').count(),0)
  if(await loc('[data-result=goals]').count()){
   await hit('[data-result=goals]')
   assert(await loc('.achievements').isVisible())
   await hit('.back-report')
   assert(await loc('.debrief .sortie-report').isVisible(),'goals returned to receipt')
  }
  const after=await saved()
  assert.equal(after.runs,before.runs)
  assert.equal(after.seconds,before.seconds)
  assert.deepEqual(after.beta,before.beta)
  await tap('로비');await step(120)
 }
 assert.deepEqual((await saved()).beta.history,[])
 console.log('PASS · mobile settings, sticky exits, 6 codex tabs, checkout and settlement on 4 portrait sizes')
 assert.deepEqual(errors,[])
}finally{await b.close()}
