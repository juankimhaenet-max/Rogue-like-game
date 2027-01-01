import {BOSS_SECONDS} from '../run'
import {difficulties,rules} from './campaign'
import type {Game} from '../game'
import type {Profile} from '../meta'

type RecordTime={ms:number;average:number;hero:number}
const legacyLimit=240
export function restoreTimes(raw?:Record<number,RecordTime>){
 const times:Record<number,RecordTime>={}
 for(let i=0;i<difficulties.length*rules.chapters.length;i++){
  const r=raw?.[i]
  if(r&&Number.isSafeInteger(r.ms)&&r.ms>0&&r.ms<=Math.max(legacyLimit,BOSS_SECONDS)*1000&&
   Number.isFinite(r.average)&&r.average>=0&&r.average<=45&&Number.isSafeInteger(r.hero)&&r.hero>=0&&r.hero<3)
   times[i]={ms:r.ms,average:r.average,hero:r.hero}
 }
 return times
}
export function logVictory(s:Profile,g:Game){
 const spawn=g.duel?.started
 if(spawn===undefined||!g.manual||!g.won||g.hp<=0||!g.finalRules||g.t<=spawn||g.t>=spawn+BOSS_SECONDS||
    g.test||g.god||g.auto||g.drive||g.target||g.practice)return
 const ms=Math.round((g.t-spawn)*1000)
 const prior=s.times[g.journeyIndex]
 if(!Number.isSafeInteger(ms)||!ms||prior&&prior.ms<=ms)return
 return s.times[g.journeyIndex]={ms,average:g.finalRules.average,hero:g.hero}
}
