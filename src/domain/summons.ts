import type {Profile} from '../meta'
import rules from '../data/summons.json'
import heroes from '../data/heroes.json'
import gear from '../data/gear.json'
import moves from '../data/autoSkills.json'
import {batch} from './relics'
import {models,dropSlots} from './gearCatalog'
import {autoOpen,itemPool} from './progression'

export const drawConfig=rules
export const pools=['crew','skill','gear'] as const
export type Pool=typeof pools[number]
export type DrawTab='relic'|Pool
export const titles:Record<DrawTab,string>={relic:'유물',crew:'캐릭터',skill:'스킬',gear:'고급 장비'}
export const drawLogLimit=20
// Record the state immediately after each item, including repeated results
// within a batch. Restoring receipts must never grant their contents again.
export type DrawItem={id:number,level:number,refund:number,uid?:number,overclock?:true,previous?:number}
export type DrawReceipt={at:number,paid:number,items:DrawItem[]}
type History=Record<Pool,DrawReceipt[]>
export const moveCatalog=moves.pilots.flatMap((kit,hero)=>kit.map((v,slot)=>({hero,slot,...v})))
export const emptyDraws=()=>({levels:moveCatalog.map(()=>0),history:{crew:[],skill:[],gear:[]} as History})
type DrawState=ReturnType<typeof emptyDraws>
const safe=(n:number,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const validPrize=(k:Pool,p:DrawItem)=>{
 if(!p||!safe(p.id)||!safe(p.refund,0,Math.floor(Number.MAX_SAFE_INTEGER/batch)))return false
 if(k==='gear')return !!gear[p.id]&&safe(p.uid!,1)&&!p.refund&&rules.gear.ranks.some(r=>r.rank===p.level)
 const cap=k==='crew'?rules.crew.maxStars:rules.skill.maxLevel
 if(k==='skill'&&p.overclock!==undefined&&
  (p.overclock!==true||!safe(p.previous!,0,rules.skill.maxLevel-1)||p.level!==Math.min(rules.skill.maxLevel,p.previous!+rules.skill.bonusLevels)||p.refund))return false
 return !!(k==='crew'?heroes[p.id]:moveCatalog[p.id])&&safe(p.level,1,cap)&&(!p.refund||p.level===cap)
}
export function restoreDraws(saved?:DrawState){
 const next=emptyDraws()
 if(saved===undefined)return next
 if(!saved||!Array.isArray(saved.levels)||saved.levels.length!==moveCatalog.length||
    !saved.levels.every(n=>safe(n,0,rules.skill.maxLevel)))throw Error('자동 스킬 강화 기록 손상')
 next.levels=saved.levels.slice()
 for(const k of pools){
  const entries=saved.history?.[k]
  if(!Array.isArray(entries))continue
  next.history[k]=entries.filter(e=>e&&safe(e.at,0,8640000000000000)&&safe(e.paid)&&Array.isArray(e.items)&&
    [1,batch].includes(e.items.length)&&e.items.every(p=>validPrize(k,p))).slice(0,drawLogLimit)
 }
 return next
}
export const skillId=(h:number,i:number)=>h*moves.levels.length+i
export const autoBonus=(s:Profile,h:number,i:number)=>s.draws.levels[skillId(h,i)]*rules.skill.damage
export const activeMove=(s:Profile,h:number,i:number)=>s.characters.includes(heroes[h].name)&&autoOpen(s,h,i,moves.levels[i])
export const moveMultiplier=(s:Profile,h:number,i:number)=>activeMove(s,h,i)?1+autoBonus(s,h,i)/100:1
export const canProgress=(s:Profile,k:Pool)=>k==='crew'
 ?heroes.some(h=>!s.characters.includes(h.name)||s.crew[h.id].star<rules.crew.maxStars)
 :k==='skill'?s.draws.levels.some(n=>n<rules.skill.maxLevel):true

export function weightedIndex(sample:number,weights:number[]){
 if(!Number.isFinite(sample)||sample<0||sample>=1)return -1
 let sum=0
 return weights.findIndex(w=>sample<(sum+=w)/100)
}
// The same slot, set and variant probabilities as live equipment drops.
export function equipmentOdds(s:Profile){
 const sets=itemPool(s)
 return gear.filter(g=>g.set<sets).map(g=>({
  ...g,share:1/(dropSlots*sets*models[g.set][g.slot].length)
 }))
}
