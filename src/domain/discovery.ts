import {commonIndex,commonOwned,commonStart} from './sharedSkills'
import steps from '../data/skillUnlocks.json'
import {fieldSkills} from './arsenal'
import type {Profile} from '../meta'
const threshold=fieldSkills.map(d=>steps.find(s=>s.id===d.id)?.seconds||0)
export const discovered=(s:Profile,id:number,time=0)=>id>=commonStart
 ?commonOwned(s,commonIndex(id)):s.seconds+time+1e-7>=threshold[id]||s.known.includes(id)
export const unlockTime=(s:Profile,id:number,time=0)=>discovered(s,id,time)?0:id>=commonStart?Infinity:Math.max(0,Math.ceil(threshold[id]-s.seconds-time-1e-7))
export const nextDiscovery=(s:Profile,time=0)=>steps.find(step=>!discovered(s,step.id,time))
export const newlyOpen=(s:Profile,time:number)=>steps.filter(step=>!discovered(s,step.id)&&discovered(s,step.id,time)).map(step=>step.id)
// If the run ended before the next draft or the pilot could not use a skill,
// carry its first appearance into the next compatible run. Never force a pick.
export const awaitingDraft=(s:Profile,time:number,seen:Set<number>)=>
 [...new Set([...s.unseen,...newlyOpen(s,time)])].filter(id=>!seen.has(id)&&!s.known.includes(id))
export const restoreUnseen=(s:Profile)=>[...fieldSkills.slice(commonStart),...steps].filter(({id})=>Array.isArray(s.unseen)&&s.unseen.includes(id)&&discovered(s,id)&&!s.known.includes(id)).map(d=>d.id)
export function progressToNext(s:Profile,time=0){
 const next=nextDiscovery(s,time)
 if(!next)return
 const previous=steps[steps.indexOf(next)-1]?.seconds||0
 const fraction=(s.seconds+time-previous)/(next.seconds-previous)
 return {id:next.id,remaining:unlockTime(s,next.id,time),percent:Math.floor(100*Math.max(0,Math.min(1,fraction)))}
}
export const availableCount=(s:Profile)=>fieldSkills.filter(d=>discovered(s,d.id)).length
export const duration=(t:number)=>Math.floor(t/60)?Math.floor(t/60)+'분'+(t%60?' '+t%60+'초':''):t+'초'
