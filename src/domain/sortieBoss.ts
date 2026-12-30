import tuning from '../data/sortieBoss.json'
import type {Profile} from '../meta'
import {wornPieces} from './gearCatalog'
import slots from '../data/slots.json'
import {sector} from './campaign'

// All weapons, attacks and damage-over-time go through one final-boss bonus.
// Tempering the first five levels of each slot is deliberately cost-effective.
export const bossBonus=(level:number)=>Math.min(level,tuning.openingLevels)*tuning.firstPercent+
 Math.max(0,level-tuning.openingLevels)*tuning.laterPercent

export function bossLoadout(s:Profile){
 const levels=wornPieces(s).map(g=>g?.lv??0)
 return {
  average:levels.reduce((sum,lv)=>sum+lv,0)/levels.length,
  percent:levels.reduce((sum,lv)=>sum+bossBonus(lv),0)
 }
}

export function prediction(chapter:number,difficulty:number){
 const {leadEvery,lockRadius}=tuning.chapters[chapter]
 return {leadEvery:!chapter&&!difficulty?0:leadEvery,lockRadius}
}

// Enemy health is fixed by the map. Only the player's damage reads equipment.
export function bossRules(s:Profile,stage=sector(s.run)){
 const difficulty=s.run.difficulty,chapter=stage.chapter
 const {hp,impact}=tuning.chapters[chapter]
 const recommended=tuning.recommend[difficulty][chapter]
 const health=hp*tuning.tierHp[difficulty]*(1+bossBonus(recommended)*slots.length/100)
 return {health,impact,recoat:tuning.recoat,...prediction(chapter,difficulty),recommended,...bossLoadout(s)}
}
