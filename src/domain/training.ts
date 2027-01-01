import training from '../data/autoTraining.json'
import {statRules as config,whole,sumSafe} from './economy'
export {training}
export const trainingOrder=[0,1,3,2,4,5] as const
export const tacticsOrder=[6,7,8,9] as const
export const firstPracticeGold=45
export const trainingMax=Math.max(...config.max)
export const statCap=(i:number)=>config.max[i]??0
export const unlockAt=(i:number)=>config.open[i]??Infinity
export const openStats=(best:number)=>config.open.filter(n=>n<=best).length
export function unlockTraining(up:number[],best:number){
 const count=openStats(best)
 while(up.length<count)up.push(0)
}
const legacy=config.legacy,firstBand=50,lateScale=Math.log1p((legacy-firstBand)/1000)
const passed=(n:number)=>config.milestones.filter(b=>b<=n).length+Math.max(0,Math.floor((n-legacy)/config.repeat))
export function nextTarget(i:number,level:number){
 if(level>=statCap(i))return level
 const after=legacy+(Math.floor((level-legacy)/config.repeat)+1)*config.repeat
 return Math.min(statCap(i),config.milestones.find(n=>n>level)??after)
}
export const milestone=(i:number,lv:number)=>lv>0&&(lv===statCap(i)||passed(lv)>passed(lv-1))
function effect(i:number,n:number){
 const {gain,late}=training[i]
 const base=n<=firstBand?gain*n/10:gain*5+late*Math.log1p((Math.min(n,legacy)-firstBand)/1000)/lateScale
 const extension=Math.max(0,n-legacy)/(statCap(i)-legacy)
 const boosts=passed(n),extra=Math.max(0,boosts-config.milestones.length)
 return (base+config.postGain[i]*extension**config.curve[i])*(1+(boosts-extra)*config.firstBonus+extra*config.lateBonus)
}
// Tables are built once per stat. Cost queries and actual hits never loop over levels.
const curves=training.map((_,i)=>Float64Array.from({length:statCap(i)+1},(_,n)=>effect(i,n)))
export function bonus(i:number,lv:number){
 return lv>0?curves[i]?.[Math.min(statCap(i),Math.floor(lv))]||0:0
}
const block=config.block
function unit(i:number,lv:number){
 const {price,stepEvery}=training[i]
 const amount=price+Math.floor(lv/stepEvery)
 if(lv<legacy)return amount
 const rise=1+(i===4?.04:i===1?-.04:0)
 // Beyond the endgame breakpoint the base price still rises, but the
 // exponential multiplier stops. Prevent a multi-year final price spiral.
 return Math.round(amount*Math.exp((Math.min(lv,config.linearAfter)-legacy)*rise/config.growthSteps))
}
// Existing six tracks retain their exact prices up to the former cap.
const totals=training.map(({stepEvery},i)=>{
 const span=i<6?block:stepEvery
 const cost=[0]
 for(let lv=0;lv<statCap(i);lv+=span)cost.push(sumSafe(cost.at(-1)!,unit(i,lv)*span))
 return {cost,span}
})
function total(i:number,lv:number){
 const {span,cost}=totals[i],b=Math.floor(lv/span)
 return cost[b]+(lv%span)*unit(i,b*span)
}
export function quote(lv:number,count:number,i=0){
 if(!whole(lv)||!training[i]||lv>=statCap(i)||!(count>0))return {n:0,price:0}
 const n=Math.min(statCap(i)-lv,Math.floor(count))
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
 if(!whole(lv)||!training[i]||gold<=0)return lv
 const paid=total(i,lv)
 return highest(lv,statCap(i),n=>total(i,n)-paid<=gold)
}
export type Mode='1'|'10'|'100'|'max'|'next'
export function previewTraining(i:number,lv:number,gold:number,mode:Mode){
 const available=affordableLevel(i,lv,gold)-lv,target=nextTarget(i,lv)
 const wanted=mode==='max'?Math.max(1,available):mode==='next'?target-lv:Number(mode)
 const q=quote(lv,wanted,i),after=lv+q.n
 return {...q,after,available,target,now:bonus(i,lv),value:bonus(i,after),ready:q.n>0&&gold>=q.price}
}
const legacyPrices=[[25,20],[20,16],[45,23],[50,27],[60,30],[35,24]]
export function restoreTraining(raw:number[]|undefined,oldSave:boolean,best=0){
 let refund=0
 const levels=training.slice(0,openStats(best)).map((_,i)=>{
  const value=raw?.[i]??0
  if(!whole(value)||!value)return 0
  if(!oldSave||i>=6)return Math.min(statCap(i),value)
  const [price,step]=legacyPrices[i],old=Math.min(9999,value)
  const paid=old*price+step*old*(old-1)/2
  const lv=highest(0,legacy,n=>total(i,n)<=paid)
  refund+=paid-total(i,lv)
  return lv
 })
 return {levels,refund}
}
export type TrainingPlan={levels:number[],price:number,count:number}
export function trainingPlan(up:number[],i:number,count:number):TrainingPlan{
 const {price,n}=quote(up[i],count,i),levels=up.slice()
 if(n)levels[i]+=n
 return {levels,price,count:n}
}
export function recommendedTraining(up:number[],gold:number):TrainingPlan{
 const cost=(target:number)=>up.reduce((sum,v,i)=>sum+quote(v,target-v,i).price,0)
 const floor=highest(0,trainingMax,l=>cost(l)<=gold)
 const levels=up.map((l,i)=>Math.max(l,Math.min(statCap(i),floor)))
 let price=cost(floor)
 // Finish a partial layer with distinct upgrades first. At most 10 rows,
 // regardless of purchased levels. Example: 9 G buys 4+3+2 rather than
 // spending the last 2 G on the first row twice.
 if(gold>price){
  const layer=levels.flatMap((v,i)=>{
   if(v!==floor||v>=statCap(i))return []
   const fee=quote(v,1,i).price
   return fee+price<=gold?[{i,fee}]:[]
  })
  let value=0,size=0,mask=0
  const fill=(k:number,used:number,count:number,picked:number)=>{
   if(used>value||used===value&&count>size){value=used;size=count;mask=picked}
   for(let j=k;j<layer.length;j++){
    const next=used+layer[j].fee
    if(price+next<=gold)fill(j+1,next,count+1,picked|(1<<j))
   }
  }
  fill(0,0,0,0)
  layer.forEach(({i},j)=>{if(mask&(1<<j))levels[i]++})
  price+=value
 }
 // Capped rows drop out. Spend the remainder on the lowest affordable
 // tracks without repeated single-level purchases, even on very uneven saves.
 for(;;){
  const rows=levels.map((lv,i)=>({lv,i,q:quote(lv,1,i)}))
   .filter(r=>r.q.n&&price+r.q.price<=gold).sort((a,b)=>a.lv-b.lv||a.q.price-b.q.price||a.i-b.i)
  if(!rows.length)break
  const {i,lv}=rows[0]
  const end=rows.length===1?statCap(i):Math.max(lv+1,rows[1].lv)
  const n=Math.min(end,affordableLevel(i,lv,gold-price))-lv
  price+=quote(lv,n,i).price
  levels[i]+=n
 }
 return {levels,price,count:levels.reduce((n,v,i)=>n+v-up[i],0)}
}
