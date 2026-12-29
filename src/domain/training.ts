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
 const base=[5,15,10,3,10,1][i]*Math.min(5,lv)
 return base+[100,300,200,20,150,30][i]*Math.log1p(Math.max(0,lv-5)/25)/Math.log1p((trainingMax-5)/25)
}
export function quote(lv:number,count:number){
 const n=Math.min(trainingMax-lv,count)
 return {n,price:25*n*(2*lv+n+1)}
}
