import {regular,crafted,dropSlots} from './gearCatalog'
import rules from '../data/progression.json'
import {endStage,allStages,rules as campaign} from './campaign'
import type {Profile} from '../meta'
export {rules as gates}
type Mark={cuts:number,won:boolean}
export const newJourney=()=>({chapters:{} as Record<number,Mark>})
export function restoreJourney(raw:ReturnType<typeof newJourney>|undefined){
 const journey=newJourney()
 if(!raw)return journey
 for(let i=0;i<allStages/campaign.length;i++){
  const m=raw.chapters?.[i]
  if(m&&Number.isInteger(m.cuts)&&m.cuts>=0&&m.cuts<=3)journey.chapters[i]={cuts:m.cuts,won:m.won===true}
 }
 return journey
}
export function stageName(n:number){
 const local=(Math.max(1,n)-1)%endStage
 return (Math.floor(local/campaign.length)+1)+'-'+(local%campaign.length+1)
}
export const stageGoal=(n:number)=>n?stageName(n)+' 돌파':'처음부터'
export const reached=(s:Profile,n:number)=>s.run.best>=n
export const itemPool=(s:Profile)=>rules.gear.filter((n,i)=>reached(s,n)||s.seconds>=rules.gearSeconds[i]).length
// One item per set in each of the eight slots. Roll the slot independently of its set.
export function gearFromRoll(s:Profile,roll:number){
 const n=Math.min(1-Number.EPSILON,Math.max(0,roll))*dropSlots,slot=Math.floor(n)
 return regular[Math.floor((n-slot)*itemPool(s))][slot]
}
export const relicOpen=(s:Profile,id:number)=>s.vault[id]?.lv>0||reached(s,rules.relics[Math.floor(id/3)])||s.seconds>=rules.relicSeconds[Math.floor(id/3)]
export const canCraft=(s:Profile)=>reached(s,rules.craft)||s.seconds>=120||s.seen.some(crafted)
export const canInvest=(s:Profile)=>((reached(s,rules.talent)||s.seconds>=60)&&s.runs>0)||s.tree.some(Boolean)
export const autoOpen=(s:Profile,h:number,i:number,lv:number)=>s.crew[h].lv>=lv&&reached(s,rules.auto[i])
export function chapterIndex(s:Profile){
 const r=s.run
 return r.difficulty*campaign.chapters.length+Math.floor(Math.min(endStage-1,r.cleared)/campaign.length)
}
export function chapterTask(s:Profile,index=chapterIndex(s)){
 const local=index%campaign.chapters.length,needed=rules.cuts[local],boss=rules.boss.includes(local+1)
 const mark=s.journey.chapters[index]??{cuts:0,won:false}
 const end=(index+1)*campaign.length
 const passed=s.run.best>=end
 const ready=mark.cuts>=needed&&(!boss||mark.won)
 const condition='전원 '+needed+'개 차단'+(boss?' · 최종 보스 처치':'')
 return {index,end,chapter:local+1,needed,boss,mark,passed,ready,condition}
}
// Both goals remember a personal best in this difficulty and chapter. Replaying a
// different map, or rebirthing, must never let an earlier boss sign off a later one.
export function recordChapter(s:Profile,index:number,cuts:number,won:boolean){
 if(index!==chapterIndex(s)||!Number.isInteger(cuts)||cuts<0||cuts>3)return false
 const {mark}=chapterTask(s,index)
 if(cuts<=mark.cuts&&(!won||mark.won))return false
 s.journey.chapters[index]={cuts:Math.max(cuts,mark.cuts),won:won||mark.won}
 return true
}
// A mission is always optional. It helps the current chapter only.
export function fieldShield(s:Profile){
 const best=s.run.best-chapterIndex(s)*campaign.length
 return rules.shieldAt.filter(n=>best>=n).length*rules.shieldPer
}
export function routeHint(stage:number,time:number){
 const seconds=time%60
 return stageGoal(stage)+' 또는 전투 누적 '+(time>=60?Math.floor(time/60)+'분':'')+(seconds?seconds+'초':'')
}
