import {skillRanks} from './ranks'
import catalog from '../data/sharedSkills.json'
import skills from '../data/skills.json'
import field from '../data/fieldSkills.json'
import type {Profile} from '../meta'

// Append only. Existing discovery IDs and pinned pairs must survive an update.
export const commonSkills=catalog.map(m=>({...m,tier:skillRanks[m.rarity]}))
export const commonGrades=skillRanks.slice(1)
export const commonStart=skills.length+field.length
export const commonCard=(id:number)=>id+commonStart
export const commonIndex=(id:number)=>id-commonStart
export const commonFor=(id:number)=>commonSkills[commonIndex(id)]
export const commonOwned=(s:Profile,id:number)=>!!catalog[id]&&s.draws.shared[id]===1
export const remainingCommon=(s:Profile)=>s.draws.shared.filter(n=>!n).length
// Drawing is the only way to unlock a card. The two buttons use the same pool.
// Use integer weights to sample, and round only the percentages shown in the UI.
export function commonPool(s:Profile){
 const weights=catalog.map((m,i)=>commonOwned(s,i)?0:m.weight)
 const total=weights.reduce((a,b)=>a+b,0)
 const share=(weight:number)=>total?Number((100*weight/total).toFixed(2)):0
 const byGrade=(tier:string)=>share(weights.reduce((n,v,i)=>n+(commonSkills[i].tier===tier?v:0),0))
 return {total,weights,byGrade,percent:(id:number)=>share(weights[id])}
}
export function pickCommon(s:Profile,sample:number){
 const {total,weights}=commonPool(s)
 if(!total||!Number.isFinite(sample)||sample<0||sample>=1)return -1
 let sum=0
 return weights.findIndex(w=>w>0&&sample<(sum+=w)/total)
}
export const commonStrength=(id:number,lv:number)=>Math.round(catalog[id].fieldPower*(100+(lv-1)*45)/100)
export const commonInterval=(id:number,lv:number,forms=0)=>Number((catalog[id].period*(1-(lv-1)*.12)*(1-Math.max(0,forms-1)*.1)).toFixed(2))
export const sharedBenefit=(id:number,lv:number)=>id===1?5+lv:id===3?2+lv*.5:0
export const commonFieldLabel=(id:number,lv:number)=>{
 const n=sharedBenefit(id,lv)
 return commonInterval(id,lv)+'초마다 '+(n?(id===1?'보호막 ':'체력 회복 ')+n+'% · ':'')+'위력 '+commonStrength(id,lv)
}
