import balance from '../data/balance.json'
import gear from '../data/gear.json'
import slots from '../data/slots.json'
import table from '../data/forge.json'
import type {Gear,Profile} from '../meta'
import {trackSlot} from './growth'
import {gearRules,upgradeBracket} from './economy'

export const scrollYield=(rank:number)=>table.salvageScrolls[rank]
export const salvageGold=(rank:number)=>table.salvageGold[rank]
const zeroes=()=>slots.map(()=>0)
const nothing=()=>({gold:0,alloy:0,scrolls:0})
export function emptySmith(){
 return {levels:zeroes(),scrolls:zeroes(),inherited:zeroes(),paid:slots.map(nothing),credit:{gold:0,blue:0}}
}
type Smith=ReturnType<typeof emptySmith>
type Cost={gold:number,alloy:number,scrolls:number}
const totals:Cost[]=[nothing()],originalGold=[0]
for(const cost of table.levelCosts){
 const a=totals[totals.length-1]
 // Charge by the lowest grade that can reach the next slot level. Swapping
 // a cheap item in and out must never change the bill for the same upgrade.
 originalGold.push(originalGold[originalGold.length-1]+cost.gold)
 const factor=gearRules.slotCostFactor[upgradeBracket(totals.length,balance.gearCaps)]
 totals.push({gold:a.gold+Math.round(cost.gold*factor),alloy:a.alloy+cost.blue,scrolls:a.scrolls+cost.scrolls})
}
const max=totals.length-1
const oldCost=(lv:number)=>({gold:5*lv*(lv+1),alloy:lv*(lv+1)/2})
const whole=(n:number)=>Number.isSafeInteger(n)&&n>=0
const valid=(values:number[],limit:number)=>Array.isArray(values)&&values.length===slots.length&&values.every(n=>whole(n)&&n<=limit)
const slotOf=(g:Gear)=>gear[g.id].slot
// Levels belong to slots. Gear.lv is a projection for combat, sorting and
// stat previews, never an independently refundable balance.
export function restoreSmith(s:Profile,previous:Smith|undefined,legacy:boolean){
 if(legacy){
  const a=emptySmith()
  for(const g of s.bag){
   if(g.lv>max)throw Error('이전 강화 기록 손상')
   const slot=slotOf(g),highest=a.levels[slot]
   const extra=oldCost(Math.min(g.lv,highest))
   a.credit.gold+=extra.gold;a.credit.blue+=extra.alloy
   a.levels[slot]=Math.max(g.lv,highest)
  }
  a.inherited=a.levels.slice()
  a.paid=a.levels.map(lv=>({...oldCost(lv),scrolls:0}))
  if(!whole(s.alloy+a.credit.blue)||s.gold+a.credit.gold>Number.MAX_SAFE_INTEGER)throw Error('강화 반환액 초과')
  s.gold+=a.credit.gold;s.alloy+=a.credit.blue
  s.smith=a
 }else{
  if(!previous||!valid(previous.levels,max)||!valid(previous.inherited,max)||
     !valid(previous.scrolls,Number.MAX_SAFE_INTEGER)||!previous.credit||
     !Array.isArray(previous.paid)||previous.paid.length!==slots.length||
     previous.paid.some(c=>!c||!whole(c.gold)||!whole(c.alloy)||!whole(c.scrolls))||
     !whole(previous.credit.gold)||!whole(previous.credit.blue)||
     previous.inherited.some((n,k)=>n>previous.levels[k]))throw Error('부위 강화 기록 손상')
  s.smith=previous
 }
 for(const g of s.bag)g.lv=s.smith.levels[slotOf(g)]
}
export function price(lv:number){return {...totals[lv]}}
// Existing high-tier slots retain the old schedule across resets, including
// the next five upgrades. Never create a refund or a tradeable coupon.
export function preserveTuning(s:Profile){
 const old=s.smith.levels.map(n=>n>=20?Math.min(max,n+5):0)
 if(old.some(Boolean))s.growth.previousPrices=old
}
export function upgradeCost(g:Gear,lv:number,s?:Profile):Cost{
 const a=totals[g.lv],b=totals[lv]
 const until=s?.growth.previousPrices[slotOf(g)]??0
 const prior=Math.min(g.lv,until),next=Math.min(lv,until)
 const discount=(totals[next].gold-totals[prior].gold)-(originalGold[next]-originalGold[prior])
 return {gold:b.gold-a.gold-discount,alloy:b.alloy-a.alloy,scrolls:b.scrolls-a.scrolls}
}
export function affordable(s:Profile,g:Gear,lv:number){
 const c=upgradeCost(g,lv,s)
 return s.gold>=c.gold&&s.alloy>=c.alloy&&s.smith.scrolls[slotOf(g)]>=c.scrolls
}
// Refund only the recorded spend. A future price table must not retroactively
// change a player's investment. Pre-v5 levels were paid without scrolls.
export function refundFor(s:Profile,slot:number):Cost{
 return {...s.smith.paid[slot]}
}
export function upgrade(s:Profile,g:Gear,lv:number){
 if(!s.bag.includes(g)||!Number.isInteger(lv)||lv<0||lv>balance.gearCaps[g.rank]||lv===g.lv)return false
 const slot=slotOf(g),a=s.smith
 if(a.levels[slot]!==g.lv)return false
 if(!lv){
  const c=refundFor(s,slot)
  if(!whole(s.alloy+c.alloy)||!whole(a.scrolls[slot]+c.scrolls)||s.gold+c.gold>Number.MAX_SAFE_INTEGER)return false
  s.gold+=c.gold;s.alloy+=c.alloy;a.scrolls[slot]+=c.scrolls;a.inherited[slot]=0;a.paid[slot]=nothing()
 }else{
  if(lv!==g.lv+1||!affordable(s,g,lv))return false
  const c=upgradeCost(g,lv,s),p=a.paid[slot]
  if(!whole(p.gold+c.gold)||!whole(p.alloy+c.alloy)||!whole(p.scrolls+c.scrolls))return false
  p.gold+=c.gold;p.alloy+=c.alloy;p.scrolls+=c.scrolls
  s.gold-=c.gold;s.alloy-=c.alloy;a.scrolls[slot]-=c.scrolls
 }
 trackSlot(s,slot,g.lv,lv)
 a.levels[slot]=lv
 for(const piece of s.bag)if(slotOf(piece)===slot)piece.lv=lv
 return true
}
