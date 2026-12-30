import type {Profile} from '../meta'
import {allCombos,comboRank,fieldSkills} from './arsenal'
import {discovered} from './discovery'
import {canEquipSkill} from './traits'

// Material pairs, not display names or catalogue order, identify a discovery.
export const recipeKeys=allCombos.map(c=>c.a+'+'+c.b)
export const emptyLog=()=>({found:[] as string[],pins:['','','']})
export function compatible(hero:number,id:number){
 const c=allCombos[id]
 return !!c&&[c.a,c.b].every(i=>(fieldSkills[i].owner<0||fieldSkills[i].owner===hero)&&canEquipSkill(hero,i))
}
export function canPin(s:Profile,id:number,hero=s.run.pilot){
 const c=allCombos[id]
 return compatible(hero,id)&&discovered(s,c.a)&&discovered(s,c.b)
}
export function restoreLog(s:Profile,raw?:Partial<ReturnType<typeof emptyLog>>){
 const log=emptyLog()
 log.found=recipeKeys.filter(key=>Array.isArray(raw?.found)&&raw.found.includes(key))
 log.pins=log.pins.map((_,hero)=>{
  const id=recipeKeys.indexOf(raw?.pins?.[hero]??'')
  return canPin(s,id,hero)?recipeKeys[id]:''
 })
 return log
}
export function pinned(s:Profile,hero=s.run.pilot){
 const id=recipeKeys.indexOf(s.evolutionLog.pins[hero])
 return canPin(s,id,hero)?id:-1
}
export function pin(s:Profile,id:number){
 if(!canPin(s,id))return false
 s.evolutionLog.pins[s.run.pilot]=pinned(s)===id?'':recipeKeys[id]
 return true
}
export const found=(s:Profile,id:number)=>s.evolutionLog.found.includes(recipeKeys[id])
export function recordCombos(s:Profile,hero:number,combos:Set<number>){
 const fresh=[...combos].filter(id=>compatible(hero,id)&&!found(s,id))
 for(const id of fresh)s.evolutionLog.found.push(recipeKeys[id])
 return fresh
}
export function needs(id:number,ranks:number[]){
 const c=allCombos[id],target=comboRank(id)
 return [[c.a,target],[c.b,1]].map(([skill,level])=>({
  skill,level,current:Math.min(level,ranks[skill]||0),left:Math.max(0,level-(ranks[skill]||0))
 }))
}
export function nearFinish(s:Profile,hero:number,ranks:number[],evolved:Set<number>){
 const goal=pinned(s,hero)
 return allCombos.map((_,id)=>id).filter(id=>{
  if(evolved.has(id)||!canPin(s,id,hero))return false
  const parts=needs(id,ranks)
  if(parts[0].left+parts[1].left!==1)return false
  const next=fieldSkills[parts.find(p=>p.left)!.skill]
  return (next.exclude<0||!ranks[next.exclude])&&(next.requires<0||ranks[next.requires])
 }).sort((a,b)=>Number(b===goal)-Number(a===goal)||Number(found(s,a))-Number(found(s,b))||
  fieldSkills[allCombos[b].a].owner-fieldSkills[allCombos[a].a].owner)[0]??-1
}
