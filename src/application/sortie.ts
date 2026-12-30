import {newlyOpen,awaitingDraft} from '../domain/discovery'
import type {Game} from '../game'
import {settleRewards,type Profile} from '../meta'
import {level} from '../domain/campaign'
import {recordOutage} from '../domain/outage'

// One monotonic checkpoint per improved record, independent of the sortie rewards.
export function checkpoint(s:Profile,g:Game){
 if(g.campaignMode||g.sortieIndex!==s.runs+1||s.run.lastSortie===g.sortieId)return false
 return recordOutage(s.run,g.powerTarget,g.relayCount,g.sortieId)
}

// The caller commits the entire profile (including the receipt) in a single local write.
export function settleSortie(s:Profile,g:Game){
 if(g.campaignMode||g.sortieIndex!==s.runs+1||s.run.lastSortie===g.sortieId)return
 checkpoint(s,g)
 const {gold,alloy,core,next}=s,before=level(s.run)
 const amount=Math.floor(g.gold*(1+g.rewardBonus+(g.circuit.v.gold||0)/100))
 s.gold+=amount;s.best=Math.max(s.best,g.t)
 if(g.won)s.wins++
 const unlocked=newlyOpen(s,g.t)
 s.unseen=awaitingDraft(s,g.t,g.circuit.presented)
 g.circuit.rank.forEach((n,i)=>{if(n&&!s.known.includes(i))s.known.push(i)})
 const {rewards,xp,items,fused,special}=settleRewards(s,g.t,g.elite,g.bossKills,g.won,g.hero,g.kills)
 s.run.lastSortie=g.sortieId
 const gains={unlocked,gold:s.gold-gold,blue:s.alloy-alloy,red:s.core-core,xp,before,after:level(s.run),items,fused,special,
  gear:s.bag.filter(piece=>piece.uid>=next).sort((a,b)=>b.rank-a.rank).slice(0,3)}
 return {amount,rewards,gains}
}
