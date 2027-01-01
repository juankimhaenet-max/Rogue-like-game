import type {Gear,Profile} from '../meta'
import gear from '../data/gear.json'
import sets from '../data/sets.json'
import {regular} from './gearCatalog'
import slots from '../data/slots.json'
import rules from '../data/campaign.json'
import {spare} from './gearForge'

export type Pair={base:Gear,material:Gear,goal:boolean}
export type SetPlan={goals:number[],total:number,rank:number,ranks:number[],pairs:Pair[],best:(Gear|undefined)[],ready:number,stamp:string}
const top=rules.fusion.length

// One pass is a matching on the original bag. Every edge is one ordinary
// two-piece recipe. Outputs can only participate after another explicit tap.
// Don't refill a pair removed from the current preview. In the next round
// its two items stay out of the pool so other pieces can still be matched.
export function validTargetRanks(list:unknown):list is number[]{
 return Array.isArray(list)&&list.length===slots.length&&slots.every((_,i)=>Number.isInteger(list[i])&&list[i]>=1&&list[i]<=top)
}
type Exclusions={ranks?:number[],kept?:ReadonlySet<number>,omit?:ReadonlySet<number>}
export const pairIds=(pairs:Pair[])=>new Set(pairs.flatMap(p=>[p.base.uid,p.material.uid]))
export function validGoals(values:unknown):values is number[]{
 return Array.isArray(values)&&values.length===slots.length&&slots.every((_,i)=>{
  const id=values[i]
  return id===-1||Number.isInteger(id)&&gear[id]?.slot===i
 })
}
function quality(s:Profile,g:Gear,rank:number){
 // Locked equipment can satisfy the goal, but must not block a usable lower base.
 const priority=g.rank>=rank?2:g.lock?0:1
 return (priority*(top+1)+g.rank)*4+Number(s.load.includes(g.uid))*2+Number(!spare(s,g))
}
// A preset resolves to exact model IDs once, including slots with two variants.
export function goalsForSet(s:Profile,set:number,rank:number){
 if(!Number.isInteger(set)||!sets[set])return slots.map(()=>-1)
 const best=slots.map(():Gear|undefined=>undefined)
 for(const g of s.bag){
  const d=gear[g.id],prev=best[d.slot]
  if(d.set===set&&(!prev||quality(s,g,rank)>quality(s,prev,rank)))best[d.slot]=g
 }
 return best.map((g,i)=>g?.id??regular[set][i])
}
export function planSet(s:Profile,goal:number|number[],rank:number,{kept,omit,ranks:custom}:Exclusions={}):SetPlan{
 const goals=typeof goal==='number'?goalsForSet(s,goal,rank):validGoals(goal)?goal.slice():[]
 const ranks=validTargetRanks(custom)?custom.slice():slots.map(()=>rank)
 const plan:SetPlan={goals,ranks,total:goals.filter(id=>id>=0).length,rank,pairs:[],best:slots.map(()=>undefined),ready:0,stamp:''}
 if(!plan.total||!Number.isInteger(rank)||rank<1||rank>top)return plan
 const materials=ranks.map(limit=>Array.from({length:limit},()=>[] as Gear[]))
 for(const g of s.bag){
  const cap=ranks[gear[g.id].slot]
  if(g.rank<cap&&kept?.has(g.uid))continue
  const spec=gear[g.id],i=spec.slot
  if(goals[i]===g.id){
   const prev=plan.best[i]
   if(!prev||quality(s,g,cap)>quality(s,prev,cap))plan.best[i]=g
  }
  if(goals[i]>=0&&g.rank<cap&&spare(s,g))materials[i][g.rank].push(g)
 }
 plan.best.forEach((target,slot)=>{
  const rank=ranks[slot]
  if(!target)return
  if(target.rank>=rank){plan.ready++;return}
  if(target.lock)return
  const stock=materials[slot]
  const peers=stock[target.rank]
  const index=peers.indexOf(target)
  if(index>=0)peers.splice(index,1)
  // Count reachable levels without spending anything. A matching higher
  // material is useful only after every preceding grade has been reached.
  let carry=0,end=target.rank
  for(let r=0;r<rank;r++){
   let count=stock[r].length+carry
   if(r>=target.rank){
    if(!count)break
    count--;end++
   }
   carry=Math.floor(count/2)
  }
  if(end===target.rank)return
  // Allocate from the top down. Reserve existing materials first, and
  // prepare only lower pairs actually needed to reach this set's goal.
  let need=0
  for(let r=end-1;r>=0;r--){
   if(r>=target.rank)need++
   const group=stock[r],use=Math.min(group.length,need)
   need=(need-use)*2
   if(!use)continue
   // Consume duplicates first. Favor keeping other target variants over
   // unrelated materials when both can supply the same upgrade.
   const counts=new Map<number,number>()
   for(const g of group)counts.set(g.id,(counts.get(g.id)||0)+1)
   group.sort((a,b)=>Number(a.id===target.id)-Number(b.id===target.id)||counts.get(b.id)!-counts.get(a.id)!||a.uid-b.uid)
   let n=0
   if(r===target.rank)plan.pairs.push({base:target,material:group[n++],goal:true})
   for(;n+1<use;n+=2)plan.pairs.push({base:group[n+1],material:group[n],goal:false})
  }
 })
 if(omit?.size)plan.pairs=plan.pairs.filter(p=>!omit.has(p.material.uid)&&!omit.has(p.base.uid))
 plan.pairs.sort((a,b)=>Number(b.goal)-Number(a.goal))
 const key=(g:Gear)=>[g.uid,g.id,g.rank,g.lv].join('.')
 plan.stamp=goals.join('.')+'/'+rank+'/'+ranks.join('.')+'/'+plan.pairs.map(p=>key(p.base)+'+'+key(p.material)+'/'+Number(p.goal)).join(',')
 return plan
}

import {track} from './growth'
import {fusionFee} from './economy'
import {payFusion} from './gearForge'
export const setFee=(plan:SetPlan)=>plan.pairs.reduce((n,p)=>n+fusionFee(p.base.rank),0)
export function applySet(s:Profile,approved:SetPlan,exclude:Exclusions={}){
 const fresh=planSet(s,approved.goals,approved.rank,{...exclude,ranks:approved.ranks})
 if(!fresh.pairs.length||fresh.stamp!==approved.stamp||fresh.pairs.length!==approved.pairs.length||
  fresh.pairs.some((p,i)=>p.base!==approved.pairs[i].base||p.material!==approved.pairs[i].material))return false
 if(!payFusion(s,setFee(fresh)))return false
 track(s,'fusion',fresh.pairs.length)
 const used=new Set(fresh.pairs.map(p=>p.material))
 for(const {base} of fresh.pairs){
  base.rank++;base.fresh=false
  if(base.rank===top)s.weekly.unlocked=true
 }
 s.bag=s.bag.filter(g=>!used.has(g))
 return true
}
