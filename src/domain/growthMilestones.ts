import type {Profile} from '../meta'
import sets from '../data/sets.json'
import families from '../data/relicSets.json'
import {autoKits,unlockedCount} from './pilotGrowth'
import {canCraft,canInvest,fieldShield,gates,itemPool,reached,relicOpen} from './progression'

// Snapshot only at a clear or settlement. A second route to the same reward
// (stage or accumulated play time) should never announce the unlock twice.
export function growthMilestones(s:Profile){
 const list:string[]=[]
 const h=s.run.pilot
 for(let i=1;i<unlockedCount(s,h);i++)list.push('자동 스킬 '+autoKits[h][i].name)
 if(reached(s,gates.forge))list.push('고유 무기 강화')
 if(canInvest(s))list.push('전투 특성')
 if(canCraft(s))list.push('장비 조립')
 for(let i=0;i<families.length;i++)if(relicOpen(s,i*3))list.push('유물 '+families[i].name)
 for(let i=1;i<itemPool(s);i++)list.push('장비 '+sets[i].name)
 return list
}
export function stageReward(s:Profile,previousBest:number){
 if(previousBest>=s.run.best)return ''
 const old={...s,run:{...s.run,best:previousBest}}
 const known=growthMilestones(old)
 const added=growthMilestones(s).filter(name=>!known.includes(name))
 const shield=fieldShield(s)
 const info=shield>fieldShield(old)?'전투 보호막 +'+shield+'%':''
 return [added.length?'해금 · '+added.slice(0,2).join(' / ')+(added.length>2?' 외 '+(added.length-2)+'종':''):'',info].filter(Boolean).join('　')
}
