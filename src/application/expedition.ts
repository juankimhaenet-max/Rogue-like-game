import {recordDebut} from '../domain/concert'
import {temper,wornLevels} from '../domain/gearCatalog'
import {markPace} from './betaShop'
import {stageReward} from '../domain/growthMilestones'
import {pilotRating} from '../domain/pilotGrowth'
import {bonus} from '../domain/training'
import {refreshEquipment,stepEncounter,type RoundEnd} from '../domain/encounter'
import {activeCuts} from '../domain/outage'
import {chapterGift,crewGates} from '../domain/crewAccess'
import {calc,gearDrop,gear,rating,type Profile} from '../meta'
import {rules,elapsed,level,output,sector,position,endStage,difficulties} from '../domain/campaign'

const dropInterval=180
export const dropWait=(s:Profile)=>Math.ceil(dropInterval-s.run.seconds%dropInterval)

export const incomeRate=(s:Profile)=>1+(bonus(2,s.up[2])+(calc(s,s.run.pilot).gold||0))/100
export const goldPerMinute=(s:Profile)=>Math.floor((2+Math.floor(s.run.best/30))*6*incomeRate(s)+1e-7)
export function accrue(s:Profile,seconds:number){
 const r=s.run,before=r.seconds,previousLevel=level(r),blue=s.alloy,red=s.core,coins=s.gold
 r.seconds+=seconds
 const units=(period:number)=>Math.floor(r.seconds/period)-Math.floor(before/period)
 const xp=units(6)*(10+Math.floor(r.best/30))
 // Carry fractional gold across ten-second ticks. The cadence is identical offline.
 const value=units(10)?(2+Math.floor(r.best/30))*incomeRate(s):0
 const gold=Math.floor(Math.floor(r.seconds/10)*value+1e-7)-Math.floor(Math.floor(before/10)*value+1e-7)
 r.xp+=xp;s.gold+=gold;s.alloy+=units(60);s.core+=units(900)
 const drops=units(dropInterval)
 const fused=0
 if(drops){
  rating(s)
  for(let i=0;i<drops;i++)gearDrop(s,false)
 }
 if(previousLevel!==level(r))refreshEquipment(s)
 return {gold:s.gold-coins,xp,drops,fused,blue:s.alloy-blue,red:s.core-red}
}
export type Away={duration:string;detail:string;gear:string}
export function resume(s:Profile,now:number,notify?:(receipt:Away)=>void){
 const seconds=elapsed(s.run,now)
 if(seconds<6)return ''
 const loot=accrue(s,seconds)
 const min=Math.floor(seconds/60),sec=seconds%60
 const duration=(min?min+'분 ':'')+(sec?sec+'초':'')
 const detail='골드 +'+loot.gold+' · 다이아 +'+loot.blue+' · 레드다이아 +'+loot.red
 const gear='EXP +'+loot.xp+' · 장비 '+loot.drops+'개'+(loot.fused?' · 합성 '+loot.fused+'회':'')
 notify?.({duration:duration.trim(),detail,gear})
 return '방치 보상 · '+duration.trim()+' 적용 · 구역 유지 · '+detail+' · '+gear
}
export function advance(s:Profile,dt:number,onEnd?:(result:RoundEnd)=>void){
 const r=s.run,target=sector(r)
 accrue(s,dt)
 const previousBest=r.best,first=previousBest<=position(r)
 const pilot=first&&target.part===rules.length&&r.difficulty===0
  ?crewGates.findIndex(g=>g.required===previousBest+1&&s.characters.includes(g.name)):-1
 const gift=pilot>0&&chapterGift(s,pilot)
 const cut=activeCuts(r)
 const next=s.next,result=stepEncounter(s,dt)
 const mythic=s.next>next?'★ 신화 '+gear[s.bag[s.bag.length-1].id].name+' 자동 잠금':''
 if(result==='clear'){
  const bonus=first?(target.part===30?1000:target.boss?250:40)*(1+r.difficulty):0
  const gold=Math.floor(bonus/5*incomeRate(s)+1e-7)
  r.xp+=bonus;s.gold+=gold
  if(first&&target.boss)s.core++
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
