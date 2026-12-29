import type {Game} from '../game'
import {settle,type Profile} from '../meta'
import {recordOutage} from '../domain/outage'
import {bonus} from '../domain/training'

// One monotonic checkpoint per improved record, independent of the sortie rewards.
export function checkpoint(s:Profile,g:Game){
 if(g.campaignMode||g.sortieIndex!==s.runs+1||s.run.lastSortie===g.sortieId)return false
 return recordOutage(s.run,g.powerTarget,g.relayCount,g.sortieId)
}

// The caller commits the entire profile (including the receipt) in a single local write.
export function settleSortie(s:Profile,g:Game){
 if(g.campaignMode||g.sortieIndex!==s.runs+1||s.run.lastSortie===g.sortieId)return
 checkpoint(s,g)
 const amount=Math.floor(g.gold*(1+bonus(2,s.up[2])/100+g.rewardBonus+(g.circuit.v.gold||0)/100))
 s.gold+=amount;s.best=Math.max(s.best,g.t)
 if(g.won)s.wins++
 g.circuit.rank.forEach((n,i)=>{if(n&&!s.known.includes(i))s.known.push(i)})
 const rewards=settle(s,g.t,g.elite,g.bossKills,g.won,g.hero,g.kills)
 s.run.lastSortie=g.sortieId
 return {amount,rewards}
}
