import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
const cdn=readFileSync('src/cloud.ts','utf8').match(/const cdn='([^']+)'/)[1]
const local=process.env.RANK_TEST_ORIGIN||'http://127.0.0.1:5268'
assert.equal(new URL(local).hostname,'127.0.0.1')
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 await p.goto(local+'/')
 let timer
 const report=await Promise.race([new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('emulator timeout')),25000);timer.unref()}),p.evaluate(async cdn=>{
  const {initializeApp}=await import(cdn+'/firebase-app.js')
  const F=await import(cdn+'/firebase-firestore.js')
  const player=(uid,provider='google.com')=>{
   const db=F.getFirestore(initializeApp({projectId:'demo-neon-ranking'},uid))
   F.connectFirestoreEmulator(db,'127.0.0.1',9097,uid?{mockUserToken:{sub:uid,firebase:{sign_in_provider:provider}}}:{})
   return db
  }
  const {rankStore,rankId}=await import('/src/infrastructure/ranking.ts')
  const uid='test-a-'+crypto.randomUUID(),other='test-b-'+crypto.randomUUID()
  const db=player(uid),db2=player(other),anon=player('none','anonymous')
  const pid=await rankId(uid),cid=await rankId(other)
  const save=(db,id=uid)=>F.doc(db,'neonRushProgress',id)
  const row=(db,id=pid)=>F.doc(db,'neonRushRanks',id)
  const board=db=>F.collection(db,'neonRushRanks')
  const source={revision:1,payload:'{"version":4}'}
  const card={stage:47,power:5800,runs:12,wins:2,pilot:1}
  const push=(d,rev,card,rank=card,key=pid,id=uid)=>{
   const batch=F.writeBatch(d)
   batch.set(save(d,id),{...source,rank:card,revision:rev})
   batch.set(row(d,key),rank)
   return batch.commit()
  }
  let denied=0
  async function reject(op){
   try{await op();throw Error('unexpected grant')}catch(e){
    if(e.code!=='permission-denied')throw e
    denied++
   }
  }
  await push(db,1,card)
  await push(db,2,{...card,stage:48})
  await reject(()=>F.getDocFromServer(save(db2)))
  await reject(()=>F.getDocsFromServer(F.collection(db,'neonRushProgress')))
  await reject(()=>F.getDocsFromServer(board(anon)))
  await reject(()=>F.setDoc(row(db),card))
  await reject(()=>F.deleteDoc(row(db2)))
  await reject(()=>push(db2,1,card,card,pid,other))
  await reject(()=>push(db,3,card,{...card,stage:49}))
  await reject(()=>push(db,3,card,card,cid))
  for(const fields of [{stage:1501},{power:-1},{pilot:3},{wins:13},{runs:0},{stage:'1'},{pilot:1.2},{uid},{email:'private'},{admin:true}]){
   await reject(()=>push(db,3,{...card,...fields}))
  }
  await reject(()=>F.updateDoc(save(db),{revision:5}))
  await reject(()=>F.updateDoc(save(db),{revision:3,payload:'x'.repeat(850001)}))
  await reject(()=>F.updateDoc(save(db),{revision:3,payload:3}))
  await reject(()=>F.setDoc(save(db),{revision:3}))
  await reject(()=>F.deleteDoc(save(db)))
  await push(db2,1,card,card,cid,other)
  const info=await rankStore(db2,F).load(other,'stage')
  if(!info.self||!(await F.getDocFromServer(row(db2))).exists())throw Error('Missing rows')
  // Existing two-field saves continue working, with exactly the same owner.
  await F.setDoc(save(db),{...source,revision:3})
  const clear=F.writeBatch(db)
  clear.set(save(db),{...source,revision:4});clear.delete(row(db));await clear.commit()
  if((await F.getDocFromServer(row(db))).exists())throw Error('stale score')
  return {denied}
 },cdn)])
 clearTimeout(timer)
 console.log('Rank projection, update, query, legacy save and reset passed.',report)
 // Exercise the actual AccountSave + Firestore Web SDK against a separate local
 // project. Only the Google account picker is replaced by a demo identity.
 const blocked=[]
 async function account(demo,profile){
 const app=await b.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true})
 app.setDefaultTimeout(12000)
 app.on('pageerror',e=>errors.push(e.message))
 await app.route(/https:\/\/[^/]*googleapis\.com\//,r=>{blocked.push(new URL(r.request().url()).hostname);return r.abort()})
 const module=(route,body)=>route.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body})
 await app.route('**/firebase-config.json',r=>r.fulfill({json:{projectId:'demo-neon-ranking',appId:'rank-test',apiKey:'fixture',authDomain:'example.invalid'}}))
 await app.route(cdn+'/firebase-auth.js',r=>module(r,`
  export function getAuth(){return {currentUser:null,async authStateReady(){}}}
  export class GoogleAuthProvider{setCustomParameters(){}}
  export async function signInWithPopup(auth){
   auth.currentUser={uid:'${demo}',email:null}
   return {user:auth.currentUser}
  }`))
 await app.route(cdn+'/firebase-firestore.js',r=>module(r,`
  import * as real from '${cdn}/firebase-firestore.js?locally'
  export * from '${cdn}/firebase-firestore.js?locally'
  window.watches=window.maxWatches=0
  export function onSnapshot(...args){
   const release=real.onSnapshot(...args)
   window.maxWatches=Math.max(window.maxWatches,++window.watches)
   return ()=>{window.watches--;release()}
  }
  export function getFirestore(app){
   if(app.options.projectId!=='demo-neon-ranking')throw Error('Expected a local project')
   const db=real.getFirestore(app)
   real.connectFirestoreEmulator(db,'127.0.0.1',9097,{mockUserToken:{sub:'${demo}',firebase:{sign_in_provider:'google.com'}}})
   return db
  }`))
 await app.addInitScript(seed=>localStorage.ag1=JSON.stringify(seed),profile)
 await app.goto(local)
 const tap=name=>app.getByRole('button',{name,exact:true}).tap()
 await tap('랭킹')
 await tap('Google로 로그인')
 await tap('게스트 진행도 가져오기')
 await app.locator('.launch').waitFor()
 return {app,tap}
 }
 const demo='qa-'+crypto.randomUUID()
 const {app,tap}=await account(demo,{version:4,run:{best:508,cleared:3,peak:20118},runs:15,wins:6})
 await tap('랭킹')
 await app.locator('.rank-mine').waitFor()
 assert.match(await app.locator('.rank-mine').innerText(),/노말 7-28/)
 await tap('전투 승리')
 await app.locator('.rank-mine strong').filter({hasText:'6승'}).waitFor()
 await tap('전투력')
 await app.locator('.rank-mine strong').filter({hasText:'20,118'}).waitFor()
 // Two serial writes to an isolated user exercise migration, salvage and
 // per-slot upgrades through the actual SDK. Never run on the live project.
 const saved=await app.evaluate(async uid=>{
  const {services}=await import('/src/cloud.ts')
  const {migrate,give,dismantle,upgrade}=await import('/src/meta.ts')
  const {encode}=await import('/src/infrastructure/profileCodec.ts')
  const client=await services(),before=await client.read(uid)
  const profile=migrate(before.payload)
  profile.gold=800;profile.alloy=250
  const a=give(profile,0,1),b=give(profile,1,1)
  profile.load[0]=a.uid
  if(!dismantle(profile,[b])||!upgrade(profile,a,1))throw Error('slot upgrade failed')
  for(let i=0;i<205;i++)give(profile,i%48)
  const revision=await client.write(uid,before.revision,encode(profile))
  const repeated=await client.write(uid,before.revision,encode(profile))
  if(repeated!==revision)throw Error('retry duplicated an accepted save')
  const next=await client.read(uid)
  if(revision!==next.revision||!JSON.parse(next.payload).packed)throw Error('missing compressed revision')
  const loaded=migrate(next.payload)
  loaded.load[0]=loaded.bag.find(g=>g.id===1).uid
  await client.write(uid,revision,encode(loaded))
  const result=migrate((await client.read(uid)).payload)
  return [result.smith.levels[0],result.smith.scrolls[0],result.gold,result.alloy,
   result.bag.find(g=>g.uid===result.load[0]).lv,result.bag.length]
 },demo)
 assert.deepEqual(saved,[1,3,800,248,1,206])
 // Simulate an old two-field client that saved after the initial import.
 // Replacing its progress with an unplayed slot must also remove the card.
 const cleared=await app.evaluate(async({uid,cdn})=>{
  const {services}=await import('/src/cloud.ts')
  const {initial}=await import('/src/meta.ts')
  const {encode}=await import('/src/infrastructure/profileCodec.ts')
  const {getApp}=await import(cdn+'/firebase-app.js')
  const F=await import(cdn+'/firebase-firestore.js?locally')
  const client=await services()
  const doc=await client.read(uid)
  const db=F.getFirestore(getApp())
  if(!doc.rank||db.app.options.projectId!=='demo-neon-ranking')throw Error('test record missing')
  await F.setDoc(F.doc(db,'neonRushProgress',uid),{payload:doc.payload,revision:doc.revision+1})
  await client.write(uid,doc.revision+1,encode(initial()))
  return !(await client.rankings(uid,'stage')).self
 },{uid:demo,cdn})
 assert(cleared,'old client ranking was not cleared')
 await app.close()
 // No test-mode commands: let the real lobby play three ordinary rounds.
 const uid='round-'+crypto.randomUUID()
 const {app:idle,tap:press}=await account(uid,{version:4,lesson:'done',album:{intro:true},run:{best:0,cleared:0}})
 const waitForRound=async n=>{
  await idle.waitForFunction(({uid,n})=>{
   const k='neonrush:'+uid,p=JSON.parse(localStorage.getItem(k))
   return p?.run.best>=n&&!localStorage.getItem(k+':pending')
  },{uid,n},{timeout:30000})
  const state=await idle.evaluate(async uid=>{
   const {services}=await import('/src/cloud.ts')
   const client=await services(),snapshot=await client.read(uid)
   const key='neonrush:'+uid,local=localStorage.getItem(key)
   const {run,gold}=JSON.parse(local)
   const self=(await client.rankings(uid,'stage')).self
   return {exact:snapshot.payload===local,revision:snapshot.revision,stage:run.best,
    peak:run.peak,xp:run.xp,gold,rank:snapshot.rank?.stage,power:self?.power,listed:self?.stage}
  },uid)
  assert(state.exact)
  assert.deepEqual([state.stage,state.rank,state.listed,state.power],[n,n,n,state.peak])
  assert(state.gold>=8*n&&state.xp>=40*n)
  return state.revision
 }
 const r1=await waitForRound(1)
 await press('랭킹')
 const me=idle.locator('.rank-mine strong')
 await me.filter({hasText:'이지 1-1'}).waitFor()
 const r2=await waitForRound(2)
 await me.filter({hasText:'이지 1-2'}).waitFor()
 const r3=await waitForRound(3)
 await me.filter({hasText:'이지 1-3'}).waitFor()
 assert(r1<r2&&r2<r3)
 console.log('Live 1-1, 1-2, 1-3: rewards, local and server bytes, ranking, automatic visible updates passed.',[r1,r2,r3])
 await idle.context().setOffline(true)
 await idle.waitForFunction(uid=>{
  const k='neonrush:'+uid,journal=JSON.parse(localStorage.getItem(k+':pending'))
  return !navigator.onLine&&journal&&JSON.parse(journal.payload).run.best===4&&journal.payload===localStorage.getItem(k)
 },uid,{timeout:30000})
 assert.equal(await idle.evaluate(uid=>Number(localStorage.getItem('neonrush:'+uid+':revision')),uid),r3)
 await idle.context().setOffline(false)
 const r4=await waitForRound(4)
 await me.filter({hasText:'이지 1-4'}).waitFor()
 assert.equal(r4,r3+1)
 console.log('Offline 1-4 journal, automatic reconnect and leaderboard recovery passed.',r4)
 await me.tap()
 await idle.locator('.rank-detail').waitFor()
 const position=()=>idle.locator('.rank-mine em').evaluate(e=>parseInt(e.textContent,10))
 const initialPlace=await position()
 await idle.evaluate(async cdn=>{
  const {initializeApp}=await import(cdn+'/firebase-app.js'),F=await import(cdn+'/firebase-firestore.js?locally')
  const {rankId}=await import('/src/infrastructure/ranking.ts')
  const uid='competitor-'+crypto.randomUUID()
  const db=F.getFirestore(initializeApp({projectId:'demo-neon-ranking'},uid))
  F.connectFirestoreEmulator(db,'127.0.0.1',9097,{mockUserToken:{sub:uid,firebase:{sign_in_provider:'google.com'}}})
  const rank={stage:6,power:300,runs:0,wins:0,pilot:0},batch=F.writeBatch(db)
  batch.set(F.doc(db,'neonRushProgress',uid),{revision:1,payload:JSON.stringify({version:4,run:{best:6}}),rank})
  batch.set(F.doc(db,'neonRushRanks',await rankId(uid)),rank)
  await batch.commit()
 },cdn)
 await idle.waitForFunction(place=>parseInt(document.querySelector('.rank-mine em')?.textContent,10)===place+1,initialPlace)
 assert.equal(await position(),initialPlace+1)
 assert.equal(await me.innerText(),'이지 1-4')
 await press('창 닫기')
 await press('전투력')
 await me.waitFor()
 await press('로비')
 await idle.waitForFunction(()=>window.watches===0)
 assert.equal(await idle.evaluate(()=>window.maxWatches),1)
 console.log('Opponent updates, one visible subscription at most, zero subscriptions after exit passed.')
 assert.deepEqual(blocked,[])
 console.log('Guest to signed-in account and all three boards passed with the Firestore emulator.')
 assert.deepEqual(errors,[])
}finally{await b.close()}
