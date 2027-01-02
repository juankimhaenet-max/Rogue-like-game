import {gameTime,mockEnabled} from '../infrastructure/gameTime'
import {growthRules as cfg,rollover,isMember,record,dayIndex,validTime,type ClaimLog} from '../domain/growth'
import {economy,sumSafe,income} from '../domain/economy'
import {accrue,timeValue,goldPerMinute} from './expedition'
import {refreshEquipment} from '../domain/encounter'
import {ticketLimit} from '../domain/relics'
import {gearDrop,type Profile} from '../meta'

const {quick:q}=cfg
// Simulated ads are local-only. The skip pass grants its bonus without an ad.
export {linkShop,mockEnabled} from '../infrastructure/gameTime'
export const dailyHunts=(s:Profile,ms=gameTime())=>q.free+Number(isMember(s,ms))*q.extra
export type Hunt='quick'|'red'|'ad'
const crediting=new WeakSet<Profile>()
export function rewardTransaction<T>(s:Profile,save:()=>boolean,action:()=>T|undefined){
 // Save the original array references. An unsuccessful commit cannot invalidate
 // a live loadout or leave new items / a consumed daily attempt in memory.
 if(crediting.has(s))return
 const {bag,seen,gold,core,alloy,next,relicTickets}=s
 const size=bag.length,discovered=seen.length
 const snapshot=structuredClone({run:s.run,growth:s.growth,smith:s.smith,armory:s.armory,beta:s.beta})
 let accepted=false
 crediting.add(s)
 try{
  const reward=action()
  if(reward===undefined||!save())return
  accepted=true
  refreshEquipment(s)
  return reward
 }finally{
  crediting.delete(s)
  if(!accepted){
   bag.length=size;seen.length=discovered
   Object.assign(s,{bag,seen,gold,core,alloy,next,relicTickets},snapshot)
  }
 }
}
export function minutesValue(s:Profile,minutes:number){
 const duration=minutes*60,units=(period:number)=>Math.floor((s.run.seconds+duration+1e-7)/period)-Math.floor((s.run.seconds+1e-7)/period)
 const a=cfg.materials,earned=units(a.ticketSeconds),tickets=Math.min(earned,ticketLimit(s))
 const gold=Math.floor((s.run.goldCarry+duration*Math.round(goldPerMinute(s)*1000))/60000)
 return {gold,xp:units(income.xpTick)*(10+Math.floor(s.run.best/30)),items:units(income.slotSeconds),
  blue:units(income.blueSeconds),red:units(income.redSeconds)+(earned-tickets)*a.overflowRed,scrolls:units(a.scrollSeconds),parts:units(a.partSeconds),tickets}
}
export function timedGrant(s:Profile,id:string,minutes:number,at:number):ClaimLog{
 const t=accrue(s,minutes*60,false)
 const log={id,minutes,at,gold:t.gold,blue:t.blue,red:t.red,items:t.drops,tickets:t.tickets,parts:t.parts,scrolls:t.scrolls}
 record(s,log)
 return log
}
export function huntCard(s:Profile,method:Hunt,ms=gameTime()){
 const today=s.growth.day===dayIndex(ms)?s.growth.today:undefined
 const used=method==='ad'?today?.ad:method==='red'?today?.paid:today?.quick
 const limit=method==='ad'?q.ad:method==='red'?q.red:dailyHunts(s,ms)
 const minutes=method==='ad'?q.adMinutes:economy.time.quickMinutes
 const price=method==='red'?q.redCost:0
 const left=Math.max(0,limit-(used||0))
 return {minutes,price,left,limit,eligible:!!left&&s.core>=price&&validTime(s,ms)&&(method!=='ad'||s.growth.skip||mockEnabled())}
}
export function hunt(s:Profile,method:Exclude<Hunt,'ad'>,save:()=>boolean,ms=gameTime(),expected?:number){
 if(method!=='quick'&&method!=='red')return
 const card=huntCard(s,method,ms)
 if(!card.eligible||expected!==undefined&&expected!==card.left)return
 return rewardTransaction(s,save,()=>{
  if(!rollover(s,ms))return
  if(method==='quick')s.growth.today.quick++
  else {s.growth.today.paid++;s.core-=card.price}
  return timedGrant(s,method,card.minutes,ms)
 })
}
export type Advertisement=()=>Promise<'finished'|'cancelled'|'unavailable'>
const viewing=new WeakSet<Profile>()
export async function optionalAd(s:Profile,provider:Advertisement,save:()=>boolean,current=()=>true){
 const day=dayIndex(),card=huntCard(s,'ad')
 if(!card.eligible||viewing.has(s))return '오늘 받을 수 있는 보상을 확인해 주세요.'
 viewing.add(s)
 try{
  const outcome=s.growth.skip?'finished':await provider()
  if(outcome!=='finished')return outcome==='cancelled'?'취소했어요. 횟수는 유지돼요.':'불러오지 못했어요. 횟수는 유지돼요.'
  if(!current()||day!==dayIndex()||!huntCard(s,'ad').eligible)return '날짜 또는 계정이 바뀌었어요.'
  return finishMockAd(s,save)??'저장하지 못했어요. 다시 시도해 주세요.'
 }catch{return '지급하지 못했어요. 횟수는 유지돼요.'}
 finally{viewing.delete(s)}
}
export function finishMockAd(s:Profile,save:()=>boolean){
 const ms=gameTime(),card=huntCard(s,'ad',ms)
 if(!card.eligible)return
 return rewardTransaction(s,save,()=>{
  if(!rollover(s,ms))return
  s.growth.today.ad++
  if(!s.growth.skip)s.growth.lab=true
  return timedGrant(s,'ad',card.minutes,ms)
 })
}
export function giveMaterials(s:Profile,scrolls:number,parts:number,tickets:number){
 const list=s.smith.scrolls,n=list.length,start=s.growth.spent%n
 for(let k=0;k<n;k++){
  const slot=(start+k)%n
  list[slot]=sumSafe(list[slot],Math.floor(scrolls/n)+Number(k<scrolls%n))
 }
 s.growth.spent=sumSafe(s.growth.spent,scrolls)
 s.armory.parts=sumSafe(s.armory.parts,parts)
 const room=ticketLimit(s)
 s.relicTickets+=Math.min(room,tickets)
 const red=Math.max(0,tickets-room)*cfg.materials.overflowRed
 s.core=sumSafe(s.core,red)
 return {red,tickets:Math.min(tickets,room)}
}
export function claimSupplies(s:Profile,id:string,minutes:number,blue:number,red:number,scrolls:number,tickets:number,boxes:number,at:number){
 const gold=timeValue(s,minutes*60)
 s.gold=sumSafe(s.gold,gold);s.alloy=sumSafe(s.alloy,blue);s.core=sumSafe(s.core,red)
 const extra=giveMaterials(s,scrolls,0,tickets)
 for(let i=0;i<boxes;i++)gearDrop(s,false)
 const log={id,at,minutes,gold,blue,red:red+extra.red,scrolls,parts:0,tickets:extra.tickets,items:boxes}
 record(s,log)
 return log
}
