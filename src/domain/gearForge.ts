import type {Gear,Profile} from '../meta'
import gear from '../data/gear.json'
import rules from '../data/campaign.json'
import {track} from './growth'
import {fusionFee,whole} from './economy'

export function payFusion(s:Profile,cost:number){
 if(!whole(cost)||!whole(s.gold)||s.gold<cost)return false
 s.gold-=cost
 return true
}

export const spare=(s:Profile,g:Gear)=>!g.lock&&!s.load.includes(g.uid)

const canUse=(s:Profile,base:Gear,g:Gear)=>g!==base&&g.rank===base.rank&&
 gear[g.id].slot===gear[base.id].slot&&spare(s,g)
export function catalysts(s:Profile,base:Gear){
 if(base.lock||!rules.fusion[base.rank]||!s.bag.includes(base))return []
 const counts=new Map<number,number>()
 const list=s.bag.filter(g=>canUse(s,base,g))
 for(const g of list)counts.set(g.id,1+(counts.get(g.id)||0))
 // Use interchangeable copies first.
 return list.sort((a,b)=>Number(b.id===base.id)-Number(a.id===base.id)||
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
// The base UID and its equipped slot survive. Consume the catalyst only after every check passes.
export function fuseOne(s:Profile,arr:Gear[]){
 const quote=fusionQuote(s,arr)
 if(!quote||!payFusion(s,fusionFee(arr[0].rank)))return false
 const used=new Set(arr.slice(1))
 s.bag=s.bag.filter(x=>!used.has(x))
 const base=arr[0]
 track(s,'fusion',1)
 base.rank=quote.rank;base.fresh=false
 if(base.rank===rules.fusion.length)s.weekly.unlocked=true
 return true
}
