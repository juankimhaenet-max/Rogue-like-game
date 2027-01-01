import {training,unlockAt} from './training'
import type {Profile} from '../meta'
import sets from '../data/sets.json'
import {autoKits,unlockedCount} from './pilotGrowth'
import {canInvest,fieldShield,gates,itemPool,reached} from './progression'

// Snapshot only at a clear or settlement. A second route to the same reward
// (stage or accumulated play time) should never announce the unlock twice.
export function growthMilestones(s:Profile){
 const list:string[]=[]
 for(let i=6;i<training.length;i++)if(s.run.best>=unlockAt(i))list.push('전술 '+training[i].name)
 const h=s.run.pilot
 for(let i=1;i<unlockedCount(s,h);i++)list.push('자동 스킬 '+autoKits[h][i].name)
 if(reached(s,gates.forge))list.push('고유 무기 강화')
 if(canInvest(s))list.push('전투 특성')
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
