import {weaponOf,windupTime,type Encounter} from '../domain/encounter'

import {clamp,ease,ready,strokes,blend,type Pose} from './pose'
export {clamp} from './pose'
const style=(weapon:number,h:number)=>weapon<3?weapon:h
export function laneMotion(f:Encounter,distance:number,reduced:boolean){
 const {g,strike}=f,h=g.hero,main=weaponOf(g.circuit.profile)
 const age=g.t-f.struck
 const retry=f.retry>0
 const pulse=Math.max(g.circuit.pulse-g.t,g.signature.remaining(g))
 const special=g.signature.armed||pulse<=Math.max(0,g.cd[main])
 const wait=f.windup&&!retry?Math.max(windupTime-f.windup,Math.min(g.cd[main],g.signature.armed?0:pulse)):Infinity
 const wind=clamp(1-wait/windupTime)
 const priming=wind>0&&age>.085
 const end=strike?.special ? .44 : .32
 const swinging=!!strike&&age<end&&!retry
 const current=swinging&&!priming?strike:undefined
 const tool=priming&&special?h:current?.weapon??main
 const part=style(tool,h)
 const full=priming?special:!!current?.special
 const reverse=priming?!special&&strike?.weapon===main&&!strike.reverse:!!current?.reverse
 const [load,hit,follow]=strokes[part][full?2:reverse?1:0]
 const braking=f.windup>0?1-ease(f.windup/.09):0
 const step=distance*.075,drive=retry?0:f.running?1:braking
 const stride=reduced?0:Math.sin(step)*drive
 const up=Math.abs(stride)
 const idle=reduced?0:Math.sin(g.t*5)*1.1
 const [x,y,lean,nod,gripX,gripY,angle,feet,pick]=ready[part]
 const base:Pose=[x,y-idle,lean,nod,gripX,gripY-idle,angle,feet,pick]
 const run:Pose=part===2?[0,-25-up*5,.21,-.15,-1,-31-up*5,-.38+stride*.1,14,stride*4]:
  [0,-25-up*5,.24,-.16,-15-stride*7,-34-up*4+stride*5,-2.39+stride*.13,14,0]
 let pose=blend(base,run,drive)
 let force=0
 if(swinging&&!priming){
  force=1-ease((age-.135)/(end-.135))
  pose=blend(pose,blend(hit,follow,ease((age-.033)/.112)),force)
 }
 if(priming){
  const pull=ease(wind/.56)
  force=pull
  pose=blend(pose,blend(load,hit,ease((wind-.56)/.44)),pull)
 }
 const kick=!reduced&&g.inv>0&&g.inv<=1.11?clamp((g.inv-.35-Math.min(.6,(g.circuit.v.phase||0)*.18))/.15):0
 if(retry)pose=[0,-18,.33,.13,gripX,-25,part===2?-.17:.16,16,6]
 else if(reduced)pose=blend(ready[part],pose,.18)
 const motion=retry?'retry':priming?'windup':swinging&&age<.165?'strike':swinging?'recover':drive?'run':'ready'
 return {pose,part,full,reverse,motion,age,force,wind,kick,stride,step,run:drive*(1-force),reduced}
}
export type LaneMotion=ReturnType<typeof laneMotion>
