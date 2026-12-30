import {encode,cloudLimit,byteSize} from './infrastructure/profileCodec'
import {rankStore} from './infrastructure/ranking'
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
 write(uid:string, expected:number, payload:string):Promise<number>
 rankings(uid:string,key:Board):Promise<Standings>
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
 async write(uid,expected,payload){
  const rank=scorecard(migrate(payload))
  const commit=(publish:boolean)=>dbSdk.runTransaction(db,async (transaction:Transaction)=>{
   const document=ref(uid)
   const current=decode(await transaction.get(document))
   if((current?.revision??0)!==expected)throw new SaveConflict('다른 기기의 저장이 더 최신입니다.')
   const revision=expected+1
   // Older clients and historical imports can have a card without a rank
   // field on the private save. Clear that card if a new save replaces it.
   const clearLegacy=publish&&!rank&&current&&!current.rank&&scorecard(migrate(current.payload))
   if(publish&&(clearLegacy||!sameScore(current?.rank,rank))){
    const target=await board.document(uid)
    if(rank)transaction.set(target,rank)
    else transaction.delete(target)
   }
   transaction.set(document,publish&&rank?{revision,payload,rank}:{revision,payload})
   return revision
  })
  // During a rules rollout, a rejected leaderboard projection must never
  // strand a player's save. A later write can retry the missing projection.
  try{return await commit(true)}
  catch(e){
   if((e as {code?:string})?.code!=='permission-denied'||!rank)throw e
   return commit(false)
  }
 },
 }
}

type Pending = {base:number; payload:string}

export class AccountSave {
 readonly key:string
 private task:Promise<void>|undefined
 conflict=false
 waiting=false
 constructor(private client:Services,readonly user:User){
 this.key='neonrush:'+user.uid
 }
 private get journalKey(){return this.key+':pending'}
 // Never replace an oversize device save with the last successful remote upload.
 get localOnly(){
  const payload=localStorage.getItem(this.key)
  return !!payload&&byteSize(payload)>cloudLimit
 }
 get pending():Pending|null{
 return JSON.parse(localStorage.getItem(this.journalKey)||'null')
 }
 stage(profile:Profile, revision:number){
 const payload=encode(profile)
 if(byteSize(payload)>cloudLimit)throw Error('클라우드 저장 크기 한도에 도달했습니다.')
 localStorage.setItem(this.journalKey,JSON.stringify({base:revision,payload}))
 this.waiting=true
 }
 read(){return this.client.read(this.user.uid)}
 async rankings(key:Board){
  if(this.conflict)throw new SaveConflict('저장 충돌을 먼저 해결해 주세요.')
  await this.flush()
  return this.client.rankings(this.user.uid,key)
 }
 logout(){return this.client.logout()}
 flush(){
 return this.task??=this.upload().finally(()=>{this.task=undefined})
 }
 private async upload(){
 while(this.pending){
 const sent=this.pending
 try{
 const revision=await this.client.write(this.user.uid,sent.base,sent.payload)
 const latest=this.pending
 if(latest?.base===sent.base&&latest.payload===sent.payload){
 localStorage.removeItem(this.journalKey)
 }else if(latest?.base===sent.base){
 localStorage.setItem(this.journalKey,JSON.stringify({...latest,base:revision}))
 }
 localStorage.setItem(this.key+':revision',String(revision))
 }catch(error){
 this.conflict=error instanceof SaveConflict
 this.waiting=true
 throw error
 }
 }
 this.conflict=false
 this.waiting=false
 }
 useRemote(snapshot:Snapshot){
 const profile=migrate(snapshot.payload)
 const pending=this.pending
 if(pending)localStorage.setItem(this.key+':backup',pending.payload)
 localStorage.setItem(this.key,snapshot.payload)
 localStorage.setItem(this.key+':revision',String(snapshot.revision))
 localStorage.removeItem(this.journalKey)
 this.conflict=false
 this.waiting=false
 return profile
 }
 get revision(){return Number(localStorage.getItem(this.key+':revision')||0)}
}
