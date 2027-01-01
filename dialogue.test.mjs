import {tapDock} from './test-nav.mjs'
import {readFileSync} from 'node:fs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const guide=read('DIALOGUE.md')
const crew=['keyon','tint','riff'].map(key=>JSON.parse(read('src/data/dialogue/'+key+'.json')))
const all=new Set()
for(const {personal,facts} of crew){
 const trivia=Object.values(facts).flat()
 assert.equal(personal.length,60)
 assert.equal(trivia.length,40)
 for(const key of Object.keys(facts))assert(guide.includes('`'+key+'`'),'missing source for '+key)
 for(const line of personal.concat(trivia)){
  assert(line.trim()===line&&line.length>5&&!all.has(line),'empty or duplicate line '+line)
  all.add(line)
 }
}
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

 const fresh=await saved(),bubble=p.locator('.pilot-bubble'),talk=p.locator('.pilot-talk')
 assert(await bubble.isHidden())
 await step(3450)
 assert(await bubble.isVisible())
 const font=await bubble.evaluate(el=>[getComputedStyle(el).fontFamily,getComputedStyle(el).fontWeight])
 assert.match(font[0],/Pretendard/);assert.equal(font[1],'500')
 assert(await p.evaluate(async()=>{
  await document.fonts.ready
  return [['.pilot-line','Gowun Dodum'],['.map-open h2','Jua']].every(([q,font])=>
   getComputedStyle(document.querySelector(q)).fontFamily.includes(font)&&
   [...document.fonts].some(f=>f.family.replaceAll('"','')===font&&f.status==='loaded'))
 }))
 const first=await bubble.textContent()
 assert.equal(first,JSON.parse(read('src/data/concert.json')).voices[0][0])
 await tap('키온에게 말 걸기')
 assert.notEqual(await bubble.textContent(),first)
 await step(3400)
 assert(await bubble.isVisible())
 await step(3450)
 assert(await bubble.isHidden())
 await step(6700)
 assert(await bubble.isHidden(),'do not immediately interrupt a tap with automatic chatter')
 for(let i=0;i<20&&await bubble.isHidden();i++)await step(900)
 assert(await bubble.isVisible(),'automatic chatter did not resume')
 await tap('설정')
 const option=p.getByRole('button',{name:'로비 자동 대사',exact:true})
 await option.tap()
 assert.equal(await option.getAttribute('aria-pressed'),'false')
 await p.emulateMedia({reducedMotion:'reduce'})
 const stage=async(pilot=0,cleared=4,xp=0)=>fixture({characters:['키온','틴트','리프'],run:{pilot,cleared,best:cleared,weapon:-1,xp}})
 await stage(0)
 await step(4000)
 assert(await bubble.isHidden(),'muted preference should survive refresh')
 await tap('설정')
 assert.equal(await option.getAttribute('aria-pressed'),'false')
 await tap('돌아가기')
 const change=async id=>{
  await tab(1);await tap('대원')
  await p.locator('.crew-room .catalog button').nth(id).tap()
  assert((await p.locator('.crew-voice').textContent()).includes(crew[id].persona))
  await tap(crew[id].name+' 선택')
  await tap('창 닫기');await tap('뒤로가기');await step(100)
 }
 for(const [id,width,height] of [[0,320,568],[1,360,640],[2,390,844]]){
  const {name,facts,personal}=crew[id],trivia=new Set(Object.values(facts).flat())
  await p.setViewportSize({width,height})
  if(id)await change(id)
  await step(1350)
  const prev=await saved()
  const r=await talk.boundingBox()
  assert(r.width>=44&&r.height>=44)
  await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
  assert.equal(await talk.getAttribute('aria-label'),name+'에게 말 걸기')
  assert(await bubble.isVisible(),'touch the actual running pilot')
  const result=await talk.evaluate(btn=>{
   const q=x=>document.querySelector('.city-run '+x),node=q('.pilot-bubble')
   const lines=[node.textContent]
   const bounds=x=>x.getBoundingClientRect()
   const hit=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
   const lane=bounds(document.querySelector('.city-run'))
   const obstacles=['.map-open','.gate-track','.pilot-unit','.mob-hp','.pilot-skill','.lane-skill','.field-guide','.reserved-rank']
    .map(q).filter(e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility==='visible').map(bounds)
   const bad=[]
   for(let i=1;i<=200;i++){
    btn.click()
    lines.push(node.textContent)
    if(i>100)continue
    const r=bounds(node),range=document.createRange()
    range.selectNodeContents(node)
    if(range.getBoundingClientRect().bottom>r.bottom+1||r.left<lane.left||r.right>lane.right||
       obstacles.some(o=>hit(r,o)))bad.push(node.textContent)
   }
   return {lines,bad,motion:node.getAnimations().length}
  })
  const {lines}=result
  assert.deepEqual(result.bad,[],'clipped or obstructed in '+width+'px')
  assert.equal(result.motion,0)
  assert.deepEqual(await saved(),prev,'tap must not spend currency or change progression')
  for(const offset of [0,100]){
   const cycle=lines.slice(offset,offset+100)
   assert.deepEqual(new Set(cycle),new Set([...personal,...trivia]))
   for(let i=0;i<100;i+=5)assert.equal(cycle.slice(i,i+5).filter(l=>trivia.has(l)).length,2)
  }
  assert(lines.every((l,i)=>!i||lines[i-1]!==l))
  assert.equal(await p.locator('.pilot-bubble').count(),1)
  assert.equal(await p.locator('.pilot-talk').count(),1)
 }
 // Leader name sits beneath the enemy on both short and tall phones.
 for(const [cleared,width,height,label] of [[0,320,568,'보스까지 4구역'],[4,360,640,'보스전'],[29,412,702,'챕터 보스'],[299,430,932,'챕터 보스']]){
  await p.setViewportSize({width,height});await stage(0,cleared);await step(cleared?1180:600)
  assert.equal(await p.locator('.gate-boss span').textContent(),label)
  await talk.tap()
  const ok=await p.evaluate(()=>{
   const title=document.querySelector('.unit:not([data-motion="death"]) b:not(:empty)')
   if(!title)return false
   const r=title.getBoundingClientRect(),enemy=title.parentElement.getBoundingClientRect()
   const route=document.querySelector('.home .route').getBoundingClientRect()
   return r.width>0&&r.top>=enemy.bottom-.5&&r.bottom<route.top&&r.right<=route.right+1
  })
  assert(ok,'enemy name misplaced on '+width+'px')
 }
 await tap('설정');await option.tap();await tap('돌아가기')
 assert.equal(await p.locator('.pilot-talk').count(),1)
 await p.setViewportSize({width:320,height:568})
 const radio=JSON.parse(read('src/data/radio.json'))
 assert.equal(radio.flat().length,20)
 for(const cleared of [5,15]){
  const msg=radio[0][cleared===5?0:1]
  await stage(0,cleared)
  await step(3500)
  assert((await bubble.textContent()).includes(msg.ask))
  assert(await bubble.evaluate(el=>el.classList.contains('incoming')))
  if(cleared===5){
   await step(5100)
   assert.equal(await bubble.textContent(),msg.reply)
  }else{
   await talk.tap()
   const manual=await bubble.textContent()
   await step(4900)
   assert.equal(await bubble.textContent(),manual)
   assert.notEqual(manual,msg.reply)
  }
 }
 // The longest chapter title, a two-sentence line and live reward notices
 // share a very small street. Exercise the same controls a player uses.
 await p.emulateMedia({reducedMotion:'no-preference'})
 await fixture({...fresh,characters:crew.map(c=>c.name),cutGuide:true,lesson:'done',album:{intro:true},gold:100000,up:[9,99,0,0,0,0],
  run:{xp:9000,cleared:88,best:1288,difficulty:4,pilot:0}})
 await step(3780)
 const line=await bubble.textContent()
 assert.equal(line,JSON.parse(read('src/data/concert.json')).chapters[2].encore[0])
 assert.equal(await p.locator('.gate-step.passed').count(),3)
 assert.equal(await p.locator('.gate-step.here').count(),1)
 assert.equal(await p.locator('.gate-boss span').textContent(),'다음은 보스')
 for(const [width,height] of [[320,568],[390,844],[512,910],[1440,900]]){
  await p.setViewportSize({width,height})
  const clear=await p.evaluate(()=>{
   const bounds=q=>document.querySelector('.city-run '+q).getBoundingClientRect()
   const header=bounds('.map-open'),bubble=bounds('.pilot-bubble'),line=bounds('.pilot-line')
   const title=bounds('h2'),number=bounds('.map-open small')
   return header.height>=44&&number.right<title.left&&title.right<header.right-6&&
    header.bottom<bubble.top&&bubble.bottom<bounds('.pilot-unit').top&&
    line.top>=bubble.top&&line.bottom<=bubble.bottom&&
    bounds('.field-guide').right<=header.left&&header.right<=bounds('.ticket-tab').left
  })
  assert(clear,'stage and dialogue overlap at '+width)
 }
 await p.setViewportSize({width:320,height:568})
 const train=async i=>{
  await p.locator('.training-row[data-stat="'+i+'"] [data-count="1"]').tap()
  await step(180)
 }
 await train(0)
 const small=p.locator('.rush-award.beside-dialogue')
 assert(await small.isVisible()&&await bubble.isVisible())
 const speech=await bubble.boundingBox(),toast=await small.boundingBox()
 assert(speech.x+speech.width<toast.x)
 await step(3600)
 await train(1)
 assert(await p.locator('.rush-award[data-size="1"]').isVisible())
 assert(await bubble.isHidden())
 await step(1760)
 assert(await bubble.isVisible())
 assert.equal(await bubble.textContent(),line)
 await step(1000)
 assert(await bubble.isVisible(),'give the interrupted line time to finish')
 await tap('스테이지 맵')
 assert(await p.locator('.stage-map').isVisible())
 console.log('300 original lines, 2 shuffled cycles per pilot, radio, touch, mute, stage progress, award interruptions and map passed')
 assert.deepEqual(errors,[])
}finally{await b.close()}
