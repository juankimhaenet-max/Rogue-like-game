import type {Profile} from '../meta'
import heroes from '../data/heroes.json'
import gates from '../data/unlocks.json'
import {crew as rulesCrew} from '../data/summons.json'
import {rules} from './campaign'

// run.best counts completed zones across all difficulty tiers. It never
// decreases on a replay or a rebirth. A sortie win is a separate record.
export const crewGates=gates.characters.map(c=>({
 ...c,required:c.easyChapter*rules.length,
 stage:c.easyChapter?'이지 '+c.easyChapter+'-'+rules.length:'시작 대원'
}))
export const nextRecruit=(s:Profile)=>crewGates.find(c=>!s.characters.includes(c.name))
export function chapterGift(s:Profile,i:number){
 const gate=crewGates[i],pilot=s.crew[i]
 if(!s.characters.includes(gate.name))return '합류'
 return pilot.star<rulesCrew.maxStars?'★'+(pilot.star+1)+' 승성':'레드다이아 +'+rulesCrew.refund
}
// A chapter and a draw award the same recruit. Only the first crossing
// of the chapter gate can give a duplicate, never a reload or replay.
export function grantPilot(s:Profile,i:number){
 const gate=crewGates[i],pilot=s.crew[i]
 let refund=0
 if(!s.characters.includes(gate.name)){
  s.characters.push(gate.name)
  pilot.lv=Math.max(pilot.lv,gate.startLevel)
 }else if(pilot.star<rulesCrew.maxStars)pilot.star++
 else refund=rulesCrew.refund
 s.core+=refund
 return {id:i,level:pilot.star,refund}
}
export function recruit(s:Profile,previousBest=s.run.best){
 for(const [i,c] of crewGates.entries()){
  if(s.run.best<c.required)continue
  if(!s.characters.includes(c.name)||previousBest<c.required)grantPilot(s,i)
  // Existing players keep their unlocks and get the same level floor
  // when they reach this checkpoint. Never reset a trained pilot.
  s.crew[i].lv=Math.max(s.crew[i].lv,c.startLevel)
 }
}
export const joinedPilot=(s:Profile,oldCount:number)=>s.characters.length>oldCount
 ? heroes.findIndex(h=>h.name===s.characters[oldCount]):-1
export function crewProgress(s:Profile,h:number){
 const gate=crewGates[h]
 const remaining=Math.max(0,gate.required-s.run.best)
 return {gate,remaining,done:gate.required-remaining}
}
