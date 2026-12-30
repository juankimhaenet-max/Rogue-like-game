import {bossInterval,endStage,position,sector,type Run} from './campaign'
import {activeCuts,reducedHp,storedCuts} from './outage'

// A route estimate, never an entry requirement. Use the same encounter scale
// as the map, including the stored outage only for the boss it targets.
export function routeSpecs(run:Run){
 const here=sector(run)
 const cleared=run.cleared>=endStage
 const next=Math.ceil(here.n/bossInterval)*bossInterval
 const boss=here.boss?here:sector({...run,cleared:next-1})
 const cuts=cleared||position(run)!==run.best?0:
  storedCuts(run,{boss:next,difficulty:run.difficulty,cycle:run.cycles})
 return {
  cleared,stage:here.difficulty.name+' '+(here.chapter+1)+'-'+here.part,
  required:reducedHp(here.required,activeCuts(run)),isBoss:here.boss,
  bossStage:(boss.chapter+1)+'-'+boss.part,bossTarget:reducedHp(boss.required,cuts),
  cuts
 }
}
