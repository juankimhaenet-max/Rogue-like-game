import type {Profile} from '../meta'
import heroes from '../data/heroes.json'
import draw from '../data/summons.json'

// Active team and equipment bonuses share one additive pool with relics.
// A high-rarity pull never rerolls a stage, changes its HP or bypasses a lock.
export const gearImpact=(rank:number)=>draw.gear.impact[rank]??0
export const starImpact=(h:number,star:number)=>Math.max(0,Math.min(draw.crew.maxStars,star)-1)*draw.crew.starImpact[h]
export function teamImpact(s:Profile,h:number){
 return draw.crew.impact.reduce((n,bonus,i)=>n+(s.characters.includes(heroes[i].name)?bonus:0),0)+starImpact(h,s.crew[h].star)
}
export function totalImpact(v:Record<string,number>){
 return Math.round(((v.relicForce||0)+(v.gearForce||0)+(v.teamForce||0))*10)/10
}
