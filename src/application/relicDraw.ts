import {batch,eligible,levelOf,maxCopies,unfilled} from '../domain/relics'
import type {Profile} from '../meta'

export type Prize={id:number,before:number,copies:number,level:number,advanced:boolean}
export const drawSize=(s:Profile)=>Math.min(batch,unfilled(s))

// Roll against a private copy. Persist all tickets, results and history in one write
// before showing the reveal. A failed save or invalid request spends nothing.
export function drawRelics(s:Profile,n:number,commit:()=>boolean,random=Math.random,at=Date.now()){
 if(!Number.isInteger(n)||n<1||n>s.relicTickets||n>unfilled(s)||(n!==1&&n!==drawSize(s)))return
 const pool=eligible(s).map(item=>item.id)
 const prizes:Prize[]=[],vault=s.vault.map(v=>({...v}))
 for(let i=0;i<n;i++){
  const roll=random()
  if(!Number.isFinite(roll)||roll<0||roll>=1)return
  const index=Math.floor(roll*pool.length),id=pool[index]
  const before=vault[id].copies,copies=++vault[id].copies
  const level=levelOf(copies)
  prizes.push({id,before,copies,level,advanced:level>levelOf(before)})
  // A maxed relic leaves immediately, even inside this same multi-draw.
  if(copies===maxCopies)pool.splice(index,1)
 }
 const {relicTickets,relicLog,vault:previous}=s,peak=s.run.peak
 s.relicTickets-=n;s.vault=vault
 s.relicLog=[{at,ids:prizes.map(p=>p.id)},...relicLog].slice(0,20)
 let saved=false
 try{
  saved=commit()
  if(saved)return prizes
 }finally{
  if(!saved){s.vault=previous;s.relicTickets=relicTickets;s.relicLog=relicLog;s.run.peak=peak}
 }
}
