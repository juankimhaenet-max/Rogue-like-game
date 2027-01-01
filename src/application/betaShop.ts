import catalog from '../data/betaShop.json'
import {looks} from '../domain/identity'
import {offers,ticketLimit,ticketOffer} from '../domain/relics'
import {wornLevels} from '../domain/gearCatalog'
import {gear,give,slots,type Profile} from '../meta'
import {dayKey,recordedDay,growthRules as cfg,validTime} from '../domain/growth'
import {gameTime} from '../infrastructure/gameTime'
import {mockEnabled} from '../infrastructure/gameTime'
import {timeValue} from '../domain/income'
import {sumSafe} from '../domain/economy'

export const {products,steps:passSteps}=catalog
export const cashPacks=catalog.currency.map(p=>({...p,daily:false}))
export const cashPack=(id:string)=>cashPacks.find(p=>p.id===id)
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
type Receipt={id:string,at:number,paidRed?:number,red?:number,gold?:number,gearId?:number}
export const emptyBeta=()=>({pace:{} as Marks,unlocked:false,claims:[] as string[],daily:'',history:[] as Receipt[]})
type Beta=ReturnType<typeof emptyBeta>
type Bundle={gold:number,blue:number,red:number}
export type BetaReward=Bundle&{id:string,name:string,daily:boolean,gearId?:number}
const steps=passSteps.flatMap((_,i)=>['track-'+i+'-free','track-'+i+'-plus'])
const allowed=new Set([...steps,...all.filter(p=>!p.daily).map(p=>p.id)])
const repeatable=new Set([...cashPacks,...offers].map(p=>p.id))
const valid=new Set([...allowed,...all.map(item=>item.id),...repeatable])
export function restoreBeta(raw?:Partial<Beta>|null):Beta{
 const claims=Array.isArray(raw?.claims)?[...new Set(raw.claims.filter(id=>allowed.has(id)))]:[]
 const history=Array.isArray(raw?.history)?raw.history.filter(r=>valid.has(r?.id)&&Number.isSafeInteger(r.at)&&r.at>=0&&r.at<8640000000000000&&
  (claims.includes(r.id)||r.id==='supplies'||repeatable.has(r.id))).slice(0,36).map(({id,at,paidRed,red,gold,gearId})=>{
   const ticket=ticketOffer(id)
   if(!ticket?.diamonds)return {id,at,...(Number.isSafeInteger(red)&&red!>=0?{red}:{}),...(Number.isSafeInteger(gold)&&gold!>=0?{gold}:{}),...(Number.isInteger(gearId)&&gear[gearId!]?{gearId}:{})}
   // Receipts written before the price change stored only the product ID.
   const paid=paidRed&&paidRed>0&&Number.isSafeInteger(paidRed)?paidRed:ticket.legacyDiamonds??ticket.diamonds
   return {id,at,paidRed:paid}
  }):[]
 return {pace:normalizePace(raw?.pace),claims,unlocked:claims.includes('pass'),daily:typeof raw?.daily==='string'?raw.daily:'',history}
}
export const progress=(s:Profile,stat:string)=>Math.floor(stat==='stage'?s.run.best:stat==='wins'?s.wins:stat==='seconds'?s.seconds:s.best)
export function itemFor(id:string):BetaReward|undefined{
 const ticket=ticketOffer(id)
 if(ticket)return {id,name:ticket.name,daily:false,gold:0,blue:0,red:0}
 const product=cashPack(id)??all.find(p=>p.id===id)
 if(product)return product
 if(!allowed.has(id))return
 const [,idx,track]=id.split('-')
 const row=passSteps[Number(idx)]
 const [gold,blue,red]=track==='plus'?row.plus:row.free
 return {id,name:row.name+' · '+(track==='plus'?'플러스':'기본'),gold,blue,red,daily:false}
}
export function recordedValue({id,gold,red}:Receipt){
 const item={...itemFor(id)!}
 const pass=id.startsWith('track-')&&id.endsWith('-plus')
 item.gold=gold??item.gold
 item.red=red??(pass?cfg.previousPlusRed[Number(id.split('-')[1])]??item.red:item.red)
 return item
}
export function betaMinutes(id:string){
 const v=cfg.goldMinutes
 if(id.startsWith('track-'))return id.endsWith('-plus')?(passSteps[Number(id.split('-')[1])]?.plusMinutes??v.plus):v.free
 return Object.hasOwn(v,id)?v[id as keyof typeof v]:0
}
export function priced(s:Profile,id:string){
 const item=itemFor(id)
 if(!item)return
 const minutes=betaMinutes(id)
 return minutes?{...item,gold:timeValue(s,minutes*60)}:item
}
export const trialOnly=(id:string)=>!id.startsWith('track-')&&!ticketOffer(id)?.diamonds&&id!=='collect'
export function rewardFor(s:Profile,id:string,now=new Date(gameTime())){
 if(trialOnly(id)&&!mockEnabled())return
 if(s.beta.claims.includes(id))return
 const reward=priced(s,id)
 if(!reward)return
 const ticket=ticketOffer(id)
 if(ticket&&(ticket.won!==0||ticket.tickets>ticketLimit(s)||ticket.diamonds>s.core))return
 const cash=cashPack(id)
 if(cash&&(cash.won!==0||![s.gold+cash.gold,s.alloy+cash.blue,s.core+cash.red].every(Number.isSafeInteger)))return
 if(![s.gold+reward.gold,s.alloy+reward.blue,s.core+reward.red].every(Number.isSafeInteger))return
 if(reward.daily&&(!validTime(s,now.getTime())||recordedDay(s.beta.daily)>=dayKey(now.getTime())))return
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
 const plus=(rows:typeof passSteps)=>sum(rows.map(row=>priced(s,'track-'+passSteps.indexOf(row)+'-plus')!))
 return {count:done.length,earned:plus(done),total:plus(passSteps)}
}

// Beta grants use a local allow-list. A receipt has no real-world value.
// A batch is committed once by the caller, with the same rollback as a single order.
export function redeem(s:Profile,id:string,now=new Date(gameTime()),slot=0):BetaReward|undefined{
 if(id==='collect'){
  const available=claimable(s)
  if(!available.length)return
  const total=sum(available.map(key=>priced(s,key)!))
  if(![s.gold+total.gold,s.alloy+total.blue,s.core+total.red].every(Number.isSafeInteger))return
  const items=available.map(key=>redeem(s,key,now)!)
  return {id,name:'패스 보상 '+items.length+'개',daily:false,...sum(items)}
 }
 const reward=rewardFor(s,id,now)
 if(!reward)return
 const ticket=ticketOffer(id)
 if(id==='starter'){
  const item=gear.find(g=>g.slot===slot&&g.set===0)
  if(!item||!Number.isInteger(slot)||!slots[slot])return
  const pack=cfg.starter
  s.smith.scrolls[slot]=sumSafe(s.smith.scrolls[slot],pack.scrolls)
  s.armory.parts=sumSafe(s.armory.parts,pack.parts)
  reward.gearId=give(s,item.id,pack.rank).id
  if(!s.beta.claims.includes(pack.style))s.beta.claims.push(pack.style)
 }
 if(trialOnly(id))s.growth.lab=true
 if(ticket){
  // Repeatable exchanges. Cash packs remain free beta trials with no payment integration.
  s.core-=ticket.diamonds
  s.relicTickets+=ticket.tickets
 }else{
  if(cashPack(id)||products.some(p=>p.id===id))markPace(s,'beforeTrial')
  s.gold+=reward.gold;s.alloy+=reward.blue;s.core+=reward.red
  if(reward.daily)s.beta.daily=dayKey(now.getTime())
  else if(!repeatable.has(id))s.beta.claims.push(id)
 }
 if(id==='pass')s.beta.unlocked=true
 if(id.startsWith('track-'))markPace(s,'firstPass')
 s.beta.history.unshift({id,at:now.getTime(),...(id.endsWith('-plus')?{red:reward.red}:{}),...(reward.gold?{gold:reward.gold}:{}),...(reward.gearId!==undefined?{gearId:reward.gearId}:{}),...(ticket?.diamonds?{paidRed:ticket.diamonds}:{})})
 s.beta.history.length=Math.min(s.beta.history.length,36)
 return reward
}
