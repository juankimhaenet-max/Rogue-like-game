import {recordCombos} from '../domain/evolutionGoals'
import {newlyOpen,awaitingDraft} from '../domain/discovery'
import type {Game} from '../game'
import {growthMilestones} from '../domain/growthMilestones'
import {recordChapter} from '../domain/progression'
import {awardMythic,gear,settleRewards,type Profile} from '../meta'
import {level} from '../domain/campaign'
import {recordOutage} from '../domain/outage'

// Secure extremely rare drops as soon as a kill happens, even on a farming map.
// Settlement also calls this for a kill that ended the run on the very same frame.
export function checkpoint(s:Profile,g:Game){
 if(g.practice||g.weekly||g.campaignMode||g.sortieIndex!==s.runs+1||s.run.lastSortie===g.sortieId)return false
 let changed=recordOutage(s.run,g.powerTarget,g.relayCount,g.sortieId)
 if(recordCombos(s,g.hero,g.circuit.evo).length)changed=true
 if(recordChapter(s,g.journeyIndex,g.relayCount,g.won))changed=true
 for(const drop of g.mythicDrops)if(drop.uid===undefined){
  const piece=awardMythic(s,drop.id)
  drop.id=piece.id;drop.uid=piece.uid
  changed=true
 }
 return changed
}

// The caller commits the entire profile (including the receipt) in a single local write.
export function settleSortie(s:Profile,g:Game){
 if(g.practice||g.weekly||g.campaignMode||g.sortieIndex!==s.runs+1||s.run.lastSortie===g.sortieId)return
 checkpoint(s,g)
 const {gold,alloy,core,next}=s,before=level(s.run)
 const amount=Math.floor(g.gold*(1+g.rewardBonus+(g.circuit.v.gold||0)/100))
 s.gold+=amount;s.best=Math.max(s.best,g.t)
 if(g.won)s.wins++
 const unlocked=newlyOpen(s,g.t),prior=growthMilestones(s)
 s.unseen=awaitingDraft(s,g.t,g.circuit.presented)
 g.circuit.rank.forEach((n,i)=>{if(n&&!s.known.includes(i))s.known.push(i)})
 const {rewards:regular,xp,items:count,fused,special}=settleRewards(s,g.t,g.elite,g.bossKills,g.won,g.hero,g.kills)
 const drops=g.mythicDrops.map(d=>'신화 '+gear[d.id].name)
 const secured=new Set(g.mythicDrops.map(d=>d.uid))
 special.unshift(...drops)
 const items=count+drops.length
 const rewards=drops.length?'★ '+drops.join(', ')+' 자동 잠금 · '+regular:regular
 s.run.lastSortie=g.sortieId
 const systems=growthMilestones(s).filter(name=>!prior.includes(name))
 const gains={unlocked,systems,gold:s.gold-gold,blue:s.alloy-alloy,red:s.core-core,xp,before,after:level(s.run),items,fused,special,
  gear:s.bag.filter(piece=>piece.uid>=next||secured.has(piece.uid)).sort((a,b)=>b.rank-a.rank).slice(0,3)}
 return {amount,rewards,gains}
}
