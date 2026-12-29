import balance from '../data/balance.json'
import type {Stats} from '../meta'

// Shared, unmodified skill values. Target resistances, crits and other combat
// modifiers are applied later. Fractional levels never become fractional sprites.
export const effect={
 extra:(n:number)=>Math.min(1.2,.36*n),
 burst:(n:number)=>Math.min(1.35,.55*n),
 cold:(n:number)=>Math.min(1.2,.48+.17*n),
 curse:(n:number)=>Math.min(.35,.12*n),
 leech:(n:number)=>.008*n,
 regen:(n:number)=>.65*n,
 medic:(n:number)=>.55*n,
 shield:(n:number)=>4*n,
 phase:(n:number)=>Math.min(.6,n*.18),
 rush:(n:number)=>1.2*n,
 assassin:(n:number)=>Math.min(1,.48*n),
 reset:(n:number)=>Math.min(.1,.04*n)
}
export const squadStrength=(v:Stats)=>Math.min(balance.pet,(v.pet||0)+(v.elemental||0))
export const squadCount=(v:Stats)=>{
 const strength=squadStrength(v)
 return strength>0?Math.max(1,Math.floor(strength)):0
}
export const volleyPower=(v:Stats)=>17*squadStrength(v)*(1+(v.petRate||0)/180)
