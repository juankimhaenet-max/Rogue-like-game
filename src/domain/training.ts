import training from '../data/autoTraining.json'
export {training}
export const firstPracticeGold=training[0].price+training[1].price
export const trainingMax=9999
export function bonus(i:number,lv:number){
 if(!lv)return 0
 const {gain,late}=training[i]
 const base=gain*Math.min(5,lv)
 return lv<=5?base:base+late*Math.log1p((lv-5)/25)/Math.log1p((trainingMax-5)/25)
}
export function quote(lv:number,count:number,i=0){
 const n=Math.max(0,Math.min(trainingMax-lv,count))
 const {price,step}=training[i]
 return {n,price:n*price+step*n*(2*lv+n-1)/2}
}
