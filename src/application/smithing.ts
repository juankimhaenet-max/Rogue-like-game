import type {Gear,Profile} from '../meta'

export type FusionReward={items:Gear[],goals?:number[],rank?:number,ranks?:number[],targets:number}
export type SmithResult={message:string,piece?:Gear,enhanced?:boolean,reward?:FusionReward}
export type SmithCommit=(execute:()=>SmithResult|false)=>void

// Hold only the state a forge operation can change. Preserve gear object identities
// so a rejected local write cannot leave a partially consumed selection on screen.
export function commitSmithing(s:Profile,save:()=>boolean,execute:()=>SmithResult|false){
 const {bag,alloy,core,gold,next}=s
 const state=bag.map(g=>[g.rank,g.lv,Number(g.fresh)])
 const growth=structuredClone(s.growth),smith=structuredClone(s.smith),seen=s.seen.slice(),parts=s.armory.parts
 const peak=s.run.peak,unlocked=s.weekly.unlocked
 let ok=false
 try{
  const result=execute()
  if(!result)return {error:'장비나 비용이 변경됐어요. 다시 선택하세요.'}
  ok=save()
  return ok?{result}:{error:'저장하지 못해 변경을 취소했어요.'}
 }finally{
  if(!ok){
   bag.length=state.length
   bag.forEach((g,i)=>{g.rank=state[i][0];g.lv=state[i][1];g.fresh=!!state[i][2]})
   Object.assign(s,{bag,alloy,core,gold,next,growth,smith,seen})
   s.armory.parts=parts;s.run.peak=peak;s.weekly.unlocked=unlocked
  }
 }
}
