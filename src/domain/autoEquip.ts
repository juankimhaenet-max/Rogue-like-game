import {basePower,statWeight} from './campaign'
import {bossBonus,bossLoadout} from './sortieBoss'
import {activeSet,setsOn,wornPieces,crafted,temper,wornLevels} from './gearCatalog'
import {balance,calc,gear,itemStats,sets,slots,fieldPower,pieceDamage,type Profile,type Gear} from '../meta'

export type Aim='power'|'sortie'|'boss'|'survival'
export const sortNames=['최신순','등급순','강화순','세트순','전투력 변화순','부위순','합성 가능순']
export const defaultView=()=>({slot:-1,rank:-1,set:-1,sort:0,reverse:false,expanded:false,hideWorn:false})
export type View=ReturnType<typeof defaultView>
const raw=(g:Gear)=>statWeight(itemStats(g))
// A bag can hold thousands of items. Snapshot the eight active pieces and
// compare one replacement at a time. The regular stat calculation includes a
// completed set gained or lost and preserves its original addition order.
export function compareItems(s:Profile,hero:number){
 const index=new Map(s.bag.map((g,i)=>[g,i]))
 const worn=s.bag.filter(g=>s.load.includes(g.uid))
 const current=measure({...s,bag:worn},hero)
 const cache=new Map<string,number>()
 const swap=(g:Gear)=>{
  const slot=gear[g.id].slot,old=s.load[slot]
  if(old===g.uid)return 0
  const key=[g.id,g.rank,g.lv].join('/')
  const seen=cache.get(key)
  if(seen!==undefined)return seen
  const bag=worn.filter(x=>x.uid!==old)
  bag.push(g);bag.sort((a,b)=>index.get(a)!-index.get(b)!)
  const load=s.load.slice();load[slot]=g.uid
  const value=basePower(s.run,calc({...s,bag,load},hero),s.up)-current.power
  cache.set(key,value)
  return value
 }
 return {current,swap}
}
export function arrange(s:Profile,view:View,forge:(g:Gear)=>boolean,swap:(g:Gear)=>number){
 const {slot,rank,set,sort,hideWorn,reverse}=view
 const rows=s.bag.filter(g=>{
  const d=gear[g.id]
  return (slot<0||d.slot===slot)&&(rank<0||rank===g.rank)&&(set<0||set===d.set)&&(!hideWorn||!s.load.includes(g.uid))
 })
 const keys=new Map<Gear,number>()
 for(const g of rows){
  const d=gear[g.id]
  const value=[g.uid,g.rank,g.lv,-d.set,sort===4?swap(g):0,-d.slot,sort===6?+forge(g):0][sort]
  keys.set(g,value)
 }
 return rows.sort((a,b)=>(reverse?-1:1)*(keys.get(b)!-keys.get(a)!)||
  b.rank-a.rank||b.lv-a.lv||gear[a.id].slot-gear[b.id].slot||b.uid-a.uid)
}

export function measure(s:Profile,hero:number,load=s.load){
 const state={...s,load,bag:s.bag.filter(g=>load.includes(g.uid))}
 const field=calc(state,hero,'sortie'),damage=fieldPower(state),final=bossLoadout(state).percent
 const boss=+(((1+damage/100)*(1+final/100)*(1+((field.boss||0)+(field.hunter||0))/100)-1)*100).toFixed(2)
 const hp=Math.min(balance.maxHP,Math.round(field.hp)),armor=Math.min(balance.armor,(field.armor||0)+(field.drone||0))
 const evade=Math.min(balance.evade,field.evade||0)
 // Expected effective HP against 30-point hits, before conditional abilities.
 const survival=Math.round(hp/(1-armor/30)/(1-evade/100))
 return {load,power:basePower(s.run,calc(state,hero),s.up),damage,set:activeSet(setsOn(state)),
  lobby:temper(wornLevels(state)),boss,final,survival,hp,armor,evade}
}

// Compare the current outfit, a mixed suggestion and each complete set.
 // Ranking hints for damage and survival include interactions, so compare
 // their actual totals after composing the candidate, not just item rarity.
export function equipPlan(s:Profile,hero:number,aim:Aim='power'){
 const equipped=wornPieces(s)
 const pools=Array.from({length:sets.length+1},()=>slots.map(()=>undefined as Gear|undefined))
 const weights=new Map<Gear,number>()
 const better=(g:Gear,prior?:Gear)=>{
  const own=equipped[gear[g.id].slot]
  if(!prior)return true
  const power=weights.get(g)!-weights.get(prior)!,damage=pieceDamage(g)-pieceDamage(prior)
  const gain=aim==='sortie'?damage||power:power||damage
  return gain?gain>0:g===own||prior!==own&&g.uid<prior.uid
 }
 for(const g of s.bag){
  const d=gear[g.id]
  const stats=itemStats(g)
  const weight=aim==='boss'?pieceDamage(g)+bossBonus(g.lv)+(stats.boss||0)+(stats.hunter||0):
   aim==='survival'?(stats.hp||0)+6*((stats.armor||0)+(stats.drone||0))+2*(stats.evade||0):raw(g)
  weights.set(g,weight)
  for(const table of [pools[0],pools[d.set+1]])if(better(g,table[d.slot]))table[d.slot]=g
 }
 const current=measure(s,hero)
 const families=pools.slice(1).map(table=>table.every(Boolean)?measure(s,hero,table.map(g=>g!.uid)):undefined)
 const open=measure(s,hero,pools[0].map(g=>g?.uid||0))
 let best=current
 for(const option of [open,...families]){
  if(!option)continue
  const pow=option.power-best.power,damage=option.damage-best.damage
  const diff=aim==='power'?pow||damage:aim==='sortie'?damage||pow:option[aim]-best[aim]||pow
  if(diff>0||diff===0&&option.set>=0&&best.set===-1)best=option
 }
 return {current,best,families}
}
// Compare complete loadouts so a higher rarity which breaks a set cannot
// create a false notification. Ties keep the current gear.
export function recommendedGear(s:Profile,hero:number){
 const {current,best}=equipPlan(s,hero)
 const gain=best.power-current.power
 const pieces=best.load.map((uid,i)=>gain>0&&uid!==current.load[i]?uid:0)
 return {gain,pieces}
}
export function autoEquip(s:Profile,hero:number){
 const {best,current}=equipPlan(s,hero)
 s.load=best.load.slice()
 return best.power-current.power
}

// Full reserve pieces, upgrades, and recipe outputs are never auto-selected.
// Leave a copy of each selected stack, even if another copy is being worn.
export function duplicateCount(items:Gear[],maxRank:number){
 const g=items[0]
 return g&&!g.lv&&!crafted(g.id)&&g.rank<=Math.min(2,maxRank)?Math.max(0,items.length-1):0
}
