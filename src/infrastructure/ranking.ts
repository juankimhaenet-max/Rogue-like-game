import {boardSize,standings,validScorecard,type Board,type Competitor,type Standings} from '../domain/ranking'

export const rankCollection='neonRushRanks'
export async function rankId(uid:string){
 const bytes=new TextEncoder().encode('neonrush.ranks.v1/'+uid)
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('')
}

type Row={id:string,data():unknown}
type Sdk={
 doc(db:unknown,collection:string,id:string):unknown
 collection(db:unknown,name:string):unknown
 query(parent:unknown,...constraints:unknown[]):unknown
 orderBy(key:Board,order:'desc'):unknown
 where(key:Board,op:'>',score:number):unknown
 limit(n:number):unknown
 getDocsFromServer(query:unknown):Promise<{docs:Row[]}>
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
 return {
  async document(uid:string){return ref(await idFor(uid))},
  async load(uid:string,key:Board):Promise<Standings>{
   const mine=await idFor(uid)
   const col=api.collection(db,rankCollection)
   const q=api.query(col,api.where(key,'>',0),api.orderBy(key,'desc'),api.limit(boardSize))
   const result=await api.getDocsFromServer(q)
   const rows=standings(result.docs.map(readRow),key)
   let self=rows.find(row=>row.id===mine)
   // Outside the first page, count only strictly better scores, including ties
   // that span the last spot. Never load other people's save documents.
   if(!self&&rows.length===boardSize){
    const own=await api.getDocFromServer(ref(mine))
    if(own.exists()){
     const card=readRow(own)
     if(card[key]>0){
      const ahead=await api.getCountFromServer(api.query(col,api.where(key,'>',card[key])))
      self={...card,place:ahead.data().count+1}
     }
    }
   }
   return {rows,self,checked:Date.now()}
  }
 }
}
