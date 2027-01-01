import {sortie} from './data/balance.json'
import hunt from './data/hunt.json'

export const WAVE_SECONDS = 10
export const SURVIVAL_SECONDS = 30 * WAVE_SECONDS
// Five minutes is the target hunting pace. There is no pre-boss deadline.
// The old 9-minute payout budget is independent of the live countdown.
export const BOSS_SECONDS = hunt.bossSeconds
export const REWARD_WINDOW_SECONDS = SURVIVAL_SECONDS + 240
export const GEM_XP = 5
// Count the entire boss window for a victory. Waiting out the clock cannot
// increase loot, scrolls or lobby acceleration after the last survival wave.
export const rewardSeconds=(seconds:number,won:boolean)=>
 won?REWARD_WINDOW_SECONDS:Math.min(SURVIVAL_SECONDS,seconds)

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
