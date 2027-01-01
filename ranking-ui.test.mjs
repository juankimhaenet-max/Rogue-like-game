import {chromium} from 'playwright-core'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {replay} from './server/replay.bundle.mjs'

// Everything below is a disposable browser fixture. No requests to Firebase.
const origin=process.env.RANK_TEST_ORIGIN||process.env.TEST_ORIGIN||'http://127.0.0.1:5268'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(7000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const now=new Date('2026-12-30T08:00:00Z')
 await p.clock.install({time:now})
 await p.clock.pauseAt(new Date(+now+1000))
 const step=ms=>p.clock.runFor(ms)
 const mine=createHash('sha256').update('neonrush.ranks.v1/runner').digest('hex')
 const tap=name=>p.getByRole('button',{name,exact:true}).tap()
 const $=s=>p.locator(s)
 await p.route('**/firebase-config.json',r=>r.fulfill({json:{projectId:'demo-ranks',apiKey:'fixture',authDomain:'fixture.invalid',appId:'fixture'}}))
 await p.route(/https:\/\/[^/]*googleapis\.com\//,r=>r.abort())
 const modules={
  'firebase-app.js':'export const initializeApp=()=>({})',
  'firebase-auth.js':`
  export function getAuth(){return {currentUser:null,async authStateReady(){}}}
  export class GoogleAuthProvider{setCustomParameters(){}}
  export async function signInWithPopup(auth){
   auth.currentUser={uid:'runner',email:'test@fixture.invalid',async getIdToken(){return 'fixture-identity'}}
   return {user:auth.currentUser}
  }`,
  'firebase-firestore.js':`
  window.writes=0
  window.rows=[]
  window.fetches=0
  window.remote={revision:8,payload:JSON.stringify({
   version:4,wins:5,runs:18,run:{best:506,difficulty:1,cleared:206,pilot:0,peak:22134},
   identity:{name:'비공개닉네임'}
  })}
  export const getFirestore=()=>({})
  export const doc=(db,name,id)=>({name,id}),collection=(db,name)=>name
  const snapshot=(id,row)=>({id,exists:()=>!!row,data:()=>row})
  export async function getDocFromServer(ref){
   if(ref.name==='neonRushProgress')return snapshot(ref.id,window.remote)
   return snapshot(ref.id,window.rows.find(row=>row.id===ref.id)?.card)
  }
  export async function runTransaction(db,callback){
   const ops=[]
   const result=await callback({get:getDocFromServer,set:(r,d)=>ops.push([r,d])})
   if(window.rejectRank&&ops.some(([ref])=>ref.name==='neonRushRanks'))throw {code:'permission-denied'}
   for(const [ref,data] of ops){
    if(ref.name==='neonRushProgress')window.remote=data
    else{
     window.writes++
     window.rows=window.rows.filter(x=>x.id!==ref.id)
     window.rows.push({id:ref.id,card:data})
    }
   }
   return result
  }
  export const query=(c,...a)=>Object.assign({},...a)
  export const where=(key,op,value)=>({key,value}),limit=n=>({n}),orderBy=(key,direction)=>({direction})
  const matching=q=>window.rows.filter(x=>x.card[q.key]>q.value).sort((a,b)=>b.card[q.key]-a.card[q.key]||b.id.localeCompare(a.id))
  export async function getDocsFromServer(q){
   window.fetches++
   if(window.failure)throw Error('offline')
   if(window.slow===q.key)await new Promise(resolve=>window.releaseQuery=resolve)
   return {docs:matching(q).slice(0,q.n).map(x=>snapshot(x.id,x.card))}
  }
  export async function getCountFromServer(q){return {data:()=>({count:matching(q).length})}}
  `
 }
 await p.route('https://www.gstatic.com/firebasejs/**',r=>r.fulfill({contentType:'text/javascript',
  headers:{'access-control-allow-origin':'*'},body:modules[new URL(r.request().url()).pathname.split('/').pop()]}))
 await p.goto(origin)
 await tap('게스트로 시작');await step(180)
 const open=async()=>{await tap('랭킹');await step(220)}
 const home=async()=>{await tap('로비');await step(200)}
 await open()
 assert(await $('[data-guest]').isVisible())
 assert.equal(await $('[data-result]').count(),0)
 assert.match(await $('.rank-personal').innerText(),/로그인 후 TOP 100/)
 await tap('검증전')
 assert(await $('.league-intro').isVisible())
 await tap('전투력');assert.equal(await $('.rank-vacant,[data-result]').count(),0)
 await tap('전투 승리');assert.match(await $('.rank-poster strong').innerText(),/0승/)
 await tap('Google로 로그인')
 await tap('Google 계정 진행도 불러오기')
 await $('.launch').waitFor()
 await p.evaluate(()=>document.fonts.ready)
 await step(380)
 await open()
 await $('.rank-mine').waitFor()
 assert.equal(await p.evaluate(()=>window.rows[0].id),mine)
 const actual=await p.evaluate(()=>window.rows[0].card)
 assert.deepEqual(actual,{stage:506,wins:5,runs:18,power:22134,pilot:0})
 assert.equal(await p.evaluate(()=>window.writes),1)
 {
 const week=2975
 let sent=0,posted,clientError
 const rows=Array.from({length:100},(_,i)=>({place:i+1,id:i===99?mine:createHash('sha256').update(String(i)).digest('hex'),points:10000-i}))
 await p.route('**/api/league',async route=>{
  try{
   const req=route.request(),body=req.postDataJSON()
   assert.equal(req.headers().authorization,'Bearer fixture-identity')
   assert.equal(body.uid,'runner')
   if(body.action==='board')return route.fulfill({json:{week,rows,self:rows[99]}})
   if(body.action==='start')return route.fulfill({json:{week,ticket:'fixture'}})
   assert.equal(body.action,'finish');assert.equal(body.ticket,'fixture')
   assert.equal(body.points,undefined);sent++
   if(sent===1){posted=body;return route.abort()}
   assert.deepEqual(body,posted)
   const result=replay(week,body.inputs)
   assert(result?.cleared)
   return route.fulfill({json:{points:result.points,best:9901,updated:false}})
  }catch(e){clientError=e;return route.abort()}
 })
 await tap('검증전')
 await $('.league-rows .is-me').waitFor()
 assert.equal(await $('.league-rows>div').count(),100)
 for(const [width,height]of [[390,844],[320,568]]){
  await p.setViewportSize({width,height})
  await step(200)
  assert(await $('.rank-room').evaluate(e=>[...e.querySelectorAll('article,nav,nav button,.rank-toolbar,.league-intro,.league-rows,.rank-personal')].every(n=>n.scrollWidth<=n.clientWidth+2)))
  assert(await $('.rank-personal button').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight))
  if(process.env.LEAGUE_SHOTS)await p.screenshot({path:'reports/verified-'+width+'.png'})
 }
 await tap('마지막 순위로 이동');await step(110)
 assert(await $('.league-rows .is-me').evaluate(e=>e.getBoundingClientRect().bottom<innerHeight))
 await tap('90초 도전 시작')
 await p.locator('.rank-room').waitFor({state:'detached'})
 await step(90800)
 await $('.server-review p').filter({hasText:'다시 보낼'}).waitFor()
 await tap('검증전 순위')
 await tap('완주 기록 다시 보내기')
 await $('.rank-personal p').filter({hasText:'검증 완료'}).waitFor()
 assert(!clientError,String(clientError));assert.equal(sent,2)
 assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.endsWith(':league-retry')).length),0)
 assert.equal(await p.evaluate(()=>JSON.parse(window.remote.payload).runs),18)
 await tap('진행도');await $('.rank-mine').waitFor()
 console.log('Verified challenge 90s completed, server replay, retry, guest, 100 entries, no ordinary win or currency payout')
 }
 assert.match(await $('.rank-mine').innerText(),/1위/)
 assert.equal(await $('.rank-list [data-result]').count(),1)
 const checkVacancies=async held=>{
  assert.equal(await $('.rank-list>*').count(),100)
  assert.equal(await $('.rank-list .rank-vacant').count(),100-held)
  const gaps=await $('.rank-vacant').evaluateAll(list=>list.every((e,i)=>e.tagName==='DIV'&&e.querySelector('em').textContent===String(i+Number(list[0].dataset.slotNumber))&&e.querySelector('strong').textContent==='-'&&!e.querySelector('button')))
  assert(gaps)
  await tap('마지막 순위로 이동');await step(170)
  const end=$('[data-slot-number="100"]')
  assert(await end.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=document.querySelector('.rank-personal').getBoundingClientRect().top}))
  await tap('첫 순위로 이동');await step(160)
 }
 await checkVacancies(1)
 if(process.env.LEAGUE_SHOTS)await p.screenshot({path:'reports/roster-vacant.png'})
 assert.match(await $('.rank-mine').innerText(),/노말 7-26/)
 assert(!/비공개닉네임|test@|runner/.test(await $('.rank-room').innerText()))
 await $('.rank-mine').tap()
 await step(250)
 assert.match(await $('.rank-detail .score-facts').innerText(),/22,134/)
 await tap('창 닫기');await step(150)
 await home();await open()
 assert.equal(await p.evaluate(()=>window.writes),1,'unchanged stats do not rewrite the leaderboard')
 // Simulate a server with the legacy rules. A rejected projection must not
 // block the original save, and a subsequent normal save can repair it.
 await home()
 const before=await p.evaluate(()=>{window.rejectRank=true;delete window.remote.rank;return window.remote.revision})
 await open()
 assert((await p.evaluate(()=>window.remote.revision))>before)
 assert.equal(await p.evaluate(()=>window.remote.rank),undefined)
 assert.equal(await p.evaluate(()=>localStorage.getItem('neonrush:runner:pending')),null)
 assert.match(await $('.rank-toolbar').innerText(),/순위 반영 대기/)
 await home()
 await p.evaluate(()=>window.rejectRank=false)
 await open()
 assert.deepEqual(await p.evaluate(()=>window.remote.rank),actual)
 assert.doesNotMatch(await $('.rank-toolbar').innerText(),/순위 반영 대기/)
 const rows=async (count,tied=false)=>{
  await p.evaluate(({mine,count,tied})=>{
   const own=window.rows.find(x=>x.id===mine)
   window.rows=Array.from({length:count},(_,i)=>({
    id:'ff'+i.toString(16).padStart(62,'0'),
    card:{stage:tied&&i>=99?506:1200-i,wins:16,runs:22,pilot:i%3,power:130000-i}
   })).concat(own)
  },{mine,count,tied})
  await tap('랭킹 새로고침');await step(360)
 }
 await rows(105,true)
 assert.equal(await $('[data-result]').count(),100)
 assert.match(await $('.rank-mine em').innerText(),/100위/)
 await rows(120)
 assert.match(await $('.rank-mine em').innerText(),/121위/)
 await tap('마지막 순위로 이동');await step(120)
 assert(await $('.rank-content').evaluate(e=>e.scrollTop>0))
 await tap('첫 순위로 이동');await step(120)
 assert.equal(await $('.rank-content').evaluate(e=>e.scrollTop),0)
 for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[1280,720]]){
  await p.setViewportSize({width,height});await step(160)
  const fit=await p.evaluate(()=>{
   const zone=document.querySelector('.rank-content'),mine=document.querySelector('.rank-mine')
   const y=mine.getBoundingClientRect().top
   zone.scrollTop=zone.scrollHeight
   const box=mine.getBoundingClientRect()
   const end=document.querySelector('[data-result="99"]').getBoundingClientRect()
   const checks=['.rank-room article','.rank-columns','.rank-list button','.rank-toolbar','.rank-personal','.rank-mine','.rank-content']
   return [...document.querySelectorAll(checks.join(','))].every(el=>el.scrollWidth<=el.clientWidth+1)
    &&box.top===y&&box.bottom<innerHeight&&box.height>=41.8&&end.top>=0&&end.bottom<=box.top
  })
  assert(fit,'rank page overflow '+width)
 }
 for(const key of ['진행도','전투력']){
  if(key==='전투력')await tap(key)
  await $('.rank-list [data-result="99"]').waitFor()
  const places=await $('.rank-list [data-result]').evaluateAll(a=>a.map(b=>Number(b.dataset.place)))
  assert.deepEqual(places,Array.from({length:100},(_,i)=>i+1))
  assert.equal(await $('.rank-mine em').innerText(),'121위')
  await p.setViewportSize({width:390,height:844});await step(170)
  await $('.rank-content').evaluate(e=>e.scrollTop=0);await step(140)
  if(process.env.LEAGUE_SHOTS)await p.screenshot({path:'reports/roster-'+(key==='진행도'?'stage':'power')+'.png'})
  await tap('마지막 순위로 이동');await step(110)
  const last=$('.rank-list [data-result="99"]')
  assert(await last.evaluate(el=>{
   const rect=el.getBoundingClientRect()
   return document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('button')===el
  }))
  await last.tap();await step(100)
  assert.match(await $('.rank-detail').innerText(),/100위/)
  await tap('창 닫기');await step(80)
 }
 await home();await open()
 await rows(2)
 await checkVacancies(3)
 await p.evaluate(()=>window.slow='power')
 await tap('전투력')
 await p.waitForFunction(()=>typeof window.releaseQuery==='function')
 await tap('전투 승리')
 await step(150)
 await p.evaluate(()=>window.releaseQuery())
 await step(200)
 assert.match(await $('.rank-mine').innerText(),/3위/)
 assert.match(await $('.rank-mine').innerText(),/5승/)
 assert.deepEqual(await $('.rank-list [data-place]').evaluateAll(a=>a.map(b=>b.dataset.place)),['1','1','3'])
 await p.evaluate(()=>{window.failure=true;window.slow=''})
 await tap('랭킹 새로고침');await step(220)
 assert.match(await $('.rank-toolbar').innerText(),/이전 기록/)
 await home();await open()
 await tap('다시 시도');await step(150)
 assert(await $('.rank-empty').isVisible())
 await p.evaluate(()=>window.failure=false)
 await tap('다시 시도');await step(180)
 assert(await $('.rank-list').isVisible())
 await p.evaluate(()=>{window.rows=[]})
 await tap('랭킹 새로고침');await step(220)
 await checkVacancies(0)
 assert.equal(await $('.rank-list button').count(),0)
 await home()
 await tap('설정');await tap('테스트 모드')
 await open()
 assert.match(await $('.rank-room').innerText(),/테스트 모드/)
 assert.equal(await $('[data-result]').count(),0)
 assert.deepEqual(errors,[])
 console.log('Guest, login, private alias, synchronization, 1/3/100 rows, rank 121, ties, delayed requests, offline, test isolation passed')
}finally{await b.close()}
