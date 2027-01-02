import rules from '../data/growth.json'
import {economy,income,whole} from './economy'
import {gameTime} from '../infrastructure/gameTime'
import type {Profile} from '../meta'
export {rules as growthRules}
export const dayMs=86400000
const offset=economy.time.dayOffsetHours*3600000
export const dayIndex=(ms=gameTime())=>Math.floor((ms+offset)/dayMs)
export const weekIndex=(ms=gameTime())=>Math.floor((dayIndex(ms)-4)/7)
export const dayKey=(ms=gameTime())=>new Date(ms+offset).toISOString().slice(0,10)
export function recordedDay(day:string){
 if(!day||/^\d{4}-\d\d-\d\d$/.test(day))return day
 const date=new Date(day+' UTC')
 return Number.isFinite(date.getTime())?date.toISOString().slice(0,10):''
}
export const startDay=(index:number)=>index*dayMs-offset
export type Mission='time'|'growth'|'fusion'|'boss'
// A returning player can reopen the exact payout without recomputing rewards
// at a later gear level, membership or time. Legacy rows have no snapshot.
export type AwaySnapshot={actual:number,seconds:number,capSeconds:number,rate:number,hourly:number,xp:number,study:number,before:number,after:number}
export type ClaimLog={id:string,at:number,minutes:number,gold:number,blue:number,red:number,items:number,tickets:number,scrolls:number,parts:number,away?:AwaySnapshot}
function validSnapshot(a:AwaySnapshot){
 return !!a&&[a.actual,a.seconds,a.capSeconds,a.rate,a.hourly,a.xp,a.study,a.before,a.after].every(whole)&&
  a.capSeconds>0&&a.rate<=100&&a.after>=a.before
}
const daily=()=>({quick:0,ad:0,paid:0,check:false,member:false,orders:[] as string[]})
const weekly=()=>({time:0,growth:0,fusion:0,boss:0,kit:false,done:[] as string[],refunded:[] as number[]})
export function newGrowth(){
 return {schema:1,restored:0,failures:0,scoutSeconds:0,day:0,week:0,visits:0,subStart:0,subEnd:0,skip:false,lab:false,
  today:daily(),missions:weekly(),previousPrices:[] as number[],history:[] as ClaimLog[],carry:0,freezeMs:0,spent:0}
}
export type Growth=ReturnType<typeof newGrowth>
const isKeys=(v:string[],options:string[])=>Array.isArray(v)&&v.length<=options.length&&
 new Set(v).size===v.length&&v.every(id=>options.includes(id))
export function restoreGrowth(g:Growth|undefined):Growth{
 if(g===undefined)return newGrowth()
 const {today:d,missions:w}=g
 if(w&&w.refunded===undefined)w.refunded=[]
 if(g.restored===undefined)g.restored=0
 if(!whole(g.restored))throw Error('도시 복구 기록 손상')
 if(g.scoutSeconds===undefined)g.scoutSeconds=0
 if(!whole(g.scoutSeconds)||g.scoutSeconds>scoutLimit)throw Error('보스 분석 시간 손상')
 if(g.previousPrices===undefined)g.previousPrices=[]
 if(!Array.isArray(g.previousPrices)||g.previousPrices.length>8||g.previousPrices.some(n=>!whole(n)||n>45))throw Error('장비 이전 단가 기록 손상')
 if(g.schema!==1||!d||!w||![g.failures,g.day,g.week,g.visits,g.subStart,g.subEnd,g.spent,g.carry,g.freezeMs,d.quick,d.ad,d.paid,w.growth,w.fusion,w.boss].every(whole)||
  ![g.skip,g.lab,d.check,d.member,w.kit].every(v=>typeof v==='boolean')||
   !Array.isArray(w.refunded)||w.refunded.length>8||w.refunded.some(n=>!whole(n))||
  !Number.isFinite(w.time)||w.time<0||g.carry>=6000000||g.subStart>g.subEnd||g.subEnd>g.subStart+rules.member.days||
  !isKeys(d.orders,rules.packs.map(p=>p.id))||!isKeys(w.done,rules.weekly.map(r=>r.key))||
  !Array.isArray(g.history)||g.history.length>24||g.history.some(v=>!v||typeof v.id!=='string'||!/^[a-z0-9-]{1,24}$/.test(v.id)||
   ![v.at,v.minutes,v.gold,v.blue,v.red,v.items,v.scrolls,v.tickets,v.parts].every(whole)||
   v.away!==undefined&&(v.id!=='away'||!validSnapshot(v.away))))throw Error('성장 보상 기록 손상')
 return g
}
const study=economy.walls.learn
const scoutStep=study.awayHours*3600
export const scoutLimit=study.awayMax*scoutStep
export const idleIntel=(s:Profile)=>Math.min(study.awayMax,Math.floor(s.growth.scoutSeconds/scoutStep))
export function bossIntel(s:Profile){
 const {perPoint,limit,max,lateEvery}=economy.walls.learn
 const n=s.growth.failures
 return Math.min(max,idleIntel(s)+Math.min(limit,Math.floor(n/perPoint))+Math.floor(Math.max(0,n-limit*perPoint)/lateEvery))
}
export const isMember=(s:Profile,ms=gameTime())=>ms>0&&dayIndex(ms)>=s.growth.subStart&&dayIndex(ms)<s.growth.subEnd
export const maxHours=(s:Profile,ms=gameTime())=>isMember(s,ms)?income.memberHours:income.awayCapHours
export const validTime=(s:Profile,ms=gameTime())=>ms>0&&Number.isSafeInteger(ms)&&ms+economy.time.allowanceMinutes*60000>=s.run.last&&dayIndex(ms)>=s.growth.day
// No backward reset and no retrospective extra check-ins after skipping a day.
export function rollover(s:Profile,ms=gameTime()){
 if(!validTime(s,ms))return false
 const g=s.growth,d=dayIndex(ms),w=weekIndex(ms)
 if(d>g.day){g.day=d;g.today=daily()}
 if(w>g.week){g.week=w;g.missions=weekly()}
 return true
}
export function track(s:Profile,key:Mission,count:number,ms=gameTime()){
 if(count<=0||!Number.isFinite(count)||!rollover(s,ms))return
 s.growth.missions[key]+=count
}
// A refunded slot can be restored without cost. Only count levels above the
// highest level refunded on that slot in this mission week.
export function trackSlot(s:Profile,slot:number,from:number,to:number){
 if(!rollover(s))return
 const w=s.growth.missions
 if(!to){
  while(w.refunded.length<=slot)w.refunded.push(0)
  w.refunded[slot]=Math.max(w.refunded[slot],from)
 }else if(to>(w.refunded[slot]??0))w.growth++
}
export function record(s:Profile,log:ClaimLog){
 s.growth.history.unshift(log)
 if(s.growth.history.length>24)s.growth.history.length=24
}
