import {weaponOf,windupTime,type Encounter} from '../domain/encounter'

export const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const ease=(n:number)=>{const x=clamp(n);return x*x*(3-2*x)}
// All coordinates are local to the feet. Grip is the handle for the keyboard and
// brush, and the bridge for the guitar. The strumming hand moves across that bridge.
type Pose=[hipX:number,hipY:number,lean:number,nod:number,gripX:number,gripY:number,angle:number,stance:number,pick:number]
const key:Pose=[0,-26,.06,-.05,9,-33,-.57,13,0]
const tint:Pose=[0,-26,-.04,.06,11,-38,-.93,12,0]
const riff:Pose=[0,-26,-.07,.07,-3,-31,-.41,15,-4]
const ready=[key,tint,riff]
type Stroke=[wind:Pose,hit:Pose,follow:Pose]
// Downbeat, return stroke, signature. The character's hips lead each swing.
const strokes:Stroke[][]=[
 [
  [[-6,-23,-.22,.16,-16,-39,-2.28,16,0],[8,-22,.28,-.22,29,-34,-.12,19,0],[9,-21,.33,-.19,25,-30,.26,19,0]],
  [[-4,-21,.19,-.12,0,-25,.3,15,0],[7,-26,.13,-.16,28,-32,-.26,18,0],[6,-28,-.13,.16,21,-44,-.88,17,0]],
  [[-9,-20,-.39,.25,-21,-43,-2.34,18,0],[12,-21,.36,-.3,33,-34,-.05,22,0],[11,-18,.44,-.26,30,-26,.29,23,0]]
 ],[
  [[-6,-25,-.24,.13,-13,-43,-2.06,13,0],[5,-24,.21,-.13,27,-36,-.15,16,0],[8,-21,.29,-.18,24,-28,.34,17,0]],
  [[-5,-20,.14,-.04,-1,-26,.38,16,0],[5,-25,-.04,.06,26,-36,-.21,17,0],[3,-30,-.18,.04,18,-47,-.82,15,0]],
  [[-7,-21,-.28,.16,-13,-38,-2.62,16,0],[7,-31,.24,-.21,29,-41,-.16,19,0],[11,-24,.31,-.14,28,-30,.37,20,0]]
 ],[
  [[-4,-28,-.21,.04,-6,-34,-.49,15,-16],[2,-23,.19,.04,0,-30,-.24,18,3],[4,-21,.28,.09,2,-30,-.21,19,13]],
  [[1,-22,.16,.14,0,-29,-.18,18,14],[-1,-26,-.15,.03,-4,-32,-.42,16,-3],[-3,-29,-.23,-.01,-4,-35,-.56,16,-14]],
  [[-6,-22,.18,.21,-5,-32,-.18,17,-19],[0,-29,-.32,-.04,-4,-36,-.57,21,2],[3,-25,-.19,-.14,-2,-32,-.67,22,16]]
 ]
]
function blend(a:Pose,b:Pose,t:number):Pose{
 if(t<=0)return a
 if(t>=1)return b
 return a.map((n,i)=>n+(b[i]-n)*t) as Pose
}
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
