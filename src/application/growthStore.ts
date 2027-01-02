import {gameTime} from '../infrastructure/gameTime'
import {growthRules as cfg,dayIndex,isMember,weekIndex,rollover,record,validTime,type ClaimLog} from '../domain/growth'
import {sumSafe} from '../domain/economy'
import {shopOpen,publicBeta} from './storeAccess'
import {minutesValue,giveMaterials,rewardTransaction,timedGrant} from './growth'
import {ticketLimit} from '../domain/relics'
import type {Profile} from '../meta'

export type Offer=NonNullable<ReturnType<typeof serviceQuote>>
export type Gateway=(o:Readonly<Offer>)=>Promise<'approved'|'cancelled'|'failed'>
// No real payment gateway. Validate the current free quote again before saving.
export const mockGateway:Gateway=async()=>shopOpen()?'approved':'failed'
export const servicesCatalog=cfg.packs
export function serviceQuote(s:Profile,id:string,ms=gameTime()){
 const p=servicesCatalog.find(v=>v.id===id)
 if(!p)return
 const {growth:g}=s
 const taken=p.limit==='month'?isMember(s,ms):p.limit==='once'?g.skip:
  p.limit==='week'?g.week===weekIndex(ms)&&g.missions.kit:g.day===dayIndex(ms)&&g.today.orders.includes(id)
 const minutes=p.hours*60,items=minutesValue(s,minutes),kit=id==='growth'?cfg.kit:undefined
 const cap=items.tickets+(kit?.tickets??0)>ticketLimit(s)
 const reason=!shopOpen()?'체험 전용':!validTime(s,ms)?'시간 확인 중':taken?p.limit==='day'?'오늘 수령 완료':p.limit==='week'?'이번 주 완료':'적용 중':cap?'티켓함 가득 참':''
 const day=dayIndex(ms)
 return {id,minutes,day,name:p.name,limit:p.limit,reason,won:0,stage:s.run.best,
  ...items,blue:items.blue+(kit?.blue??0),parts:items.parts+(kit?.parts??0),
  scrolls:items.scrolls+(kit?.scrolls??0),tickets:items.tickets+(kit?.tickets??0)}
}
const waiting=new WeakSet<Profile>()
export async function authorize(s:Profile,offer:Offer,save:()=>boolean,payment:Gateway=mockGateway,current=()=>true){
 if(!shopOpen()||waiting.has(s)||!offer||offer.reason||offer.won!==0)return
 const approved=JSON.stringify(offer)
 const unchanged=()=>shopOpen()&&current()&&approved===JSON.stringify(serviceQuote(s,offer.id))
 if(!unchanged())return
 waiting.add(s)
 try{
  if(await payment(Object.freeze({...offer}))!=='approved'||!unchanged())return
  return grantService(s,offer,save)
 }catch{return}
 finally{waiting.delete(s)}
}
// Synchronous path also used by the headless simulator. The allow-list,
// active period, limit and exact quote are checked again at fulfillment.
export function grantService(s:Profile,offer:Offer,save:()=>boolean):ClaimLog|undefined{
 const at=gameTime(),q=serviceQuote(s,offer.id,at)
 if(!q||q.reason||JSON.stringify(q)!==JSON.stringify(offer))return
 return rewardTransaction(s,save,()=>{
  if(!rollover(s,at))return
  const g=s.growth
  if(!publicBeta)g.lab=true
  if(q.limit==='day')g.today.orders.push(q.id)
  if(q.limit==='week')g.missions.kit=true
  if(q.id==='member'){
   g.subStart=q.day;g.subEnd=q.day+cfg.member.days
   g.today.member=true
   s.core=sumSafe(s.core,cfg.member.dailyRed)
  }
  if(q.id==='skip')g.skip=true
  if(q.minutes){
   const log=timedGrant(s,q.id,q.minutes,at)
   if(q.id==='growth'){
    const k=cfg.kit
    s.alloy=sumSafe(s.alloy,k.blue)
    giveMaterials(s,k.scrolls,k.parts,k.tickets)
    log.blue+=k.blue;log.scrolls+=k.scrolls;log.parts+=k.parts;log.tickets+=k.tickets
   }
   return log
  }
  const log={id:q.id,minutes:0,at,gold:0,blue:0,red:q.id==='member'?cfg.member.dailyRed:0,items:0,tickets:0,parts:0,scrolls:0}
  record(s,log)
  return log
 })
}
