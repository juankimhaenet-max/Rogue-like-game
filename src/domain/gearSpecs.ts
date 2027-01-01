import {Build,balance,type Profile} from '../meta'
import {bonus} from './training'
import {level,multiplier,output} from './campaign'
import {pilotRating} from './pilotGrowth'
import {bossRules} from './sortieBoss'
import {wornPieces} from './gearCatalog'
import {measure} from './autoEquip'
import {effect,squadCount} from './skillEffects'
import {fieldShield} from './progression'
import {isRelicTrigger} from './relics'

// Use the same permanent build and caps as Circuit. Exclude conditional effects,
// elapsed-time buffs and all choices the player may make during the sortie.
function attributes(s:Profile,h:number,manual:boolean){
 const build=new Build(s,h,manual?balance.sortie.cap:5)
 const v=build.v
 const train=(i:number)=>manual?0:bonus(i,s.up[i]||0)
 const haste=Math.min(balance.haste,v.haste||0)
 const period=Math.max(.38,(h===2?.85:1)*(1-haste/100))/(1+train(3)/100)
 const hp=Math.min(balance.maxHP,Math.round(v.hp))+train(1)
 return {
  v,hp,attack:Math.min(balance.attack,v.attack||0)+train(0)+(h===0?10:0),
  cooldown:100*(1-period),crit:Math.min(90,Math.min(balance.crit,v.crit||0)+train(6)),
  critical:(1.55+Math.min(1.5,(v.power||0)/100))*100+train(7),
  armor:Math.min(balance.armor,(v.armor||0)+(v.drone||0))+train(9),reduction:train(5),
  evade:Math.min(balance.evade,v.evade||0),boss:(v.boss||0)+(v.hunter||0)+train(4),
  regen:(effect.regen(v.regen||0)+effect.medic(v.medic||0)+train(8))*(1+(v.heal||0)/100),
  squad:squadCount(v),element:Math.min(100,v.element||0),rolls:build.rolls
 }
}

const covered=new Set(['teamForce','gearForce','hp','attack','haste','crit','power','armor','evade','boss','hunter','regen','medic','heal','element','speed','range','magnet','reroll'])
export function gearSpecs(s:Profile,h:number){
 const auto=attributes(s,h,false),field=attributes(s,h,true)
 const current=measure(s,h),boss=bossRules(s),pieces=wornPieces(s)
 // The ordinary rating() refreshes the historical high. Inspecting gear is read-only.
 const pilot=s.run.pilot===h?s:{...s,run:{...s.run,pilot:h}}
 const power=output(s.run,current.power,pilotRating(pilot)*(1+current.lobby/100))
 const extra=Array.from(new Set([...Object.keys(auto.v),...Object.keys(field.v)]))
  .filter(k=>!covered.has(k)&&!isRelicTrigger(k)&&(auto.v[k]||field.v[k]))
 const speed=Math.min(35,field.v.speed||0)+(h===1?8:0)
 return {current,boss,pieces,auto,field,extra,power,speed,level:level(s.run),
  entryShield:fieldShield(s),rebirth:multiplier(s.run)}
}
