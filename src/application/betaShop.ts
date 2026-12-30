import catalog from '../data/betaShop.json'
import {looks} from '../domain/identity'
import {offers,ticketLimit,ticketOffer} from '../domain/relics'
import {wornLevels} from '../domain/gearCatalog'
import type {Profile} from '../meta'

export const {products,steps:passSteps}=catalog
export const stylePacks=looks.map(c=>({...c,daily:false,gold:0,blue:0,red:0}))
const all=[...products,...stylePacks]
// Personal beta checkpoints stay in the existing save. No event stream or
// commerce history is sent to the public leaderboard.
type Pace={stage:number;seconds:number;levels:number;training:number;trial:boolean;pass:boolean;plus:boolean}
type Mark='beforeTrial'|'firstPass'|'chapterFive'|'clearedFive'
type Marks=Partial<Record<Mark,Pace>>
export function markPace(s:Profile,mark:Mark){
 const b=s.beta
 if(b.pace[mark])return
 b.pace[mark]={stage:s.run.best,seconds:Math.floor(s.run.seconds+s.seconds),levels:wornLevels(s),
  training:s.up.reduce((x,y)=>x+y,0),trial:!!b.pace.beforeTrial||b.claims.includes('starter')||!!b.daily||b.unlocked,
  pass:b.claims.some(k=>k.startsWith('track-')),plus:b.claims.some(k=>k.endsWith('-plus'))}
}
function normalizePace(raw?:Marks){
 const pace:Marks={}
 for(const key of ['beforeTrial','firstPass','chapterFive','clearedFive'] as const){
  const p=raw?.[key]
  if(p&&[p.stage,p.seconds,p.levels,p.training].every(n=>Number.isSafeInteger(n)&&n>=0)){
   pace[key]={stage:p.stage,seconds:p.seconds,levels:p.levels,training:p.training,trial:p.trial===true,pass:p.pass===true,plus:p.plus===true}
  }
 }
 return pace
}
export const emptyBeta=()=>({pace:{} as Marks,unlocked:false,claims:[] as string[],daily:'',history:[] as {id:string,at:number}[]})
type Beta=ReturnType<typeof emptyBeta>
type Bundle={gold:number,blue:number,red:number}
export type BetaReward=Bundle&{id:string,name:string,daily:boolean}
const steps=passSteps.flatMap((_,i)=>['track-'+i+'-free','track-'+i+'-plus'])
const allowed=new Set([...steps,...all.filter(p=>!p.daily).map(p=>p.id)])
const valid=new Set([...allowed,...all.map(item=>item.id),...offers.map(item=>item.id)])
export function restoreBeta(raw?:Partial<Beta>|null):Beta{
 const claims=Array.isArray(raw?.claims)?[...new Set(raw.claims.filter(id=>allowed.has(id)))]:[]
 const history=Array.isArray(raw?.history)?raw.history.filter(r=>valid.has(r?.id)&&Number.isSafeInteger(r.at)&&r.at>=0&&r.at<8640000000000000&&(claims.includes(r.id)||r.id==='supplies'||ticketOffer(r.id))).slice(0,36).map(({id,at})=>({id,at})):[]
 return {pace:normalizePace(raw?.pace),claims,unlocked:claims.includes('pass'),daily:typeof raw?.daily==='string'?raw.daily:'',history}
}
export const progress=(s:Profile,stat:string)=>Math.floor(stat==='stage'?s.run.best:stat==='wins'?s.wins:stat==='seconds'?s.seconds:s.best)
export function itemFor(id:string):BetaReward|undefined{
 const ticket=ticketOffer(id)
 if(ticket)return {id,name:ticket.name,daily:false,gold:0,blue:0,red:0}
 const product=all.find(p=>p.id===id)
 if(product)return product
 if(!allowed.has(id))return
 const [,idx,track]=id.split('-')
 const row=passSteps[Number(idx)]
 const [gold,blue,red]=track==='plus'?row.plus:row.free
 return {id,name:row.name+' · '+(track==='plus'?'플러스':'기본'),gold,blue,red,daily:false}
}
export function rewardFor(s:Profile,id:string,now=new Date()){
 if(s.beta.claims.includes(id))return
 const reward=itemFor(id)
 if(!reward)return
 const ticket=ticketOffer(id)
 if(ticket&&(ticket.tickets>ticketLimit(s)||ticket.diamonds>s.core))return
 if(reward.daily&&Date.parse(s.beta.daily)>=Date.parse(now.toDateString()))return
 if(!id.startsWith('track-'))return reward
 const [,idx,track]=id.split('-')
 const row=passSteps[Number(idx)]
 if(progress(s,row.stat)<row.target||track==='plus'&&!s.beta.unlocked)return
 return reward
}
export function sum(rewards:Bundle[]){
 return rewards.reduce((r,a)=>({gold:r.gold+a.gold,blue:r.blue+a.blue,red:r.red+a.red}),{gold:0,blue:0,red:0})
}
export const claimable=(s:Profile)=>steps.filter(id=>rewardFor(s,id))
export const readyPass=(s:Profile)=>steps.some(id=>rewardFor(s,id))
export function passPreview(s:Profile){
 const done=passSteps.filter(row=>progress(s,row.stat)>=row.target)
 const plus=(rows:typeof passSteps)=>sum(rows.map(({plus:[gold,blue,red]})=>({gold,blue,red})))
 return {count:done.length,earned:plus(done),total:plus(passSteps)}
}

// Beta grants use a local allow-list. A receipt has no real-world value.
// A batch is committed once by the caller, with the same rollback as a single order.
export function redeem(s:Profile,id:string,now=new Date()):BetaReward|undefined{
 if(id==='collect'){
  const available=claimable(s)
  if(!available.length)return
  const items=available.map(key=>redeem(s,key,now)!)
  return {id,name:'패스 보상 '+items.length+'개',daily:false,...sum(items)}
 }
 const reward=rewardFor(s,id,now)
 if(!reward)return
 const ticket=ticketOffer(id)
 if(ticket){
  // Repeatable exchanges. Cash packs remain free beta trials with no payment integration.
  s.core-=ticket.diamonds
  s.relicTickets+=ticket.tickets
 }else{
  if(products.some(p=>p.id===id))markPace(s,'beforeTrial')
  s.gold+=reward.gold;s.alloy+=reward.blue;s.core+=reward.red
  if(reward.daily)s.beta.daily=now.toDateString()
  else s.beta.claims.push(id)
 }
 if(id==='pass')s.beta.unlocked=true
 if(id.startsWith('track-'))markPace(s,'firstPass')
 s.beta.history.unshift({id,at:now.getTime()})
 s.beta.history.length=Math.min(s.beta.history.length,36)
 return reward
}
