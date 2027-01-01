import {balance,heroes,type Profile} from '../meta'
import {price} from '../domain/slotUpgrades'
import {weaponPrice,weaponRules,crewPrice} from '../domain/pilotGrowth'
import {growthRules,record,track} from '../domain/growth'
import {gameTime} from '../infrastructure/gameTime'
import {sumSafe} from '../domain/economy'
import {timeValue} from './expedition'
import {rewardTransaction} from './growth'

const {recycle:rules}=growthRules
const max=price(Math.max(...balance.gearCaps))
const future=(lv:number,cap:number,cost:(i:number)=>number)=>{
 let sum=0
 for(let i=lv;i<cap;i++)sum+=cost(i)
 return sum
}
// Never include a material needed to finish even the locked pilots or any of
// the eight slot tracks. Equipment and parts for unowned characters are safe.
export function recycleQuote(s:Profile){
 const reserved=s.smith.levels.map(lv=>price(lv))
 const scrolls=s.smith.scrolls.map((n,k)=>Math.max(0,n-(max.scrolls-reserved[k].scrolls)))
 const weapon=s.armory.levels.reduce((a,lv)=>a+future(lv,weaponRules.cap,weaponPrice),0)
 const pilot=heroes.reduce((a,_,h)=>a+future(s.crew[h].lv,balance.maxHero,n=>crewPrice(n).blue)+20*(2-s.crew[h].awake),0)
 const parts=Math.max(0,s.armory.parts-weapon)
 const blue=Math.max(0,s.alloy-reserved.reduce((a,v)=>a+max.alloy-v.alloy,pilot))
 const count=Math.min(144,Math.floor(scrolls.reduce((n,k)=>n+k,0)/rules.scrolls))
 const ore=Math.min(144-count,Math.floor(parts/rules.parts))
 const gems=Math.min(144-count-ore,Math.floor(blue/rules.blue))
 let rest=count*rules.scrolls
 const used=scrolls.map(v=>{const n=Math.min(v,rest);rest-=n;return n})
 const minutes=rules.minutes*(count+ore+gems)
 const source=[s.gold,s.alloy,s.armory.parts,...s.smith.scrolls].join("/")
 return {source,used,minutes,scrolls:count*rules.scrolls,parts:ore*rules.parts,blue:gems*rules.blue,gold:timeValue(s,minutes*60)}
}
export function recycle(s:Profile,preview:ReturnType<typeof recycleQuote>,save:()=>boolean){
 const q=recycleQuote(s)
 if(!q.minutes||JSON.stringify(q)!==JSON.stringify(preview))return
 return rewardTransaction(s,save,()=>{
  s.gold=sumSafe(s.gold,q.gold)
  s.alloy-=q.blue;s.armory.parts-=q.parts
  q.used.forEach((n,i)=>s.smith.scrolls[i]-=n)
  if(s.smith.levels.every(n=>n===Math.max(...balance.gearCaps)))track(s,'growth',q.minutes/rules.minutes)
  record(s,{id:'recycle',at:gameTime(),minutes:q.minutes,gold:q.gold,red:0,items:0,tickets:0,scrolls:0,parts:0,blue:0})
  return q
 })
}
