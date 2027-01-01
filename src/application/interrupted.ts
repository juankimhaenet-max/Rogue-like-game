import {BOSS_SECONDS,REWARD_WINDOW_SECONDS} from '../run'
import type {Game} from '../game'
import {gear,heroes,type Profile} from '../meta'
import {fieldSkills} from '../domain/arsenal'

// Store a settlement receipt, never a running object graph or a prospective win.
// It travels with the same revision as the secured drops and the relay record.
export type InterruptedRun={
 id:string,index:number,t:number,hero:number,kills:number,elite:number,boss:number,gold:number,
 presented:number[],learned:number[],secured:number[],first?:number[],cuts?:number,huntSeconds?:number
}
export function snapshot(g:Game):InterruptedRun{
 // t is also the checkpoint clock. Clamping it to the loot budget would
 // trigger a write on every frame once a slow hunt crosses that budget.
 return {id:g.sortieId,index:g.sortieIndex,t:g.t,huntSeconds:g.duel?.started??g.t,hero:g.hero,kills:g.kills,elite:g.elite,boss:g.bossKills,
  cuts:g.relayCount,gold:Math.floor(g.gold*(1+g.rewardBonus)*(1+(g.circuit.v.gold||0)/100)+1e-7),
  presented:[...g.circuit.presented],learned:g.circuit.rank.flatMap((n,i)=>n?[i]:[]),
  first:g.mythicDrops.filter(d=>d.first).map(d=>d.id),
  secured:g.mythicDrops.flatMap(d=>d.uid===undefined?[]:[d.uid])}
}
export function checkpointDue(s:Profile,g:Game,force=false){
 const last=s.interrupted?.id===g.sortieId?s.interrupted.t:0
 return g.t>last&&(force||g.t-last>=15)
}
export function rememberRun(s:Profile,g:Game){
 if(!g.manual||g.practice||g.target||g.test||g.won||g.timedOut||g.hp<=0||g.t<1||
    g.sortieIndex!==s.runs+1||g.sortieId===s.run.lastSortie)return false
 s.interrupted=snapshot(g)
 return true
}
export function validReceipt(s:Profile,a:InterruptedRun){
 const count=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 const ids=(list:number[])=>Array.isArray(list)&&list.length<=fieldSkills.length&&list.every(i=>count(i,fieldSkills.length-1))
 return !!a&&a.index===s.runs+1&&typeof a.id==='string'&&a.id.startsWith(a.index+'-')&&a.id.length<64&&a.id!==s.run.lastSortie&&
  count(a.hero,heroes.length-1)&&s.characters.includes(heroes[a.hero].name)&&Number.isFinite(a.t)&&a.t>=1&&
  (a.huntSeconds===undefined?a.t<=REWARD_WINDOW_SECONDS:
   Number.isFinite(a.huntSeconds)&&a.huntSeconds>=0&&a.huntSeconds<=a.t&&a.t<a.huntSeconds+BOSS_SECONDS)&&
  count(a.kills,10000)&&count(a.gold,10000000)&&(a.cuts===undefined||count(a.cuts,3))&&count(a.elite,16)&&count(a.boss,10)&&ids(a.presented)&&ids(a.learned)&&
  (a.first===undefined||Array.isArray(a.first)&&a.first.length<=gear.length&&a.first.every(n=>count(n,gear.length-1)&&s.seen.includes(n)))&&
  Array.isArray(a.secured)&&a.secured.length<=a.kills&&a.secured.every(id=>Number.isSafeInteger(id)&&id>0&&id<s.next)
}
