import type {Game} from '../game'
import {trace as rules} from '../data/fieldBalance.json'
import {WAVE_SECONDS} from '../run'
export {rules as traceRules}

export type TraceMark={x:number,y:number,born:number,impact:number,resolved:boolean,dodged:boolean,stunned:number}

// The AI predicts one point. A turn made after the warning never moves it.
export class ServerTrace{
 mark?:TraceMark
 next=rules.start
 disruptedUntil=0
 recovery(t:number){return t<this.disruptedUntil?1-rules.reduction/100:1}
 private previous?:{x:number,y:number,t:number}
 private turn=0
 fired=0
 avoided=0
 stunned=0
 constructor(readonly tier:number,private readonly schedule?:number[]){this.next=schedule?.[0]??rules.start}
 get interval(){return rules.interval[this.tier]||0}
 reset(t:number){this.disruptedUntil=0;this.previous=undefined;this.turn=0;this.mark=undefined;this.next=Math.max(rules.start,t+3)}
 update(g:Game,vx:number,vy:number,blocked:boolean){
  if(!this.interval)return
  const {t}=g,speed=Math.hypot(vx,vy)
  const old=this.previous
  if(speed&&old&&t>old.t){
   const dt=t-old.t
   const delta=Math.atan2(old.x*vy-old.y*vx,old.x*vx+old.y*vy)
   const turn=Math.max(-1,Math.min(1,delta/dt))
   this.turn+=(turn-this.turn)*Math.min(1,dt*4)
  }else this.turn=0
  this.previous=speed?{x:vx,y:vy,t}:undefined
  if(blocked&&!this.schedule||t>=30*WAVE_SECONDS||g.campaignMode||g.target){
   this.mark=undefined
   this.next=Math.max(this.next,t+2)
   return
  }
  if(!this.mark){
   if(t<this.next||t+rules.wind>=30*WAVE_SECONDS)return
   const heading=Math.atan2(vy,vx)+this.turn*rules.wind*.5
   const lead=Math.min(rules.lead,speed*rules.wind*.9)
   this.mark={x:g.x+Math.cos(heading)*lead,y:g.y+Math.sin(heading)*lead,born:t,impact:t+rules.wind,resolved:false,dodged:false,stunned:0}
   this.next=this.schedule?(this.schedule[this.fired+1]??Infinity):t+this.interval
   g.sound(455)
   return
  }
  const a=this.mark
  if(t<a.impact)return
  if(a.resolved){if(t>=a.impact+.38)this.mark=undefined;return}
  a.resolved=true;this.fired++
  const inside=(p:{x:number,y:number})=>(a.x-p.x)**2+(a.y-p.y)**2<=rules.radius**2
  if(inside(g)){
   // Armour, evasion and existing shields work exactly as for enemy attacks.
   const damageBefore=g.circuit.lost
   const limit=this.tier===4&&!this.schedule?rules.agiLimit*rules.agiSkirmish[g.mission.chapter]:rules.limit
   g.circuit.hurt(Math.min(g.max*limit,rules.damage[this.tier]*Math.sqrt(g.threat)))
   if(g.circuit.lost>damageBefore){g.lastImpact='trace';this.disruptedUntil=t+rules.disrupt[this.tier]}
   return
  }
  this.disruptedUntil=0
  a.dodged=true;this.avoided++
  for(const enemy of g.enemies){
   if(enemy.id>=8||enemy.hp<=0||!inside(enemy))continue
   enemy.stop=Math.max(enemy.stop,t+rules.stun)
   a.stunned++
  }
  this.stunned+=a.stunned
  if(a.stunned)g.sound(735)
 }
}
