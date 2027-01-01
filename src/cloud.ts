import {encode,cloudLimit,byteSize} from './infrastructure/profileCodec'
import {rankStore,type WatchBoard,type BoardFeed} from './infrastructure/ranking'
import {sameScore,scorecard,type Board,type Scorecard,type Standings} from './domain/ranking'
import {migrate, type Profile} from './meta'

type Config = {apiKey:string; authDomain:string; projectId:string; appId:string}
type Snapshot = {revision:number; payload:string; rank?:Scorecard}
type User = {uid:string; email:string|null; getIdToken():Promise<string>}
type Auth = {currentUser:User|null; authStateReady():Promise<void>}
type Document = {exists():boolean; data():unknown}
type Transaction = {get(ref:unknown):Promise<Document>; set(ref:unknown, value:Snapshot|Scorecard):void; delete(ref:unknown):void}
type Services = {
 auth:Auth
 login():Promise<User>
 logout():Promise<void>
 read(uid:string):Promise<Snapshot|null>
 write(uid:string, expected:number, payload:string, confirmed?:(changed:boolean,deferred:boolean)=>void):Promise<number>
 rankings(uid:string,key:Board):Promise<Standings>
 watch(uid:string,...args:Parameters<WatchBoard>):BoardFeed
}
export class SaveConflict extends Error {}

function decode(document:Document):Snapshot|null {
 if(!document.exists())return null
 const value=document.data() as Snapshot
 if(!Number.isSafeInteger(value?.revision)||value.revision<1||typeof value.payload!=='string')throw Error('클라우드 저장 형식을 확인하세요.')
 migrate(value.payload)
 return value
}

let loading:Promise<Services>|undefined
export function services(){
 return loading??=connect().catch(error=>{loading=undefined;throw error})
}

async function connect():Promise<Services>{
 if(location.protocol==='file:')throw Error('Google 로그인은 웹 서버로 실행한 게임에서 사용할 수 있습니다.')
 const response=await fetch(new URL('./firebase-config.json',document.baseURI),{cache:'no-cache'})
 if(!response.ok)throw Error('Firebase 웹 앱 설정이 필요합니다.')
 const config=await response.json() as Config
 if(!config.apiKey||!config.authDomain||!config.projectId||!config.appId)throw Error('Firebase 웹 앱 설정이 필요합니다.')
 const cdn='https://www.gstatic.com/firebasejs/13.5.1'
 const [appSdk,authSdk,dbSdk]=await Promise.all([
 import(/* @vite-ignore */ cdn+'/firebase-app.js'),
 import(/* @vite-ignore */ cdn+'/firebase-auth.js'),
 import(/* @vite-ignore */ cdn+'/firebase-firestore.js'),
 ])
 const app=appSdk.initializeApp(config)
 const auth:Auth=authSdk.getAuth(app)
 const db=dbSdk.getFirestore(app)
 const ref=(uid:string)=>dbSdk.doc(db,'neonRushProgress',uid)
 const board=rankStore(db,dbSdk)
 return {
 auth,
 async login(){
 await auth.authStateReady()
 if(auth.currentUser)return auth.currentUser
 const provider=new authSdk.GoogleAuthProvider()
 provider.setCustomParameters({prompt:'select_account'})
 return (await authSdk.signInWithPopup(auth,provider)).user
 },
 logout:()=>authSdk.signOut(auth),
 async read(uid){return decode(await dbSdk.getDocFromServer(ref(uid)))},
 rankings:board.load,
 watch:board.watch,
 async write(uid,expected,payload,confirmed){
  const rank=scorecard(migrate(payload))
  const commit=(publish:boolean)=>dbSdk.runTransaction(db,async (transaction:Transaction)=>{
   const document=ref(uid)
   const current=decode(await transaction.get(document))
   // The server can commit a transaction just before the connection drops.
   // An identical retry acknowledges that exact write, never a different save.
   if(current?.revision===expected+1&&current.payload===payload)return {revision:current.revision,changed:true,deferred:!!rank&&!current.rank}
   if((current?.revision??0)!==expected)throw new SaveConflict('다른 기기의 저장이 더 최신입니다.')
   const revision=expected+1
   // Older clients and historical imports can have a card without a rank
   // field on the private save. Clear that card if a new save replaces it.
   const clearLegacy=publish&&!rank&&current&&!current.rank&&scorecard(migrate(current.payload))
   const changed=publish&&(!!clearLegacy||!sameScore(current?.rank,rank))
   if(changed){
    const target=await board.document(uid)
    if(rank)transaction.set(target,rank)
    else transaction.delete(target)
   }
   transaction.set(document,publish&&rank?{revision,payload,rank}:{revision,payload})
   return {revision,changed,deferred:!publish}
  })
  // During a rules rollout, a rejected leaderboard projection must never
  // strand a player's save. A later write can retry the missing projection.
  let receipt:{revision:number,changed:boolean,deferred:boolean}
  try{receipt=await commit(true)}
  catch(e){
   if((e as {code?:string})?.code!=='permission-denied'||!rank)throw e
   receipt=await commit(false)
  }
  confirmed?.(receipt.changed,receipt.deferred)
  return receipt.revision
 },
 }
}

type Pending = {base:number; payload:string}

// A small persistent receipt for an in-flight upload. The main journal is
// free to hold later rounds, even if the tab closes before the reply arrives.
async function receiptKey({base,payload}:Pending){
 if(!globalThis.crypto?.subtle)return ''
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload))
 return base+':'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
}

export class AccountSave {
 readonly key:string
 private task:Promise<void>|undefined
 private feed?:BoardFeed
 rankDeferred=false
 conflict=false
 waiting=false
 constructor(private client:Services,readonly user:User){
 this.key='neonrush:'+user.uid
 }
 private get journalKey(){return this.key+':pending'}
 private get receipt(){return this.key+':sending'}
 // Never replace an oversize device save with the last successful remote upload.
 get localOnly(){
  const payload=localStorage.getItem(this.key)
  return !!payload&&byteSize(payload)>cloudLimit
 }
 get pending():Pending|null{
 return JSON.parse(localStorage.getItem(this.journalKey)||'null')
 }
 stage(profile:Profile, revision:number){
 if(profile.growth?.lab)throw Error('모의 구매가 있는 진행도는 기기에서만 사용할 수 있어요.')
 this.stagePayload(encode(profile),revision)
 }
 stagePayload(payload:string,revision=this.pending?.base??this.revision){
 if(byteSize(payload)>cloudLimit)throw Error('클라우드 저장 크기 한도에 도달했습니다.')
 localStorage.setItem(this.journalKey,JSON.stringify({base:revision,payload}))
 this.waiting=true
 }
 read(){return this.client.read(this.user.uid)}
 watchRankings:WatchBoard=(key,update,failed)=>{
  let closed=false,feed:BoardFeed|undefined
  if(this.conflict){failed();return ()=>{}}
  void this.flush().then(()=>{
   if(!closed)this.feed=feed=this.client.watch(this.user.uid,key,update,failed)
  }).catch(()=>{if(!closed)failed()})
  return ()=>{closed=true;feed?.close();if(feed===this.feed)this.feed=undefined}
 }
 logout(){return this.client.logout()}
 flush():Promise<void>{
 if(this.task)return this.task
 if(!this.pending)return Promise.resolve()
 return this.task=this.upload().then(()=>{
  this.task=undefined
  // A new round may have staged a save between the last await and this callback.
  if(this.pending)return this.flush()
 },error=>{this.task=undefined;throw error})
 }
 private acknowledge(sent:Pending,revision:number,receipt:string){
  const latest=this.pending
  if(latest?.base===sent.base){
   if(latest.payload===sent.payload)localStorage.removeItem(this.journalKey)
   else localStorage.setItem(this.journalKey,JSON.stringify({...latest,base:revision}))
  }
  if(this.revision<revision)localStorage.setItem(this.key+':revision',String(revision))
  if(receipt&&localStorage.getItem(this.receipt)===receipt)localStorage.removeItem(this.receipt)
 }
 private async upload(){
  let changed=false
  const confirmed=(updated:boolean,deferred:boolean)=>{
   changed ||= updated
   this.rankDeferred=deferred
  }
  try{
   let sent:Pending|null
   while((sent=this.pending)){
    const receipt=await receiptKey(sent)
    const prior=localStorage.getItem(this.receipt)
    if(receipt&&prior?.startsWith(sent.base+':')&&prior!==receipt){
     // A newer local round superseded an upload with no acknowledgement.
     // Only advance its base if the server confirms our own previous payload.
     const remote=await this.read()
     if(remote?.revision===sent.base+1&&await receiptKey({base:sent.base,payload:remote.payload})===prior){
      confirmed(true,!remote.rank&&!!scorecard(migrate(remote.payload)))
      this.acknowledge({base:sent.base,payload:remote.payload},remote.revision,prior)
      continue
     }
    }
    if(receipt)localStorage.setItem(this.receipt,receipt)
    const revision=await this.client.write(this.user.uid,sent.base,sent.payload,confirmed)
    this.acknowledge(sent,revision,receipt)
   }
   this.conflict=false
   this.waiting=false
  }catch(error){
   this.conflict=error instanceof SaveConflict
   this.waiting=true
   throw error
  }
  if(changed)this.feed?.refreshOwn()
 }
 useRemote(snapshot:Snapshot){
 const profile=migrate(snapshot.payload)
 const pending=this.pending
 if(pending)localStorage.setItem(this.key+':backup',pending.payload)
 localStorage.setItem(this.key,snapshot.payload)
 localStorage.setItem(this.key+':revision',String(snapshot.revision))
 localStorage.removeItem(this.journalKey)
 localStorage.removeItem(this.receipt)
 this.rankDeferred=!snapshot.rank&&!!scorecard(profile)
 this.conflict=false
 this.waiting=false
 return profile
 }
 get revision(){return Number(localStorage.getItem(this.key+':revision')||0)}
}
