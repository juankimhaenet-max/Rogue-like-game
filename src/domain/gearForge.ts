import type {Gear,Profile} from '../meta'
import balance from '../data/balance.json'
import gear from '../data/gear.json'
import rules from '../data/campaign.json'
import {crafted} from './gearCatalog'

export const spare=(s:Profile,g:Gear)=>!g.lock&&!s.load.includes(g.uid)&&!s.presets.some(p=>p.includes(g.uid))
export const price=(lv:number)=>({gold:5*lv*(lv+1),alloy:lv*(lv+1)/2})

// The only two balances involved in wearable upgrades. A reset uses the
// negative of the exact same quote, including when the item is at its cap.
export function upgradeCost(g:Gear,lv:number){
 const a=price(g.lv),b=price(lv)
 return {gold:b.gold-a.gold,alloy:b.alloy-a.alloy}
}
export function upgrade(s:Profile,g:Gear,lv:number){
 if(!s.bag.includes(g)||!Number.isInteger(lv)||lv<0||lv>balance.gearCaps[g.rank]||lv===g.lv)return false
 const c=upgradeCost(g,lv)
 if(s.gold<c.gold||s.alloy<c.alloy)return false
 s.gold-=c.gold;s.alloy-=c.alloy;g.lv=lv
 return true
}

const canUse=(s:Profile,base:Gear,g:Gear)=>g!==base&&g.rank===base.rank&&
 gear[g.id].slot===gear[base.id].slot&&!crafted(g.id)&&spare(s,g)
export function catalysts(s:Profile,base:Gear){
 if(base.lock||!rules.fusion[base.rank]||!s.bag.includes(base))return []
 const counts=new Map<number,number>()
 const list=s.bag.filter(g=>canUse(s,base,g))
 for(const g of list)counts.set(g.id,1+(counts.get(g.id)||0))
 // Prefer unenhanced copies of the base, then duplicates over unique pieces.
 return list.sort((a,b)=>a.lv-b.lv||Number(b.id===base.id)-Number(a.id===base.id)||
   counts.get(b.id)!-counts.get(a.id)!||a.uid-b.uid)
}
export function materials(s:Profile,g:Gear){
 const size=rules.fusion[g.rank],choices=catalysts(s,g)
 return choices.length>=size-1?[g,...choices.slice(0,size-1)]:[]
}
export function fusionQuote(s:Profile,arr:Gear[]){
 const [base,...items]=arr
 if(!base||base.lock||arr.length!==rules.fusion[base.rank]||new Set(arr).size!==arr.length)return
 const owned=new Set(s.bag)
 if(!owned.has(base)||items.some(g=>!g||!owned.has(g)||!canUse(s,base,g)))return
 let gold=0,alloy=0
 for(const g of items){const refund=price(g.lv);gold+=refund.gold;alloy+=refund.alloy}
 return {gold,alloy,rank:base.rank+1,lv:base.lv}
}
// The first item stays in place. Equipped slots and saved outfits still
// reference that UID. Only catalysts disappear, after all checks have passed.
export function fuseOne(s:Profile,arr:Gear[]){
 const quote=fusionQuote(s,arr)
 if(!quote)return false
 const used=new Set(arr.slice(1))
 s.bag=s.bag.filter(x=>!used.has(x))
 const base=arr[0]
 base.rank=quote.rank;base.fresh=true
 if(base.rank===rules.fusion.length)s.weekly.unlocked=true
 s.gold+=quote.gold;s.alloy+=quote.alloy
 return true
}

// This high-tier batch is always reviewed by the player. Keep the first
// item in each group and reject stale batches, including a changed first item.
export function fusionBatch(s:Profile,g:Gear){
 if(!g||g.rank<3||g.rank>=5||crafted(g.id)||g.lv||!spare(s,g)||!s.bag.includes(g))return []
 const size=rules.fusion[g.rank]
 const list=[g,...s.bag.filter(x=>!x.lv&&canUse(s,g,x))]
 return list.slice(0,Math.floor(list.length/size)*size)
}
export function fuseBatch(s:Profile,arr:Gear[]){
 if(!arr.length)return false
 const list=fusionBatch(s,arr[0]),size=rules.fusion[arr[0].rank]
 if(list.length!==arr.length||list.some((x,i)=>x!==arr[i]))return false
 const used=new Set<Gear>()
 for(let i=0;i<arr.length;i++){
  const g=arr[i]
  if(i%size)used.add(g)
  else{g.rank++;g.fresh=true}
 }
 s.bag=s.bag.filter(g=>!used.has(g))
 return true
}

export const rapidEligible=(s:Profile,g:Gear)=>g.rank<3&&!g.lv&&!crafted(g.id)&&spare(s,g)
type FastRow={id:number,rank:number,count:number}
type FastPlan={inputs:Gear[],steps:FastRow[],results:FastRow[],total:number}
// Simulate the entire cascade without cloning the profile. An intermediate
// result may feed the next step, but only terminal outputs enter the receipt.
export function rapidPlan(s:Profile){
 const bins=new Map<number,Gear[]>()
 for(const g of s.bag)if(rapidEligible(s,g)){
  const list=bins.get(g.id)
  if(list)list.push(g);else bins.set(g.id,[g])
 }
 const plan:FastPlan={inputs:[],steps:[],results:[],total:0}
 for(const [id,list] of bins){
  let carry=0
  for(let rank=0;rank<3;rank++){
   const size=rules.fusion[rank],items=list.filter(g=>g.rank===rank)
   const count=Math.floor((carry+items.length)/size)
   const use=Math.max(0,count*size-carry)
   if(carry>count*size)plan.results.push({id,rank,count:carry-count*size})
   if(count){
    for(let i=0;i<use;i++)plan.inputs.push(items[i])
    plan.steps.push({id,rank,count});plan.total+=count
   }
   carry=count
  }
  if(carry)plan.results.push({id,rank:3,count:carry})
 }
 return plan
}
export function bulk(s:Profile,approved?:FastPlan){
 const plan=rapidPlan(s)
 if(!plan.total)return 0
 if(approved&&(plan.inputs.length!==approved.inputs.length||plan.inputs.some((g,i)=>g!==approved.inputs[i])||
    JSON.stringify(plan.steps)!==JSON.stringify(approved.steps)))return 0
 const used=new Set(plan.inputs)
 s.bag=s.bag.filter(g=>!used.has(g))
 // Settlement counts every successful step, including cascaded outputs.
 s.next+=plan.total-plan.results.reduce((n,row)=>n+row.count,0)
 for(const {id,rank,count} of plan.results){
  for(let i=0;i<count;i++)s.bag.push({uid:s.next++,id,rank,lv:0,lock:false,fresh:true})
 }
 return plan.total
}
