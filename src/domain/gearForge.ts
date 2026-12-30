import type {Gear,Profile} from '../meta'
import gear from '../data/gear.json'
import rules from '../data/campaign.json'
import {crafted} from './gearCatalog'

export const spare=(s:Profile,g:Gear)=>!g.lock&&!s.load.includes(g.uid)&&!s.presets.some(p=>p.includes(g.uid))

const canUse=(s:Profile,base:Gear,g:Gear)=>g!==base&&g.rank===base.rank&&
 gear[g.id].slot===gear[base.id].slot&&spare(s,g)
export function catalysts(s:Profile,base:Gear){
 if(base.lock||!rules.fusion[base.rank]||!s.bag.includes(base))return []
 const counts=new Map<number,number>()
 const list=s.bag.filter(g=>canUse(s,base,g))
 for(const g of list)counts.set(g.id,1+(counts.get(g.id)||0))
 // Prefer exact copies and duplicates. A crafted material requires manual approval.
 return list.sort((a,b)=>Number(crafted(a.id))-Number(crafted(b.id))||Number(b.id===base.id)-Number(a.id===base.id)||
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
 return {rank:base.rank+1,lv:base.lv}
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
 return true
}

// This high-tier batch is always reviewed by the player. Keep the first
// item in each group and reject stale batches, including a changed first item.
export function fusionBatch(s:Profile,g:Gear){
 if(!g||g.rank<3||g.rank>=5||crafted(g.id)||!spare(s,g)||!s.bag.includes(g))return []
 const size=rules.fusion[g.rank]
 const list=[g,...s.bag.filter(x=>!crafted(x.id)&&canUse(s,g,x))]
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

export const rapidEligible=(s:Profile,g:Gear)=>g.rank<3&&!crafted(g.id)&&spare(s,g)
type FastRow={id:number,rank:number,count:number}
type FastPlan={inputs:Gear[],steps:FastRow[],results:FastRow[],total:number,mixed:boolean,stamp:string}
type Stock={id:number,rank:number,piece?:Gear}
// Automatic fusion protects different sets. Only the explicit mixed-set
// preview pairs leftovers of different names, after pairing identical copies.
export function rapidPlan(s:Profile,mixed=false){
 const plan:FastPlan={inputs:[],steps:[],results:[],total:0,mixed,stamp:''}
 const tiers:Stock[][]=[[],[],[],[]]
 for(const g of s.bag)if(rapidEligible(s,g))tiers[g.rank].push({id:g.id,rank:g.rank,piece:g})
 const steps=new Map<number,FastRow>(),results=new Map<number,FastRow>()
 const count=(map:Map<number,FastRow>,{id,rank}:Stock)=>{
  const code=id*4+rank,row=map.get(code)
  if(row)row.count++
  else map.set(code,{id,rank,count:1})
 }
 const combine=(a:Stock,b:Stock)=>{
  if(a.piece)plan.inputs.push(a.piece)
  if(b.piece)plan.inputs.push(b.piece)
  count(steps,a);plan.total++
  tiers[a.rank+1].push({id:a.id,rank:a.rank+1})
 }
 for(let rank=0;rank<3;rank++){
  const names=new Map<number,Stock>(),slots=new Map<number,Stock>()
  const pair=(map:Map<number,Stock>,key:number,b:Stock)=>{
   const a=map.get(key)
   if(a){combine(a,b);map.delete(key)}else map.set(key,b)
  }
  // Feed intermediate results first, so an unused original retains its UID.
  for(let i=tiers[rank].length-1;i>=0;i--){
   const x=tiers[rank][i]
   pair(names,x.id,x)
  }
  if(mixed)for(const x of names.values())pair(slots,gear[x.id].slot,x)
  for(const x of (mixed?slots:names).values())if(!x.piece)count(results,x)
 }
 for(const x of tiers[3])count(results,x)
 plan.steps=[...steps.values()];plan.results=[...results.values()]
 plan.stamp=plan.inputs.map(g=>g.uid+'/'+g.rank+'/'+g.id).join(',')
 return plan
}
export function bulk(s:Profile,approved?:FastPlan){
 const plan=rapidPlan(s,approved?.mixed)
 if(!plan.total)return 0
 if(approved&&(approved.stamp!==plan.stamp||plan.inputs.length!==approved.inputs.length||plan.inputs.some((g,i)=>g!==approved.inputs[i])||
    JSON.stringify(plan.steps)!==JSON.stringify(approved.steps)))return 0
 const used=new Set(plan.inputs)
 s.bag=s.bag.filter(g=>!used.has(g))
 // Settlement counts every successful step, including cascaded outputs.
 s.next+=plan.total-plan.results.reduce((n,row)=>n+row.count,0)
 for(const {id,rank,count} of plan.results){
  for(let i=0;i<count;i++)s.bag.push({uid:s.next++,id,rank,lv:s.smith.levels[gear[id].slot],lock:false,fresh:true})
 }
 return plan.total
}
