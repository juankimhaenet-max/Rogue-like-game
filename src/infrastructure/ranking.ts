import {boardSize,standings,validScorecard,type Board,type Competitor,type Standings} from '../domain/ranking'

export const rankCollection='neonRushRanks'
export async function rankId(uid:string){
 const bytes=new TextEncoder().encode('neonrush.ranks.v1/'+uid)
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('')
}

type Row={id:string,data():unknown}
type Page={docs:Row[],metadata:{fromCache:boolean,hasPendingWrites:boolean}}
export type WatchBoard=(key:Board,update:(table:Standings,live:boolean)=>void,failed:()=>void)=>()=>void
export type BoardFeed={close:()=>void,refreshOwn:()=>void}
type Sdk={
 doc(db:unknown,collection:string,id:string):unknown
 collection(db:unknown,name:string):unknown
 query(parent:unknown,...constraints:unknown[]):unknown
 orderBy(key:Board,order:'desc'):unknown
 where(key:Board,op:'>',score:number):unknown
 limit(n:number):unknown
 getDocsFromServer(query:unknown):Promise<{docs:Row[]}>
 onSnapshot?(query:unknown,options:{includeMetadataChanges:true},next:(page:Page)=>void,error:()=>void):()=>void
 getDocFromServer(ref:unknown):Promise<Row&{exists():boolean}>
 getCountFromServer(query:unknown):Promise<{data():{count:number}}>
}
function readRow(doc:Row):Competitor{
 const card=doc.data()
 if(!validScorecard(card)||!/^[a-f0-9]{64}$/.test(doc.id))throw Error('랭킹 기록 형식을 확인하세요.')
 return {...card,id:doc.id}
}

export function rankStore(db:unknown,api:Sdk){
 let active='',digest:Promise<string>|undefined
 function idFor(uid:string){
  if(active!==uid||!digest){active=uid;digest=rankId(uid)}
  return digest
 }
 const ref=(id:string)=>api.doc(db,rankCollection,id)
 const query=(key:Board)=>api.query(api.collection(db,rankCollection),api.where(key,'>',0),api.orderBy(key,'desc'),api.limit(boardSize))
 async function resolve(uid:string,key:Board,docs:Row[]):Promise<Standings>{
  const mine=await idFor(uid)
  const rows=standings(docs.map(readRow),key)
  let self=rows.find(row=>row.id===mine)
  // Outside the first page, count only strictly better scores, including ties
  // that span the last spot. Never load other people's save documents.
  if(!self&&rows.length===boardSize){
   const own=await api.getDocFromServer(ref(mine))
   if(own.exists()){
    const card=readRow(own)
    if(card[key]>0){
     const col=api.collection(db,rankCollection)
     const ahead=await api.getCountFromServer(api.query(col,api.where(key,'>',card[key])))
     self={...card,place:ahead.data().count+1}
    }
   }
  }
  return {rows,self,checked:Date.now()}
 }
 async function load(uid:string,key:Board){
  return resolve(uid,key,(await api.getDocsFromServer(query(key))).docs)
 }
 return {
  async document(uid:string){return ref(await idFor(uid))},
  load,
  watch(uid:string,key:Board,update:Parameters<WatchBoard>[1],failed:()=>void):BoardFeed{
   let sequence=0,latest:Row[]|undefined,outside=false
   const deliver=(result:Promise<Standings>,live:boolean)=>{
    const ticket=++sequence
    void result.then(table=>{
     if(sequence!==ticket)return
     outside=table.rows.length===boardSize&&!table.rows.some(r=>r.id===table.self?.id)
     update(table,live)
    },()=>{if(sequence===ticket)failed()})
   }
   // A single visible tab receives server changes. Ignore local echoes and
   // cached snapshots, which can predate the just-completed round.
   const stop=api.onSnapshot?.(query(key),{includeMetadataChanges:true},page=>{
    if(page.metadata.fromCache||page.metadata.hasPendingWrites)return
    latest=page.docs
    deliver(resolve(uid,key,latest),true)
   },()=>{sequence++;failed()})
   if(!stop)deliver(load(uid,key),false)
   return {
    close(){sequence++;stop?.()},
    refreshOwn(){
     if(!stop)deliver(load(uid,key),false)
     // A new personal best below the top 100 does not change that query.
     // Reuse its rows and fetch only the player's own card and rank count.
     else if(latest&&outside)deliver(resolve(uid,key,latest),true)
    }
   }
  }
 }
}
