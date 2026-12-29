import {bossInterval,difficulties,endStage,position,rules,type GridTarget,type Run} from './campaign'

export const perCut=6
export const cutLimit=3
const nextBoss=(completed:number)=>completed+bossInterval-completed%bossInterval

// Capture the frontier at launch. Visiting a cleared map must never retarget an outage.
export function targetFor(r:Run):GridTarget|null{
 if(position(r)!==r.best||r.cleared>=endStage)return null
 return {difficulty:r.difficulty,boss:nextBoss(r.cleared),cycle:r.cycles}
}
export function targetName(t:GridTarget){
 return (1+Math.floor((t.boss-1)/rules.length))+'-'+(1+(t.boss-1)%rules.length)
}
export function normalizeOutage(r:Run){
 const o=r.outage
 if(!o||o.cycle!==r.cycles||!Number.isInteger(o.difficulty)||!difficulties[o.difficulty]||
  o.difficulty!==Math.floor(r.best/endStage)||o.boss!==nextBoss(r.best%endStage)||
  !Number.isInteger(o.count)||o.count<1||o.count>cutLimit||typeof o.sortie!=='string'||!o.sortie)r.outage=null
 if(typeof r.lastSortie!=='string')r.lastSortie=''
}
export function storedCuts(r:Run,t:GridTarget|null){
 const o=r.outage
 return o&&t&&o.difficulty===t.difficulty&&o.boss===t.boss&&o.cycle===t.cycle?o.count:0
}
export function recordOutage(r:Run,t:GridTarget|null,count:number,sortie:string){
 if(!t||!sortie||!Number.isInteger(count)||count<=storedCuts(r,t)||count>cutLimit)return false
 const live=targetFor(r)
 if(!live||t.cycle!==live.cycle||t.boss!==live.boss||t.difficulty!==live.difficulty)return false
 r.outage={...t,count,sortie}
 return true
}
export function activeCuts(r:Run){
 const o=r.outage
 return o&&o.difficulty===r.difficulty&&o.boss===r.cleared+1&&o.cycle===r.cycles&&position(r)===r.best?o.count:0
}
export const reducedHp=(base:number,cuts:number)=>Math.max(1,Math.round(base*(100-perCut*cuts)/100))
