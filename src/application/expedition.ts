import {canEquipSkill} from '../domain/traits'
import {slotted} from '../domain/training'
import {refreshEquipment,simulate} from '../domain/encounter'
import {activeCuts} from '../domain/outage'
import {skills,bulk,gearDrop,rating,type Profile} from '../meta'
import {elapsed,level,output,sector,position,endStage,difficulties} from '../domain/campaign'

const dropInterval=180
export const dropWait=(s:Profile)=>Math.ceil(dropInterval-s.run.seconds%dropInterval)

export function accrue(s:Profile,seconds:number){
 const r=s.run,before=r.seconds,previousLevel=level(r)
 r.seconds+=seconds
 const units=(period:number)=>Math.floor(r.seconds/period)-Math.floor(before/period)
 const xp=units(6)*(10+Math.floor(r.best/30)),gold=units(10)*(2+Math.floor(r.best/30))
 r.xp+=xp;s.gold+=gold;s.alloy+=units(60);s.core+=units(900)
 const i=r.trainingTarget,old=r.research[i]
 let trained=''
 if(units(6)&&old<250&&canEquipSkill(r.pilot,i)){
  r.research[i]=Math.min(250,old+units(6))
  if(Math.floor(old/50)<Math.floor(r.research[i]/50)){
   trained=skills[i].name+' Lv.'+Math.floor(r.research[i]/50)
   const slots=slotted(r)
   if(old<50&&slots.length<3&&!slots.includes(i)){r.skills=[...slots,i];trained+=' 자동 장착'}
  }
 }
 const drops=units(dropInterval)
 if(drops){
  rating(s)
  for(let i=0;i<drops;i++)gearDrop(s,false)
  if(s.autoFuse)bulk(s)
 }
 if(trained||previousLevel!==level(r))refreshEquipment(s)
 return {gold,xp,drops,trained}
}
export function resume(s:Profile,now:number){
 const seconds=elapsed(s.run,now)
 if(seconds<6)return ''
 const loot=accrue(s,seconds)
 return '방치 보상  ·  EXP +'+loot.xp+'　+'+loot.gold+' G　장비 '+loot.drops+(loot.trained?" · "+loot.trained:"")
}
export function advance(s:Profile,dt:number){
 const r=s.run,target=sector(r)
 const {trained}=accrue(s,dt)
 const first=r.best<=position(r)
 const cut=activeCuts(r)
 if(simulate(s,dt)){
  const bonus=first?(target.part===30?1000:target.boss?250:40)*(1+r.difficulty):0
  r.xp+=bonus;s.gold+=bonus/5
  if(first&&target.boss)s.core++
  if(r.cleared===endStage&&first)return difficulties[r.difficulty+1]?.name?difficulties[r.difficulty+1].name+' 해금! 지도를 열어 진입하세요':'AGI 정복 완료!'
  if(cut)return '약화된 보스 격파!  EXP +'+bonus+' · '+bonus/5+' G'+(trained?' · '+trained:'')
  return trained||(bonus?'돌파!  EXP +'+bonus+'　+'+bonus/5+' G':'재돌파 완료')
 }
 return trained
}
export function status(s:Profile){
 const r=s.run,p=rating(s),lv=level(r)
 return {...sector(r),power:output(r,p),base:p,lv,xp:r.xp-100*(lv-1)**2,need:100*(2*lv-1)}
}
