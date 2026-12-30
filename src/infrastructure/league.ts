import type {AccountSave} from '../cloud'

type Entry={id:string;points:number;place?:number}
export type Ticket={ticket:string;week:number}
type Attempt=Ticket&{inputs:string}
export type LeagueTable={rows:Entry[];week:number;self?:Entry}
export type Verified={points:number;best:number;updated:boolean}
const permanent=new Set(['ticket','rollover','expired','incomplete','request'])

// Only a one-run ticket and movement history survive a failed submission.
// ID tokens never enter storage or URLs. The server derives the score.
export function leagueClient(account:AccountSave){
 const {user}=account
 const key=account.key+':league-retry'
 function pending():Attempt|undefined{
  try{
   const saved=JSON.parse(localStorage.getItem(key)??'null')
   if(typeof saved?.ticket==='string'&&saved.ticket.length<120&&
    typeof saved.inputs==='string'&&saved.inputs.length===5400&&Number.isSafeInteger(saved.week))return saved
  }catch{}
 }
 async function send<T>(action:string,data?:Attempt):Promise<T>{
  if(account.conflict)throw Error('conflict')
  const token=await user.getIdToken()
  const response=await fetch('/api/league',{method:'POST',cache:'no-store',redirect:'error',
   body:JSON.stringify({uid:user.uid,action,...data}),
   headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},signal:AbortSignal.timeout(25000)})
  const reply=await response.json()
  if(!response.ok||reply.error)throw Error(reply?.error||'unavailable')
  return reply
 }
 function forget(ticket:string){
  if(pending()?.ticket===ticket)try{localStorage.removeItem(key)}catch{}
 }
 return {
  pending,
  async start(){
   await account.flush()
   return send<Ticket>('start')
  },
  board:()=>send<LeagueTable>('board'),
  async submit(attempt:Attempt){
   try{localStorage.setItem(key,JSON.stringify(attempt))}catch{}
   try{
    const result=await send<Verified>('finish',attempt)
    forget(attempt.ticket)
    return result
   }catch(e){
    if(e instanceof Error&&permanent.has(e.message))forget(attempt.ticket)
    throw e
   }
  }
 }
}
export type LeagueClient=ReturnType<typeof leagueClient>
