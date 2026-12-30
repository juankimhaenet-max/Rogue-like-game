import {gear,sets,slots,type Gear,type Profile} from '../meta'
import {compareItems} from './autoEquip'

export const reportNames={better:'전투력 상승',discovered:'도감 신규',outfits:'세트 완성'}
export type ReportKind=keyof typeof reportNames
export type LootReport=ReturnType<typeof lootReport>

// Evaluate replacements against the same eight slots. Two alternative hats
// can both be useful but their gains cannot be added together.
export function lootReport(s:Profile,hero:number,pieces:Gear[],before:ReadonlySet<number>){
 const {swap}=compareItems(s,hero)
 const better=pieces.map(g=>({id:g.id,uid:g.uid,gain:swap(g)})).filter(r=>r.gain>0).sort((a,b)=>b.gain-a.gain)
 const discovered=s.seen.filter(id=>!before.has(id))
 const incoming=new Set(pieces.map(g=>g.uid))
 const all=sets.map(()=>new Set<number>()),prior=sets.map(()=>new Set<number>())
 for(const g of s.bag){
  const {slot,set}=gear[g.id]
  all[set].add(slot)
  if(!incoming.has(g.uid))prior[set].add(slot)
 }
 const outfits=all.flatMap((part,i)=>part.size===slots.length&&prior[i].size<slots.length?[i]:[])
 return {better,discovered,outfits,ids:pieces.map(g=>g.uid)}
}
