import training from '../data/autoTraining.json'
export {training}
import type {Run} from './campaign'
import {canEquipSkill} from './traits'

export function slotted(r:Run){
 return r.skills.filter(i=>canEquipSkill(r.pilot,i)&&r.research[i]>=50)
}
export function nextTraining(r:Run){
 const trainable=(i:number)=>canEquipSkill(r.pilot,i)&&r.research[i]<250
 if(trainable(r.trainingTarget))return -1
 const pool=r.research.map((_,i)=>i).filter(trainable)
 const useful=slotted(r).length<3?pool.filter(i=>r.research[i]<50):slotted(r).filter(trainable)
 return (useful.length?useful:pool).sort((a,b)=>r.research[b]-r.research[a])[0]??-1
}

export const trainingMax=9999
export function bonus(i:number,lv:number){
 if(!lv)return 0
 const {gain,late}=training[i]
 const base=gain*Math.min(5,lv)
 return lv<=5?base:base+late*Math.log1p((lv-5)/25)/Math.log1p((trainingMax-5)/25)
}
export function quote(lv:number,count:number,i=0){
 const n=Math.max(0,Math.min(trainingMax-lv,count))
 const {price,step}=training[i]
 return {n,price:n*price+step*n*(2*lv+n-1)/2}
}
