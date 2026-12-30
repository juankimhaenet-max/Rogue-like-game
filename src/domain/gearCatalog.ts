import gear from '../data/gear.json'
import sets from '../data/sets.json'
import slots from '../data/slots.json'
import type {Gear,Profile} from '../meta'

// The same set and slot may have multiple models. Their stable IDs also
// select the original art atlas, independently of drop and fusion rules.
export const models=sets.map((_,set)=>slots.map((_,slot)=>{
 const list=gear.filter(d=>d.set===set&&d.slot===slot).map(d=>d.id)
 if(!list.length)throw new Error('Missing gear '+set+'/'+slot)
 return list
}))
export const regular=models.map(list=>list.map(ids=>ids[0]))
export const variantArt=(id:number)=>id>=48&&id<=57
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
// Only equipped items count. A vacant slot has no grade. An empty loadout
// shares the starting costume with C gear, including the same pose and scale.
export function outfitRank(s:Pick<Profile,'bag'|'load'>){
 let lowest=Infinity
 for(const piece of wornPieces(s))if(piece)lowest=Math.min(lowest,piece.rank)
 return lowest===Infinity?0:lowest
}
// Account-wide lobby damage for worn gear only. Front-load the first few
// levels without multiplying the late-game ceiling by eight full pieces.
export function temper(levels:number){
 return +(4*Math.min(5,levels)+.5*Math.max(0,Math.min(35,levels-5))+.075*Math.max(0,levels-40)).toFixed(3)
}
export const totalLevels=(pieces:ReturnType<typeof wornPieces>)=>pieces.reduce((n,g)=>n+(g?.lv||0),0)
export const wornLevels=(s:Pick<Profile,'bag'|'load'>)=>totalLevels(wornPieces(s))
export function setsOn(s:Pick<Profile,'bag'|'load'>){
 const counts=sets.map(()=>0)
 for(const g of wornPieces(s))if(g)counts[gear[g.id].set]++
 return counts
}
export function missingSlots(s:Profile,set:number){
 const owned=new Set(s.bag.filter(g=>gear[g.id].set===set).map(g=>gear[g.id].slot))
 return slots.filter((_,slot)=>!owned.has(slot))
}
