import {training,unlockAt} from '../domain/training'
import {endStage,difficulties} from '../domain/campaign'
import {crewGates,chapterGift} from '../domain/crewAccess'
import type {Profile} from '../meta'
import {highestClear} from '../domain/identity'

export function highestGoal(s:Profile,index:number){
 index=Math.max(index,s.run.best)
 const next=training.findIndex((_,i)=>unlockAt(i)>index)
 if(next>=0)return unlockAt(next)+'구역 · '+training[next].name
 const crew=crewGates.find(g=>g.required>index)
 if(crew)return crew.stage+' · '+crew.name+' '+chapterGift(s,crewGates.indexOf(crew))
 const tier=1+Math.floor(index/endStage)
 if(tier<difficulties.length)return highestClear(tier*endStage)+' · '+difficulties[tier].name+' 해금'
 return index>=endStage*difficulties.length?'전 구역 해방':'AGI 10-30 해방'
}
