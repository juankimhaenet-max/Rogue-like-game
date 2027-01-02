import {commonCard} from '../domain/sharedSkills'
import {logVictory} from '../domain/clearTimes'
import {lootReport} from '../domain/lootReport'
import {snapshot,validReceipt,type InterruptedRun} from './interrupted'
import {recordCombos} from '../domain/evolutionGoals'
import {newlyOpen,awaitingDraft} from '../domain/discovery'
import type {Game} from '../game'
import {growthMilestones} from '../domain/growthMilestones'
import {recordChapter} from '../domain/progression'
import {awardMythic,gear,settleRewards,type Profile} from '../meta'
import {level} from '../domain/campaign'
import {recordOutage} from '../domain/outage'
import {track} from '../domain/growth'
import {boostCredit,income,sumSafe} from '../domain/economy'
import {rewardSeconds} from '../run'

// Secure extremely rare drops as soon as a kill happens, even on a farming map.
// Settlement also calls this for a kill that ended the run on the very same frame.
export function checkpoint(s:Profile,g:Game){
 if(g.practice||g.weekly||g.campaignMode||g.sortieIndex!==s.runs+1||s.run.lastSortie===g.sortieId)return false
 let changed=recordOutage(s.run,g.powerTarget,g.relayCount,g.sortieId)
 if(recordCombos(s,g.hero,g.circuit.evo).length)changed=true
 if(recordChapter(s,g.journeyIndex,g.relayCount,g.won))changed=true
 for(const drop of g.mythicDrops)if(drop.uid===undefined){
  drop.first=!s.seen.includes(drop.id)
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
 const result=credit(s,snapshot(g),g.won)
 return {...result,bestTime:logVictory(s,g)}
}

// Completing a run and consuming an interruption commit the same fields together.
export function recoverRun(s:Profile){
 const receipt=s.interrupted
 if(!receipt)return
 delete s.interrupted
 if(!validReceipt(s,receipt))return
 return {receipt,...credit(s,receipt,false)}
}
function credit(s:Profile,a:InterruptedRun,won:boolean){
 delete s.interrupted
 const known=new Set(s.seen)
 for(const id of a.first??[])known.delete(id)
 const {gold,alloy,core,next}=s,before=level(s.run)
 const amount=a.gold
 s.gold=sumSafe(s.gold,amount);s.best=Math.max(s.best,a.t)
 if(won)s.wins++
 const unlocked=newlyOpen(s,a.t),prior=growthMilestones(s)
 s.unseen=awaitingDraft(s,a.t,new Set(a.presented))
 for(const i of a.learned)if(!s.known.includes(i))s.known.push(i)
 // Only a card the player actually took counts as reviewed. Passing a draft does not.
 s.draws.unread.shared=s.draws.unread.shared.filter(id=>!a.learned.includes(commonCard(id)))
 // A restart must not reroll these boxes. Keep this stream separate from combat RNG.
 let state=(parseInt(a.id.split('-')[1],36)^Math.imul(a.index,2654435761))>>>0
 const roll=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const {rewards:regular,xp,items:count,fused,special}=settleRewards(s,a.t,a.elite,a.boss,won,a.hero,a.kills,roll)
 // The reserve contains extra seconds of real combat, not simulated income.
 // Draw from it only at a fresh frontier and never while the app is closed.
 const credit=rewardSeconds(a.t,won),field=income.field
 track(s,'boss',a.boss+Number(won));track(s,'time',Math.floor(a.t))
 const boost=Math.min(Math.floor(income.rush.maxSeconds-s.run.rush),boostCredit(credit,a.cuts||0,won))
 s.run.rush+=boost
 const scrolls=Math.floor(credit/field.scrollSeconds)+a.boss*field.bossScrolls+Number(won)*field.winScrolls
 const bag=s.smith.scrolls,start=Math.floor(roll()*bag.length)
 for(let i=0;i<scrolls;i++){
  const slot=(start+i)%bag.length
  bag[slot]=sumSafe(bag[slot],1)
 }
 const secured=new Set(a.secured)
 const drops=s.bag.filter(g=>secured.has(g.uid)).map(g=>'신화 '+gear[g.id].name)
 special.unshift(...drops)
 const items=count+drops.length
 const rewards=drops.length?'★ '+drops.join(', ')+' 자동 잠금 · '+regular:regular
 s.run.lastSortie=a.id
 const systems=growthMilestones(s).filter(name=>!prior.includes(name))
 const found=s.bag.filter(piece=>piece.uid>=next||secured.has(piece.uid)).sort((a,b)=>b.rank-a.rank)
 const gains={unlocked,systems,boost,scrolls,gold:s.gold-gold,blue:s.alloy-alloy,red:s.core-core,xp,before,after:level(s.run),items,fused,special,
  report:items?lootReport(s,a.hero,found,known):undefined,gear:found.slice(0,3)}
 return {amount,rewards,gains}
}
