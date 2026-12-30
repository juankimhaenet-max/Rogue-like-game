import type {Game} from '../game'
import type {LaneMotion} from './laneMotion'
import {ready,strokes,ease,blend,clamp,type Pose} from './pose'

// Distance drives the feet. A swing may turn the shoulders towards a target
// behind the runner without stopping the stride or changing the hitbox.
export function fieldMotion(g:Game,reduced=false):LaneMotion&{facing:number}{
 const {hero:part,signature:s}=g
 const age=g.t-s.last
 const full=s.burstAt===s.last||g.evolutions.has(part)
 const end=full?.36:.295,windup=.13
 const wind=g.t-s.aiming<.025&&age>.11&&g.cd[part]>0?clamp(1-g.cd[part]/windup):0
 const strike=age>=0&&age<end
 const reverse=wind?!s.backhand:s.backhand
 const [load,hit,finish]=strokes[part][full?2:reverse?1:0]
 const run=reduced?0:g.strideWeight
 const angle=wind?s.nextAngle:s.angle
 const attacking=wind>0||strike
 const facing=attacking&&Math.abs(Math.cos(angle))>.15?Math.sign(Math.cos(angle)):g.facing
 const step=g.distance*.068
 const direction=facing*g.moveX<-.2?-1:1
 const stride=direction*Math.sin(step)*run
 const lift=Math.abs(stride)
 const [x,y,lean,nod,hand,arm,rot,feet,pick]=ready[part]
 const breath=reduced?0:Math.sin(4.6*g.t)*1.35
 const rest:Pose=[x,y-breath,lean,nod,hand,arm-breath,rot+.017*breath,feet,pick]
 const jog:Pose=part===2?[0,-25-4*lift,.13*direction,-.12*direction,-2,-31-4*lift,-.4+.085*stride,13,stride*5]:
  [0,-25-5*lift,.20*direction,-.16*direction,-11-8*stride,-35-3*lift+4*stride,-2.14+.21*stride,14,0]
 let pose=blend(rest,jog,run),force=0
 if(strike){
  force=1-ease((age-.105)/(end-.105))
  pose=blend(pose,blend(hit,finish,ease((age-.01)/.10)),force)
 }
 if(wind>0){
  const pull=ease(wind/.6)
  force=Math.max(force,pull)
  pose=blend(pose,blend(load,hit,ease((wind-.6)/.4)),pull)
 }
 // Never mutate the shared key frames, including at exact hit times.
 pose=[...pose]
 pose[1]-=lift*force*2.5
 pose[3]+=force*Math.sin(angle)*.1
 if(part!==2){
  pose[5]+=force*Math.sin(angle)*8
  pose[6]+=force*Math.sin(angle)*.64
 }
 if(reduced)pose=blend(ready[part],pose,.18)
 const kick=!reduced&&g.inv>0&&g.inv<=1.11?clamp((g.inv-.35-Math.min(.6,(g.circuit.v.phase||0)*.18))/.15):0
 return {pose,facing,part,full,reverse,motion:wind?'windup':strike?age<.16?'strike':'recover':run>.04?'run':'ready',
  age,force,wind,kick,stride,step,run:run*(1-.28*force),reduced}
}
