import {sortie} from './data/balance.json'

export const WAVE_SECONDS = 10
export const SURVIVAL_SECONDS = 30 * WAVE_SECONDS
export const BOSS_SECONDS = 4 * 60
export const RUN_LIMIT_SECONDS = SURVIVAL_SECONDS + BOSS_SECONDS
export const GEM_XP = 5
// Count the entire boss window for a victory. Waiting out the clock cannot
// increase loot, scrolls or lobby acceleration after the last survival wave.
export const rewardSeconds=(seconds:number,won:boolean)=>
 won&&seconds>=SURVIVAL_SECONDS?RUN_LIMIT_SECONDS:Math.min(SURVIVAL_SECONDS,seconds)

// Costs are in whole, ordinary gems. Combined gems keep their entire XP.
export function levelCost(lv:number){
 const steps=sortie.levelGems
 const gems=steps[lv-1]??steps[steps.length-1]+(lv-steps.length)*sortie.extraGems
 return gems*GEM_XP
}

// Only count XP already in the player's hands. A future level-5 sweep
// may supply another draft, but never spend those gems ahead of time.
export function pendingLevels(lv:number,xp:number){
 let count=0
 while(xp>=levelCost(lv)){
  xp-=levelCost(lv++)
  count++
 }
 return count
}
