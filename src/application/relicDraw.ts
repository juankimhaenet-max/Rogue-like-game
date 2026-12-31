import {batch,levelOf,maxCopies,refund,rollRelic} from '../domain/relics'
import type {Profile} from '../meta'

export type Prize={id:number,before:number,copies:number,level:number,advanced:boolean,refund:number}

// Roll against a private copy. Persist all tickets, results and history in one write
// before showing the reveal. A failed save or invalid request spends nothing.
export function drawRelics(s:Profile,n:number,commit:()=>boolean,random=Math.random,at=Date.now()){
 if((n!==1&&n!==batch)||n>s.relicTickets)return
 const prizes:Prize[]=[],vault=s.vault.map(v=>({...v}))
 let paidBack=0
 for(let i=0;i<n;i++){
  const id=rollRelic(random())
  if(id===undefined)return
  // Read the evolving batch: copy 55 completes the relic. Copy 56 pays back.
  const before=vault[id].copies,copies=Math.min(before+1,maxCopies)
  const level=levelOf(copies),amount=before===maxCopies?refund:0
  vault[id].copies=copies
  paidBack+=amount
  prizes.push({id,before,copies,level,advanced:level>levelOf(before),refund:amount})
 }
 const {relicTickets,relicLog,vault:previous,core}=s,peak=s.run.peak
 if(!Number.isSafeInteger(core+paidBack))return
 s.relicTickets-=n;s.vault=vault;s.core+=paidBack
 const record={at,ids:prizes.map(p=>p.id),...(paidBack?{refunds:prizes.map(p=>p.refund)}:{})}
 s.relicLog=[record,...relicLog].slice(0,20)
 let saved=false
 try{
  saved=commit()
  if(saved)return prizes
 }finally{
  if(!saved){s.vault=previous;s.relicTickets=relicTickets;s.relicLog=relicLog;s.run.peak=peak;s.core=core}
 }
}
