import training from '../data/autoTraining.json'
export {training}
// Stable save IDs. The screen lists attack speed before gold gain.
export const trainingOrder=[0,1,3,2,4,5] as const

export const firstPracticeGold=45
export const trainingMax=3000
const firstBand=50
const lateScale=Math.log1p((trainingMax-firstBand)/1000)
export function bonus(i:number,lv:number){
 if(!lv)return 0
 const {gain,late}=training[i]
 const n=Math.min(trainingMax,lv)
 // Ten introductory steps give the old single-step bonus. Keep the old
 // end points so that haste, damage reduction and gold never run away.
 return n<=firstBand?gain*n/10:gain*5+late*Math.log1p((n-firstBand)/1000)/lateScale
}
function total(i:number,lv:number){
 const {price,stepEvery}=training[i],bands=Math.floor(lv/stepEvery)
 return price*lv+stepEvery*bands*(bands-1)/2+bands*(lv%stepEvery)
}
export function quote(lv:number,count:number,i=0){
 const n=Math.max(0,Math.min(trainingMax-lv,Math.floor(count)))
 return {n,price:total(i,lv+n)-total(i,lv)}
}
function highest(low:number,high:number,canPay:(n:number)=>boolean){
 while(low<high){
  const mid=Math.ceil((low+high)/2)
  if(canPay(mid))low=mid
  else high=mid-1
 }
 return low
}
export function affordableLevel(i:number,lv:number,gold:number){
 return highest(lv,trainingMax,n=>total(i,n)-total(i,lv)<=gold)
}
// Exact cost of legacy levels, intentionally independent of future prices.
const legacyPrices=[[25,20],[20,16],[45,23],[50,27],[60,30],[35,24]]
export function restoreTraining(raw:number[]|undefined,legacy:boolean){
 let refund=0
 const levels=training.map((_,i)=>{
  const value=raw?.[i]??0
  if(!Number.isSafeInteger(value)||value<=0)return 0
  if(!legacy)return Math.min(trainingMax,value)
  const [price,step]=legacyPrices[i],old=Math.min(9999,value)
  const paid=old*price+step*old*(old-1)/2
  const lv=affordableLevel(i,0,paid)
  refund+=paid-total(i,lv)
  return lv
 })
 return {levels,refund}
}

export type TrainingPlan={levels:number[],price:number,count:number}
export function trainingPlan(up:number[],i:number,count:number):TrainingPlan{
 const {price,n}=quote(up[i],count,i),levels=up.slice()
 levels[i]+=n
 return {levels,price,count:n}
}
export function recommendedTraining(up:number[],gold:number):TrainingPlan{
 // Raise the lowest stats together. Binary search covers the whole 18,000
 // step range even for late-game wallets. Never touch other currencies.
 const cost=(target:number)=>up.reduce((sum,v,i)=>sum+(v<target?total(i,target)-total(i,v):0),0)
 const floor=highest(Math.min(...up),trainingMax,l=>cost(l)<=gold)
 const levels=up.map(l=>Math.max(l,floor)),price=cost(floor)
 const best={levels:levels.slice(),price,count:levels.reduce((n,v,i)=>n+v-up[i],0)}
 if(floor===trainingMax||gold===price)return best
 // Less than one full round remains. Compare the weakest levels first,
 // then use the most gold among distributions with the same balance.
 let order=levels.slice().sort((a,b)=>a-b)
 function fill(start:number,spent:number,count:number){
  for(let k=start;k<trainingOrder.length;k++){
   const i=trainingOrder[k],lv=levels[i]
   if(lv>=trainingMax)continue
   const next=spent+quote(lv,1,i).price
   if(next>gold)continue
   levels[i]++
   const candidate=levels.slice().sort((a,b)=>a-b)
   const diff=candidate.findIndex((v,j)=>v!==order[j])
   if(diff<0?next>best.price:candidate[diff]>order[diff]){
    order=candidate
    best.price=next;best.count=count+1;best.levels=levels.slice()
   }
   fill(k+1,next,count+1)
   levels[i]--
  }
 }
 // Consider each stat once before spending a second time on a cheap stat.
 // Uneven saves can still have affordable upgrades after the first pass.
 while(best.price<gold){
  const before=best.price
  fill(0,before,best.count)
  if(best.price===before)break
  levels.splice(0,levels.length,...best.levels)
 }
 return best
}
