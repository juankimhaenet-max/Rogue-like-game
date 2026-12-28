import {canEquipSkill} from '../domain/traits'
import {simulate} from '../domain/encounter'
import {bulk,gearDrop,rating,type Profile} from '../meta'
import {elapsed,level,output,sector} from '../domain/campaign'

export function accrue(s:Profile,seconds:number){
 const r=s.run,before=r.seconds
 r.seconds+=seconds
 const units=(period:number)=>Math.floor(r.seconds/period)-Math.floor(before/period)
 const xp=units(6)*(10+Math.floor(r.best/30)),gold=units(10)*(2+Math.floor(r.best/30))
 r.xp+=xp;s.gold+=gold;s.alloy+=units(60);s.core+=units(900)
 const drops=units(180)
 if(drops){
  rating(s)
  for(let i=0;i<drops;i++)gearDrop(s,false)
  if(s.autoFuse)bulk(s)
 }
 return {gold,xp,drops}
}
export function resume(s:Profile,now:number){
 const seconds=elapsed(s.run,now)
 if(seconds<6)return ''
 const loot=accrue(s,seconds)
 return '방치 보상  ·  EXP +'+loot.xp+'　+'+loot.gold+' G　장비 '+loot.drops
}
export function advance(s:Profile,dt:number){
 const r=s.run,target=sector(r)
 accrue(s,dt)
 const first=r.best===r.cleared
 if(simulate(s,dt)){
  const bonus=first?(target.part===30?1000:target.boss?250:40):0
  r.xp+=bonus;s.gold+=bonus/5
  if(first&&target.boss)s.core++
  return bonus?'돌파!  EXP +'+bonus+'　+'+bonus/5+' G':'재돌파 완료'
 }
 return ''
}
export function study(s:Profile,ranks:number[],evo:number[]){
 const r=s.run
 let total=0
 ranks.forEach((n,i)=>{
  if(!n)return
  const gain=10+(n>=3?20:0)+(n>=5?40:0)+(evo.includes(i)?80:0)
  const locked=r.research[i]<50
  total+=Math.min(250-r.research[i],gain);r.research[i]=Math.min(250,r.research[i]+gain)
  if(locked&&canEquipSkill(r.pilot,i)&&r.research[i]>=50&&r.skills.length<3&&!r.skills.includes(i))r.skills.push(i)
 })
 return total
}
export function status(s:Profile){
 const r=s.run,p=rating(s),lv=level(r)
 return {...sector(r),power:output(r,p),base:p,lv,xp:r.xp-100*(lv-1)**2,need:100*(2*lv-1)}
}
