import {income,milliMinute,timeGold,sumSafe} from '../domain/economy'
import {growthRules,maxHours,record,track,startDay,bossIntel,scoutLimit,type ClaimLog,type AwaySnapshot} from '../domain/growth'
import {ticketLimit} from '../domain/relics'
import {recordDebut} from '../domain/concert'
import {temper,wornLevels} from '../domain/gearCatalog'
import {markPace} from './betaShop'
import {stageReward} from '../domain/growthMilestones'
import {pilotRating} from '../domain/pilotGrowth'
import {incomeRate,hourly} from '../domain/income'
export * from '../domain/income'
import {refreshEquipment,stepEncounter,type RoundEnd} from '../domain/encounter'
import {activeCuts} from '../domain/outage'
import {chapterGift,crewGates} from '../domain/crewAccess'
import {gearDrop,gear,rating,type Profile} from '../meta'
import {rules,level,output,sector,position,endStage,difficulties} from '../domain/campaign'

const dropInterval=income.slotSeconds
export const dropWait=(s:Profile)=>Math.ceil(dropInterval-s.run.seconds%dropInterval)

export function accrue(s:Profile,seconds:number,refresh=true){
 if(!Number.isFinite(seconds)||seconds<0||seconds>86400)throw Error('보상 시간 범위 오류')
 const r=s.run,before=r.seconds,previousLevel=level(r),blue=s.alloy,red=s.core,coins=s.gold
 r.seconds+=seconds
 const units=(period:number)=>Math.floor((r.seconds+1e-7)/period)-Math.floor((before+1e-7)/period)
 const xp=units(income.xpTick)*(10+Math.floor(r.best/30))
 // One ledger for foreground, away and timed rewards. A fractional coin
 // at a stage or loadout change retains the rate under which it was earned.
 const ticks=units(income.goldTick)
 if(ticks){
  const milliSeconds=sumSafe(r.goldCarry,ticks*income.goldTick*milliMinute(r.best,incomeRate(s)))
  s.gold=sumSafe(s.gold,Math.floor(milliSeconds/60000))
  r.goldCarry=milliSeconds%60000
 }
 r.xp=sumSafe(r.xp,xp)
 s.alloy=sumSafe(s.alloy,units(income.blueSeconds))
 s.core=sumSafe(s.core,units(income.redSeconds))
 const {scrollSeconds,partSeconds,ticketSeconds,overflowRed}=growthRules.materials
 const scrolls=units(scrollSeconds),parts=units(partSeconds),ticketCount=units(ticketSeconds)
 const tickets=Math.min(ticketCount,ticketLimit(s))
 s.relicTickets+=tickets
 s.core=sumSafe(s.core,(ticketCount-tickets)*overflowRed)
 s.armory.parts=sumSafe(s.armory.parts,parts)
 for(let i=0;i<scrolls;i++){
  const k=(Math.floor((before+1e-7)/scrollSeconds)+i)%s.smith.scrolls.length
  s.smith.scrolls[k]=sumSafe(s.smith.scrolls[k],1)
 }
 const drops=units(dropInterval)
 const fused=0
 if(drops){
  rating(s)
  for(let i=0;i<drops;i++)gearDrop(s,false)
 }
 if(refresh&&previousLevel!==level(r))refreshEquipment(s)
 return {gold:s.gold-coins,xp,drops,fused,blue:s.alloy-blue,red:s.core-red,scrolls,parts,tickets}
}
export type Away={duration:string;detail:string;gear:string;seconds:number;actual:number;cap:number;hourly:number;log:ClaimLog&{away:AwaySnapshot}}
export function awayTime(s:Profile,now:number){
 const r=s.run,g=s.growth
 const actual=r.last?Math.max(0,now-r.last-g.freezeMs):0
 // An expiring membership preserves hours already accrued while active.
 const extended=!!g.subEnd&&r.last>=startDay(g.subStart)&&r.last<startDay(g.subEnd)
 const cap=extended?Math.min(income.memberHours*3600000,Math.max(income.awayCapHours*3600000,startDay(g.subEnd)-r.last)):maxHours(s,now)*3600000
 const scaled=Math.round(Math.min(actual,cap)*income.awayRate*1000)+g.carry
 return {actual:Math.floor(actual/1000),seconds:Math.floor(scaled/1000000),carry:scaled%1000000,cap:cap/3600000}
}
export function resume(s:Profile,now:number,notify?:(receipt:Away)=>void){
 if(!Number.isSafeInteger(now)||now<=s.run.last)return ''
 const {actual,seconds,cap,carry}=awayTime(s,now)
 s.run.last=now;s.growth.carry=carry;s.growth.freezeMs=0
 // Reloading several times inside the receipt threshold must not lose earned time.
 if(seconds<6){s.growth.carry+=seconds*1000000;return ''}
 // Only a boss the player has actually fought qualifies. No purchases, quick
 // hunts or extended member cap can advance this catch-up mechanic.
 const prior=bossIntel(s)
 if(s.growth.failures>0&&s.run.best===position(s.run)&&s.run.cleared<endStage&&sector(s.run).boss){
  s.growth.scoutSeconds=Math.min(scoutLimit,s.growth.scoutSeconds+Math.min(actual,income.awayCapHours*3600))
 }
 const study=bossIntel(s)-prior
 const perHour=hourly(s),before=level(s.run)
 const loot=accrue(s,seconds)
 const log={id:'away',at:now,minutes:Math.floor(actual/60),gold:loot.gold,blue:loot.blue,red:loot.red,
  items:loot.drops,tickets:loot.tickets,parts:loot.parts,scrolls:loot.scrolls,
  away:{actual,seconds,capSeconds:Math.ceil(cap*3600),rate:Math.round(income.awayRate*100),
   hourly:perHour,xp:loot.xp,study,before,after:level(s.run)}}
 record(s,log)
 const min=Math.floor(seconds/60),sec=seconds%60
 const duration=(min?min+'분 ':'')+(sec?sec+'초':'')
 const detail='골드 +'+loot.gold+' · 다이아 +'+loot.blue+' · 레드다이아 +'+loot.red+(study?' · 보스 분석 +'+study+'%':'')
 const gear='EXP +'+loot.xp+' · 장비 '+loot.drops+'개'+(loot.scrolls?' · 스크롤 '+loot.scrolls:'')+(loot.parts?' · 부품 '+loot.parts:'')+(loot.tickets?' · 유물 티켓 '+loot.tickets:'')
 notify?.({duration:duration.trim(),detail,gear,actual,seconds,cap,hourly:perHour,log})
 return '방치 보상 · '+duration.trim()+' 적용 · 구역 유지 · '+detail+' · '+gear
}
export function firstPrize(s:Profile,target:ReturnType<typeof sector>){
 const xp=(target.part===rules.length?1000:target.boss?250:40)*(1+target.difficultyIndex)
 const time=target.part===rules.length?income.finalSeconds:target.boss?income.bossSeconds:income.firstSeconds
 const zone=target.difficultyIndex*endStage+target.n,rate=incomeRate(s)
 return {gold:Math.max(Math.floor(xp/5*rate+1e-7),timeGold(milliMinute(zone,rate),time)),xp,red:Number(target.boss)}
}
export function advance(s:Profile,dt:number,onEnd?:(result:RoundEnd)=>void){
 const r=s.run,target=sector(r)
 accrue(s,dt)
 if(Math.floor(r.seconds)!==Math.floor(r.seconds-dt))track(s,'time',Math.floor(r.seconds)-Math.floor(r.seconds-dt))
 const previousBest=r.best,first=previousBest<=position(r)
 const pilot=first&&target.part===rules.length&&r.difficulty===0
  ?crewGates.findIndex(g=>g.required===previousBest+1&&s.characters.includes(g.name)):-1
 const gift=pilot>0&&chapterGift(s,pilot)
 const cut=activeCuts(r)
 const next=s.next,result=stepEncounter(s,dt)
 const mythic=s.next>next?'★ 신화 '+gear[s.bag[s.bag.length-1].id].name+' 자동 잠금':''
 if(result==='clear'){
  if(target.boss)track(s,'boss',1)
  const {xp:bonus,gold,red}=first?firstPrize(s,target):{xp:0,gold:0,red:0}
  r.xp=sumSafe(r.xp,bonus);s.gold=sumSafe(s.gold,gold);s.core=sumSafe(s.core,red)
  if(first&&pilot>0)recordDebut(s,pilot)
  if(first&&r.best===rules.length*4)markPace(s,'chapterFive')
  if(first&&r.best===rules.length*5)markPace(s,'clearedFive')
  onEnd?.(result)
  const recruit=gift?crewGates[pilot].name+' '+gift:''
  if(r.cleared===endStage&&first)return (recruit?recruit+' · ':'')+(mythic?mythic+' · ':'')+(difficulties[r.difficulty+1]?.name?difficulties[r.difficulty+1].name+' 해금! 지도를 열어 진입하세요':'AGI 정복 완료!')
  if(recruit)return recruit+(mythic?' · '+mythic:'')
  if(mythic)return mythic
  const unlocked=stageReward(s,previousBest)
  if(unlocked)return (cut?'약화된 보스 격파!　':'')+unlocked
  if(cut)return '약화된 보스 격파!  EXP +'+bonus+' · '+gold+' G'
  return (bonus?'돌파!  EXP +'+bonus+'　+'+gold+' G':'재돌파 완료')
 }
 if(result)onEnd?.(result)
 return mythic
}
export function status(s:Profile){
 const r=s.run,p=rating(s),lv=level(r)
 return {...sector(r),power:output(r,p,pilotRating(s)*(1+temper(wornLevels(s))/100)),base:p,lv,xp:r.xp-100*(lv-1)**2,need:100*(2*lv-1)}
}
