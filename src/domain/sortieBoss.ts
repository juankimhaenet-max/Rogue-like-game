import {economy,interpolate} from './economy'
import {endStage} from './campaign'
import hunt from '../data/hunt.json'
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
 return {leadEvery:difficulty?leadEvery:tuning.easyLead[chapter],lockRadius}
}

// Enemy health is fixed by the map. Only the player's damage reads equipment.
export function bossRules(s:Profile,stage=sector(s.run)){
 const difficulty=s.run.difficulty,chapter=stage.chapter
 const zone=difficulty*endStage+stage.n
 const pressure=tuning.pressure
 const swarm=interpolate(pressure.swarm,zone)
 const mobOpening=interpolate(pressure.mobOpening,zone)
 const mobFinish=interpolate(pressure.mobFinish,zone)
 const elite=interpolate(pressure.elite,zone)
 const counter=canCounter(chapter,difficulty)
 const {hp,impact:hit}=tuning.chapters[chapter]
 const impact=hit*(difficulty?1:tuning.easyHit[chapter])*tuning.duel.hit*(1+.04*difficulty)
 const recommended=tuning.recommend[difficulty][chapter]
 const endurance=(difficulty?tuning.duel.advanced:tuning.duel.easy)[chapter]
 const health=hunt.bossHealth*interpolate(economy.sortie.resist,zone)*interpolate(pressure.boss,zone)*hp*endurance*(difficulty?1:tuning.easyHp[chapter])*tuning.tierHp[difficulty]*(1+bossBonus(recommended)*slots.length/100)
 const predict=prediction(chapter,difficulty)
 if(!difficulty&&!chapter&&stage.part>=5)predict.leadEvery=2
 const opening=difficulty>=2?{...tuning.opening,bonus:difficulty===4?tuning.opening.agiBonus:tuning.opening.bonus}:undefined
 return {health,impact,opening,swarm,mobOpening,mobFinish,elite,midBoss:pressure.midBoss,counter,recoat:tuning.recoat,...predict,recommended,...bossLoadout(s)}
}

export function canCounter(chapter:number,difficulty:number){
 return difficulty>0||chapter+1>=tuning.pressure.counter.chapter
}

// Pressure depends on the zone and kills, never on a player's current gear.
export function swarmHealth(kills:number,scale:number){
 const [start,end]=tuning.pressure.ramp
 return 1+(scale-1)*Math.min(1,Math.max(0,(kills-start)/(end-start)))
}

// Give early packs time to engage. Ease off this part of their health as
// denser waves and tougher enemy types take over, preserving the kill pace.
export function huntHealth(id:number,kills:number,rules:ReturnType<typeof bossRules>){
 if(id===9)return rules.midBoss
 if(id===8)return rules.elite
 const mix=interpolate(tuning.pressure.mobMix,kills)
 return (rules.mobFinish+(rules.mobOpening-rules.mobFinish)*mix)*swarmHealth(kills,rules.swarm)
}
