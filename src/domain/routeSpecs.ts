import {bossInterval,endStage,position,sector,type Run} from './campaign'
import {activeCuts,perCut,storedCuts} from './outage'

// Apply an outage to health before converting it to the rating scale.
function target(stage:ReturnType<typeof sector>,cuts:number){
 const hp=1-perCut*cuts/100
 return Math.round(stage.required*(stage.difficulty.finaleRating?Math.sqrt(hp):hp))
}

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
  required:target(here,activeCuts(run)),isBoss:here.boss,
  bossStage:(boss.chapter+1)+'-'+boss.part,bossTarget:target(boss,cuts),
  cuts
 }
}
