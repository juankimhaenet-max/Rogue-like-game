import {give,type Profile} from '../meta'
import {grantPilot} from '../domain/crewAccess'
import {gearFromRoll} from '../domain/progression'
import {commonCard,pickCommon} from '../domain/sharedSkills'
import {firstSkillPull,type SkillPool,canProgress,drawConfig,drawLogLimit,moveCatalog,pools,rollSize,weightedIndex,type DrawItem,type DrawReceipt,type Pool} from '../domain/summons'

// A failed write should leave both the badge and the saved profile intact.
export function reviewSkills(s:Profile,k:SkillPool,id:number|'all',commit:()=>boolean|undefined){
 const unread=s.draws.unread,old=unread[k]
 if(!old.length||id!=='all'&&!old.includes(id))return false
 unread[k]=id==='all'?[]:old.filter(n=>n!==id)
 let ok=false
 try{
  ok=!!commit()
  return ok
 }finally{if(!ok)unread[k]=old}
}

function award(s:Profile,k:Pool,random:()=>number):DrawItem|undefined{
 const sample=random()
 if(!Number.isFinite(sample)||sample<0||sample>=1)return
 if(k==='crew'){
  const id=weightedIndex(sample,drawConfig.crew.chances)
  return id<0?undefined:grantPilot(s,id)
 }
 if(k==='shared'){
  const id=pickCommon(s,sample)
  if(id<0)return
  s.draws.shared[id]=1
  // Only the next eligible manual drafts offer the card. Never auto-pick it.
  if(!s.unseen.includes(commonCard(id)))s.unseen.push(commonCard(id))
  return {id,level:1,refund:0}
 }
 if(k==='skill'){
  // Equal-size intervals preserve the original 1/18 chance. The last 5% of
  // each interval is a five-level reward, never a second purchase or reroll.
  const index=sample*moveCatalog.length,id=Math.floor(index)
  const {maxLevel,refund,overclock,bonusLevels}=drawConfig.skill
  const before=s.draws.levels[id],boost=before<maxLevel&&sample>=(id+(100-overclock)/100)/moveCatalog.length
  const level=Math.min(maxLevel,before+(boost?bonusLevels:1))
  s.draws.levels[id]=level
  const rebate=before===maxLevel?refund:0
  s.core+=rebate
  return boost?{id,level,refund:rebate,overclock:true,previous:before}:{id,level,refund:rebate}
 }
 const {ranks}=drawConfig.gear
 const rank=ranks[weightedIndex(sample,ranks.map(r=>r.chance))]?.rank
 const item=random()
 if(!Number.isInteger(rank)||rank<2||rank>4||!Number.isFinite(item)||item<0||item>=1)return
 const {uid,id}=give(s,gearFromRoll(s,item),rank)
 return {id,uid,level:rank,refund:0}
}

// A batch is one purchase. Stage all mutable fields together, including the
// equipment serial and discovery list. The encounter keeps its live Profile.
export function summon(s:Profile,k:Pool,n:number,commit:()=>boolean,random=Math.random,at=Date.now()):DrawReceipt|undefined{
 if(!pools.includes(k)||!canProgress(s,k)||(n!==1&&n!==rollSize(s,k)))return
 const paid=drawConfig[k].price*n
 if(!Number.isSafeInteger(s.core)||s.core<paid||!Number.isSafeInteger(at)||at<0||at>8640000000000000)return
 if(k==='gear'&&!Number.isSafeInteger(s.next+n))return
 const {draws,crew,characters,bag,seen,next,core,unseen}=s,peak=s.run.peak
 const draft:Profile={...s,core:core-paid,unseen:k==='shared'?unseen.slice():unseen,
  draws:{...draws,levels:draws.levels.slice(),shared:draws.shared.slice(),
   unread:{skill:draws.unread.skill.slice(),shared:draws.unread.shared.slice()},history:{...draws.history}}}
 if(k==='crew'){
  draft.crew=crew.map(c=>({...c}))
  draft.characters=characters.slice()
 }
 if(k==='gear'){
  draft.bag=bag.slice()
  draft.seen=seen.slice()
 }
 const items:DrawItem[]=[]
 for(let i=0;i<n;i++){
  const prize=award(draft,k,random)
  if(!prize)return
  if((k==='shared'||k==='skill')&&firstSkillPull(k,prize))draft.draws.unread[k].push(prize.id)
  items.push(prize)
 }
 const record={at,paid,items}
 draft.draws.history[k]=[record,...draws.history[k]].slice(0,drawLogLimit)
 const apply=({draws,crew,characters,bag,seen,next,core,unseen}:Pick<Profile,'draws'|'crew'|'characters'|'bag'|'seen'|'next'|'core'|'unseen'>)=>
  Object.assign(s,{draws,crew,characters,bag,seen,next,core,unseen})
 apply(draft)
 let saved=false
 try{
  saved=commit()
  if(saved)return record
 }finally{
  if(!saved){
   apply({draws,crew,characters,bag,seen,next,core,unseen})
   s.run.peak=peak
  }
 }
}
