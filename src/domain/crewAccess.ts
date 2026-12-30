import type {Profile} from '../meta'
import heroes from '../data/heroes.json'
import gates from '../data/unlocks.json'
import {rules} from './campaign'

// run.best counts completed zones across all difficulty tiers. It never
// decreases on a replay or a rebirth. A sortie win is a separate record.
export const crewGates=gates.characters.map(c=>({
 ...c,required:c.easyChapter*rules.length,
 stage:c.easyChapter?'이지 '+c.easyChapter+'-'+rules.length:'시작 대원'
}))
export const nextRecruit=(s:Profile)=>crewGates.find(c=>!s.characters.includes(c.name))
export function recruit(s:Profile){
 for(const [i,c] of crewGates.entries()){
  if(s.run.best<c.required)continue
  if(!s.characters.includes(c.name))s.characters.push(c.name)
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
