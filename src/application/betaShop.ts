import catalog from '../data/betaShop.json'
import type {Profile} from '../meta'

export const {products,steps:passSteps}=catalog
export const emptyBeta=()=>({unlocked:false,claims:[] as string[],daily:''})
type Beta=ReturnType<typeof emptyBeta>
const steps=passSteps.flatMap((_,i)=>['track-'+i+'-free','track-'+i+'-plus'])
const allowed=new Set([...steps,...products.filter(p=>!p.daily).map(p=>p.id)])
export function restoreBeta(raw?:Partial<Beta>|null):Beta{
 const claims=Array.isArray(raw?.claims)?[...new Set(raw.claims.filter(id=>allowed.has(id)))]:[]
 return {claims,unlocked:claims.includes('pass'),daily:typeof raw?.daily==='string'?raw.daily:''}
}
export const progress=(s:Profile,stat:string)=>Math.floor(stat==='stage'?s.run.best:stat==='wins'?s.wins:stat==='seconds'?s.seconds:s.best)
export function rewardFor(s:Profile,id:string,now=new Date()){
 if(s.beta.claims.includes(id))return
 const product=products.find(p=>p.id===id)
 if(product)return product.daily&&s.beta.daily===now.toDateString()?undefined:product
 if(!allowed.has(id))return
 const [,idx,track]=id.split('-')
 const row=passSteps[Number(idx)]
 if(!row||progress(s,row.stat)<row.target||track==='plus'&&!s.beta.unlocked)return
 const [gold,blue,red]=track==='plus'?row.plus:row.free
 return {id,name:row.name,gold,blue,red,daily:false}
}

// A beta claim grants test resources only. It can never serve as a payment receipt.
export function redeem(s:Profile,id:string,now=new Date()){
 const reward=rewardFor(s,id,now)
 if(!reward)return
 s.gold+=reward.gold;s.alloy+=reward.blue;s.core+=reward.red
 if(reward.daily)s.beta.daily=now.toDateString()
 else s.beta.claims.push(id)
 if(id==='pass')s.beta.unlocked=true
 return reward
}
export const readyPass=(s:Profile)=>steps.some(id=>rewardFor(s,id))
