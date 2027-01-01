import {gates,reached} from './progression'
import {autoBonus} from './summons'
import config from '../data/autoSkills.json'
import heroes from '../data/heroes.json'
import type {Profile} from '../meta'

export const milestones=config.levels
type Move={name:string,art:string,text:string,color:string,delay:number,cool:number,hits:number,power:number,area:number,boss?:number,guard?:number,heal?:number,mark?:number,paint?:number}
export const autoKits:Move[][]=config.pilots
export const weaponRules=config.weapon
export const emptyArmory=()=>({parts:0,levels:heroes.map(()=>0),converted:0})
type Armory=ReturnType<typeof emptyArmory>

export function restoreArmory(saved:Armory|undefined,legacy?:number[]):Armory{
 if(saved===undefined){
  const armory=emptyArmory()
  if(legacy!==undefined){
   if(!Array.isArray(legacy)||legacy.some(x=>!Number.isFinite(x)||x<0))throw Error('훈련 기록 손상')
   armory.parts=armory.converted=Math.ceil(legacy.reduce((sum,n)=>sum+Math.min(250,n),0)/10)
  }
  return armory
 }
 if(!saved||!Number.isSafeInteger(saved.parts)||saved.parts<0||!Array.isArray(saved.levels)||
  saved.levels.length!==heroes.length||saved.levels.some(v=>!Number.isInteger(v)||v<0||v>weaponRules.cap))throw Error('고유 무기 기록 손상')
 return {...saved,converted:Number.isSafeInteger(saved.converted)&&saved.converted>0?saved.converted:0}
}
export const partsFor=(grade:number)=>weaponRules.salvage[grade]
export const weaponDamage=(n:number)=>weaponRules.damage*n
export const hasteBonus=(n:number)=>Math.floor(n/weaponRules.speedStep)*weaponRules.cooldown
export const weaponPrice=(n:number)=>n>=weaponRules.cap?0:3+2*n+Math.floor(n*n*.6)
export function canForge(s:Profile,h=s.run.pilot){
 const cost=weaponPrice(s.armory.levels[h])
 return reached(s,gates.forge)&&!!heroes[h]&&s.characters.includes(heroes[h].name)&&cost>0&&s.armory.parts>=cost
}
import {track} from './growth'
export function forgeWeapon(s:Profile,h=s.run.pilot){
 if(!canForge(s,h))return false
 track(s,'growth',1)
 s.armory.parts-=weaponPrice(s.armory.levels[h])
 s.armory.levels[h]++
 return true
}
export function crewPrice(lv:number){return {gold:15*lv,blue:2*lv}}
export function canLevel(s:Profile,h=s.run.pilot){
 const c=s.crew[h],fee=crewPrice(c.lv)
 return c.lv<milestones[milestones.length-1]&&s.characters.includes(heroes[h].name)&&s.gold>=fee.gold&&s.alloy>=fee.blue
}
export const unlockedCount=(s:Profile,h=s.run.pilot)=>milestones.filter((lv,i)=>lv<=s.crew[h].lv&&reached(s,gates.auto[i])).length
export function upcoming(s:Profile,h=s.run.pilot){
 const lv=s.crew[h].lv,index=unlockedCount(s,h)
 return index<milestones.length?{index,level:milestones[index],stage:gates.auto[index],name:autoKits[h][index].name,left:Math.max(0,milestones[index]-lv)}:undefined
}
export function autoPeriod(s:Profile,h:number,index:number){
 const frequency=index===0?6-s.crew[h].star*.28:autoKits[h][index].cool
 return frequency*(1-hasteBonus(s.armory.levels[h])/100)
}
// This display multiplier never changes the highest recorded base power or drop tier.
export function pilotRating(s:Profile){
 const h=s.run.pilot,n=s.armory.levels[h],count=unlockedCount(s,h)
 let rating=1+.06*(count-1)
 for(let i=0;i<count;i++)rating+=.06*autoBonus(s,h,i)/100
 return (1+weaponDamage(n)/100)*rating/(1-hasteBonus(n)/100)
}
