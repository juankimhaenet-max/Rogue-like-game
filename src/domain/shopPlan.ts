import type {Profile} from '../meta'
import {quote,training,trainingMax} from './training'
import {crewPrice} from './pilotGrowth'

export type Funds={gold:number,blue:number,red:number}
export type Goal={title:string,cost:Funds,screen:'home'|'skills'|'vault'|'gear'|'talents',row?:number,count?:number,item?:number}
export const purse=(s:Profile):Funds=>({gold:s.gold,blue:s.alloy,red:s.core})
export function need(g:Goal,wallet:Funds):Funds{
 return {gold:Math.max(0,g.cost.gold-wallet.gold),blue:Math.max(0,g.cost.blue-wallet.blue),red:Math.max(0,g.cost.red-wallet.red)}
}
export const enough=(a:Funds)=>!a.gold&&!a.blue&&!a.red
export const withReward=(a:Funds,b:Funds)=>({gold:a.gold+b.gold,blue:a.blue+b.blue,red:a.red+b.red})
export const supports=(s:Profile,g:Goal,r:Funds)=>{
 const d=need(g,purse(s))
 return Boolean(d.gold&&r.gold||d.blue&&r.blue||d.red&&r.red)
}
export function trainingGoal(s:Profile,i:number,count:number):Goal{
 const lv=s.up[i],{price,n}=quote(lv,count,i)
 return {title:training[i].name+' Lv.'+(lv+n),cost:{gold:price,blue:0,red:0},screen:'home',row:i,count}
}
export function pilotGoal(s:Profile,name:string):Goal{
 const lv=s.crew[s.run.pilot].lv
 return {title:name+' Lv.'+(lv+1),cost:{...crewPrice(lv),red:0},screen:'skills'}
}
// Quote a real attainable change, with exactly the same costs and cap as gameplay.
export function affordable(s:Profile,i:number,gold:number){
 let min=0,max=trainingMax-s.up[i]
 while(min<max){
  const n=Math.ceil((min+max)/2)
  if(quote(s.up[i],n,i).price<=gold)min=n
  else max=n-1
 }
 return min
}
export const fundsText=(r:Funds)=>[
 r.gold&&r.gold.toLocaleString('ko-KR')+' G',r.blue&&'다이아 '+r.blue.toLocaleString('ko-KR'),r.red&&'레드다이아 '+r.red.toLocaleString('ko-KR')
].filter(Boolean).join(' · ')
export const destination=(g:Goal)=>({home:'로비 강화',skills:'대원 성장',vault:'유물',gear:'장비',talents:'전투 특성'})[g.screen]
export function upgradeExample(s:Profile,reward:Funds){
 const i=training.findIndex((_,idx)=>s.up[idx]<trainingMax)
 if(i<0)return
 const base=s.up[i]+affordable(s,i,s.gold),after=s.up[i]+affordable(s,i,s.gold+reward.gold)
 if(after<=base)return
 return {i,base,after,label:training[i].name+' 강화 가능 Lv.'+base+' → '+after}
}
