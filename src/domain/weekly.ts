import rules from '../data/weekly.json'
import {rules as maps} from './campaign'
export {rules as weeklyRules}

const span=7*86400000
// 1970-01-05 00:00 KST was a Monday. UTC arithmetic ignores the device's DST.
const origin=Date.UTC(1970,0,4,15)
export const weekOf=(now=Date.now())=>Math.floor((now-origin)/span)
export const nextMonday=(week:number)=>origin+(week+1)*span
export function weekCaption(week:number){
 const date=new Date(nextMonday(week)+9*3600000)
 return (date.getUTCMonth()+1)+'월 '+date.getUTCDate()+'일 00시 교체 · 한국 시간'
}
export function layout(week:number){
 const chapter=week%maps.chapters.length,pattern=week%rules.formations.length
 return {week,chapter,pattern,station:maps.chapters[chapter][0],formation:rules.formations[pattern]}
}
export type WeeklyCard={
 points:number,seconds:number,cuts:number,quick:number,avoided:number,fired:number,health:number,cleared:boolean
}
type Table=(WeeklyCard|null)[][]
const table=():Table=>Array.from({length:3},()=>rules.tiers.map(()=>null))
export const emptyWeekly=()=>({
 unlocked:false,access:0,week:-1,bests:table(),lastWeek:table(),trios:0,stamps:[0,0,0],
 careers:Array.from({length:3},()=>({plays:0,clears:0,badge:0,points:0}))
})
export type Weekly=ReturnType<typeof emptyWeekly>
const bounded=(n:unknown,limit:number)=>Number.isSafeInteger(n)?Math.max(0,Math.min(limit,Number(n))):0
export function score(card:Omit<WeeklyCard,'points'>):WeeklyCard{
 const p=rules.points
 const points=card.cuts*p.relay+card.quick+card.avoided*p.dodge+
  (card.cleared?p.survival+Math.round(p.hp*card.health/1000):0)
 return {...card,points}
}
function restoreTable(raw?:Table){
 return table().map((row,h)=>row.map((_,i)=>{
  const c=raw?.[h]?.[i]
  if(!c)return null
  const seconds=bounded(c.seconds,rules.seconds),cuts=bounded(c.cuts,3),fired=bounded(c.fired,rules.traces.length)
  const health=bounded(c.health,1000)
  return score({seconds,cuts,quick:bounded(c.quick,cuts*rules.points.quick),fired,avoided:bounded(c.avoided,fired),health,
   cleared:c.cleared===true&&seconds===rules.seconds&&health>0})
 }))
}
export function restoreWeekly(raw:Partial<Weekly>|undefined,earned:boolean){
 const w=emptyWeekly()
 w.unlocked=earned||raw?.unlocked===true
 if(!w.unlocked)return w
 w.access=bounded(raw?.access,rules.tiers.length-1)
 w.trios=bounded(raw?.trios,1e6)
 const week=raw?.week
 if(typeof week==='number'&&Number.isSafeInteger(week)&&week>=0&&week<=weekOf()+1){
  w.stamps=w.stamps.map((_,i)=>bounded(raw?.stamps?.[i],3))
  w.week=week;w.bests=restoreTable(raw?.bests);w.lastWeek=restoreTable(raw?.lastWeek)
 }
 w.careers=w.careers.map((_,i)=>{
  const c=raw?.careers?.[i]
  const plays=bounded(c?.plays,1e8)
  return {plays,clears:bounded(c?.clears,plays),badge:bounded(c?.badge,3),points:bounded(c?.points,10000)}
 })
 return w
}

export function records(w:Weekly,week:number){
 return week===w.week?w.bests:week===w.week-1?w.lastWeek:table()
}
export const thresholds={cuts:2,dodges:3}
export const qualifies=(card:WeeklyCard)=>card.cleared&&card.cuts>=thresholds.cuts&&card.avoided>=thresholds.dodges
export const stamp=(card:WeeklyCard)=>!card.cleared?'미완주':card.points>=9500?'S+':card.points>=8600?'S':card.points>=7000?'A':card.points>=5000?'B':'C'
export function register(w:Weekly,week:number,hero:number,tier:number,card:WeeklyCard){
 if(!w.unlocked||!rules.tiers[tier]||tier>w.access||!w.careers[hero]||week<w.week-1)return
 if(week>w.week){
  w.lastWeek=week===w.week+1?w.bests:table()
  w.bests=table();w.week=week;w.stamps=[0,0,0]
 }
 const row=records(w,week)[hero]
 const previous=row[tier],improved=!previous||card.points>previous.points||card.points===previous.points&&card.seconds>previous.seconds
 if(improved)row[tier]=card
 const pilot=w.careers[hero],before=pilot.badge,prior=w.access
 pilot.plays++
 if(card.cleared)pilot.clears++
 pilot.points=Math.max(pilot.points,card.points)
 let trio=false
 if(qualifies(card)){
  if(week===w.week){
   const done=w.stamps.every(Boolean)
   w.stamps[hero]=Math.max(w.stamps[hero],tier+1)
   if(!done&&w.stamps.every(Boolean)){w.trios++;trio=true}
  }
  pilot.badge=Math.max(before,tier+1)
  w.access=Math.max(prior,Math.min(rules.tiers.length-1,tier+1))
 }
 return {card,previous,improved,trio,badge:pilot.badge>before,opened:w.access>prior}
}
