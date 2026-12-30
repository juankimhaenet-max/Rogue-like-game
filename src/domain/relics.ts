import families from '../data/relicSets.json'
import type {Profile,Stats} from '../meta'
import relics from '../data/relics.json'
import {relicOpen} from './progression'
export {families}
export type RelicMode='auto'|'sortie'
export const sockets=(s:Profile,mode:RelicMode)=>mode==='auto'?s.active:s.fieldRelics
export const groupOf=(id:number)=>Math.floor(id/3)
export const resonance=(ids:number[])=>families.findIndex((_,i)=>ids.filter(x=>groupOf(x)===i).length>=2)
export const itemScale=(lv:number,rank:number)=>1+.1*(Math.max(1,lv)-1)+.2*rank
export const collectionScale=(lv:number,rank:number)=>.4+.1*Math.max(1,lv)+.15*rank
export const relicPrice=(lv:number)=>lv?{gold:30*lv,blue:4*lv}:{gold:0,blue:3}
export function relicQuote(s:Profile,id:number,bulk=false){
 const lv=s.vault[id]?.lv
 if(lv===undefined||!relicOpen(s,id)||lv>=5)return {target:lv,gold:0,blue:0,can:false}
 let {gold,blue}=relicPrice(lv),target=lv+1
 if(bulk&&lv)while(target<5){
  const next=relicPrice(target)
  if(gold+next.gold>s.gold||blue+next.blue>s.alloy)break
  gold+=next.gold;blue+=next.blue;target++
 }
 return {target,gold,blue,can:s.gold>=gold&&s.alloy>=blue}
}
export function relicStats(s:Profile,mode:RelicMode){
 const stats:Stats={},ids=sockets(s,mode)
 function add(source:object,n=1){
  for(const [stat,v] of Object.entries(source)){
   const key=mode==='sortie'&&stat==='boss'?'hunter':stat
   stats[key]=(stats[key]||0)+Number(v)*n
  }
 }
 if(mode==='auto')s.vault.forEach((v,i)=>{
  if(!v.lv)return
  add(relics[i].own,collectionScale(v.lv,v.rank))
  if(i%3===2&&s.vault[i-1].lv&&s.vault[i-2].lv)add({hp:2,attack:.5})
 })
 for(const i of ids){
  const v=s.vault[i]
  if(v?.lv)add(relics[i].equip,itemScale(v.lv,v.rank))
 }
 const set=resonance(ids)
 if(set>=0){
  add(families[set].bonus)
  if(mode==='auto')add({element:12,haste:3})
 }
 return stats
}
export function setRelics(s:Profile,mode:RelicMode,ids:number[]){
 if(ids.length>3||ids.some(i=>!Number.isInteger(i)||!s.vault[i]?.lv)||new Set(ids).size!==ids.length)return false
 sockets(s,mode).splice(0,3,...ids)
 return true
}
export const builds=[
 {name:'화력',desc:'보스 피해와 연속 타격',order:[19,20,6,7,8,0,1,2,25,18,26,17,16]},
 {name:'생존',desc:'회복과 보호막',order:[27,16,17,9,11,10,3,4,5,15,24]},
 {name:'파밍',desc:'추가 골드와 광역 공격',order:[21,23,22,12,13,14,0,2,1,25,8]}
]
export function suggest(s:Profile,index:number,mode:RelicMode='auto'){
 const order=builds[index].order
 const earned=order.filter(i=>s.vault[i].lv)
 const missing=order.filter(i=>!s.vault[i].lv)
 const goal=missing.find(i=>relicOpen(s,i))??missing[0]
 // Keep useful equipped relics when the player only owns part of a build.
 // Prioritise completing a pair, then equipped items, then the strongest spare.
 const ids=earned.slice(0,3)
 const current=sockets(s,mode)
 const pool=s.vault.map((_,i)=>i).filter(i=>s.vault[i].lv&&!ids.includes(i))
 while(ids.length<3&&pool.length){
  const score=(i:number)=>
   (resonance(ids)<0&&resonance([...ids,i])>=0?100:0)+(current.includes(i)?20:0)+s.vault[i].lv+2*s.vault[i].rank
  pool.sort((a,b)=>score(b)-score(a))
  ids.push(pool.shift()!)
 }
 return {goal,ids,filled:Math.max(0,ids.length-earned.length)}
}
