import type {Profile} from '../meta'
import {allStages,rules} from '../domain/campaign'
import {growthRules} from '../domain/growth'
import {looks} from '../domain/identity'
import {milliMinute,timeGold,whole,sumSafe} from '../domain/economy'
import {statCap,training} from '../domain/training'
import {rewardTransaction} from './growth'

// A voluntary postgame gold use. No new currency, combat bonus, or unattended
// debit. The reference price does not change when players swap equipment.
const cfg=growthRules.restoration
export const restorationPrice=timeGold(milliMinute(allStages),cfg.baseMinutes*60)
export const restorationReady=(s:Profile)=>s.run.best===allStages&&s.up.length===training.length&&
 s.up.every((n,i)=>n===statCap(i))
export const district=(count:number)=>rules.chapters[count%rules.chapters.length][0]
export function restorationQuote(s:Profile,count:number){
 if(!restorationReady(s)||!Number.isSafeInteger(count)||count<=0||count>cfg.batchMax)return
 const from=s.growth.restored
 if(!whole(from+count))return
 const price=count*restorationPrice
 const gifts=looks.filter((v,i)=>from<cfg.giftAt[i]&&cfg.giftAt[i]<=from+count&&!s.beta.claims.includes(v.id))
 return {from,count,price,gifts:gifts.map(v=>v.id)}
}
export function restoreDistrict(s:Profile,order:ReturnType<typeof restorationQuote>,save:()=>boolean){
 if(!order)return
 const q=restorationQuote(s,order.count)
 if(!q||q.from!==order.from||q.price!==order.price||s.gold<q.price||q.gifts.join('/')!==order.gifts.join('/'))return
 return rewardTransaction(s,save,()=>{
  s.gold-=q.price
  s.growth.restored=sumSafe(q.from,q.count)
  s.beta.claims.push(...q.gifts)
  return q
 })
}
