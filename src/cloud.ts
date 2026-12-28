import {encode} from './infrastructure/profileCodec'
import {migrate, type Profile} from './meta'

type Config = {apiKey:string; authDomain:string; projectId:string; appId:string}
type Snapshot = {revision:number; payload:string}
type User = {uid:string; email:string|null}
type Auth = {currentUser:User|null; authStateReady():Promise<void>}
type Document = {exists():boolean; data():unknown}
type Transaction = {get(ref:unknown):Promise<Document>; set(ref:unknown, value:Snapshot):void}
type Services = {
 auth:Auth
 login():Promise<User>
 logout():Promise<void>
 read(uid:string):Promise<Snapshot|null>
 write(uid:string, expected:number, payload:string):Promise<number>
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
 write(uid,expected,payload){
 return dbSdk.runTransaction(db,async (transaction:Transaction)=>{
 const document=ref(uid)
 const current=decode(await transaction.get(document))
 if((current?.revision??0)!==expected)throw new SaveConflict('다른 기기의 저장이 더 최신입니다.')
 const revision=expected+1
 transaction.set(document,{revision,payload})
 return revision
 })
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
 get pending():Pending|null{
 return JSON.parse(localStorage.getItem(this.journalKey)||'null')
 }
 stage(profile:Profile, revision:number){
 const payload=encode(profile)
 if(new Blob([payload]).size>850000)throw Error('클라우드 저장 크기 한도에 도달했습니다.')
 localStorage.setItem(this.journalKey,JSON.stringify({base:revision,payload}))
 this.waiting=true
 }
 read(){return this.client.read(this.user.uid)}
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
