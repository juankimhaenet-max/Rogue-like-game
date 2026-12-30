import {weapon} from './arsenal'
import tuning from '../data/fieldBalance.json'

// Sortie growth is front-loaded. The last rank keeps the original ceiling.
// A linked signature borrows the attack pattern and cadence, never damage,
// evolution eligibility or an actual level from the equipped active weapons.
const ranks=[0,1,3,5]
export const fieldRank=(level:number)=>ranks[level]??5
const fieldTuning=(id:number)=>id<3?tuning.signature:tuning.active
export function fieldPowerFor(id:number,level:number,strength=1,pierce=0){
 return weaponPower(id,fieldRank(level),strength,pierce)*fieldTuning(id).power[level]
}
export function fieldInterval(id:number,level:number,cool=1){
 const interval=tuning.placement[id-3]?.interval??(id===2?.9:1)
 return attackInterval(id,fieldRank(level),cool)*fieldTuning(id).interval[level]*interval
}

// Callers supply the effective rank (1, 3, 5 in a sortie). Card previews show
// the base values, before temporary buffs, targets, crits and equipment.
const scale=[0,1,2.5,4,5.5,7]
export function weaponPower(id:number,rank:number,strength=1,pierce=0){
 return strength*weapon(id).damage*(.7+.3*scale[rank]+pierce*.025)
}
export function attackInterval(id:number,rank:number,cool=1){
 return weapon(id).delay*cool/(1+(id<3?(rank-1)*.1:scale[rank]*.07))
}
