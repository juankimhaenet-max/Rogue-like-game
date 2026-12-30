import gear from '../data/gear.json'
import sets from '../data/sets.json'
import slots from '../data/slots.json'
import recipes from '../data/craft.json'
import type {Gear,Profile} from '../meta'

// A recipe output can fill a set slot, but must never enter the random loot table.
const outputs=new Set(recipes.map(r=>r.out))
export const crafted=(id:number)=>outputs.has(id)
export const regular=sets.map((_,set)=>slots.map((_,slot)=>{
 const d=gear.find(g=>g.set===set&&g.slot===slot&&!crafted(g.id))
 if(!d)throw new Error('Missing gear '+set+'/'+slot)
 return d.id
}))
export const dropSlots=slots.length
export const activeSet=(counts:number[])=>counts.findIndex(count=>count===dropSlots)
export function wornPieces(s:Pick<Profile,'bag'|'load'>){
 const pieces:(Gear|undefined)[]=slots.map(()=>undefined)
 for(const g of s.bag){
  const d=gear[g.id]
  if(d&&s.load[d.slot]===g.uid)pieces[d.slot]=g
 }
 return pieces
}
// Account-wide lobby damage for worn gear only. Front-load the first few
// levels without multiplying the late-game ceiling by eight full pieces.
export function temper(levels:number){
 return +(4*Math.min(5,levels)+.5*Math.max(0,Math.min(35,levels-5))+.075*Math.max(0,levels-40)).toFixed(3)
}
export const wornLevels=(s:Pick<Profile,'bag'|'load'>)=>wornPieces(s).reduce((n,g)=>n+(g?.lv||0),0)
export function setsOn(s:Pick<Profile,'bag'|'load'>){
 const counts=sets.map(()=>0)
 for(const g of wornPieces(s))if(g)counts[gear[g.id].set]++
 return counts
}
export function missingSlots(s:Profile,set:number){
 const owned=new Set(s.bag.filter(g=>gear[g.id].set===set).map(g=>gear[g.id].slot))
 return slots.filter((_,slot)=>!owned.has(slot))
}
