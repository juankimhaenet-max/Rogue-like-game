import events from '../data/events.json'
import rules from '../data/hunt.json'
import type {Game} from '../game'
import {huntHealth} from './sortieBoss'

export const huntGoal=events.at(-1)!.kills
export const gates=events.filter(e=>e.type>=9)
export const chestKills=gates[1].kills
export const chestTier=gates[1].minute
const turns=Math.PI*2
const pack=rules.waves

// Progression depends on credited kills. Only the supply of ordinary units
// depends on elapsed play time. All times are paused with the game clock.
export function huntWave(kills:number){
 let n=0
 while(n+1<pack.length&&kills>=pack[n+1].kills)n++
 return n
}
export function huntProgress(kills:number){
 return pack[huntWave(kills)].name+' · '+Math.min(kills,huntGoal).toLocaleString('ko-KR')+' / '+huntGoal.toLocaleString('ko-KR')
}
export function gateAhead(g:Game){
 return gates.find(e=>e.kills>g.kills)??gates.at(-1)!
}
export function summon(g:Game){
 if(g.duel)return
 while(g.event<events.length&&g.kills>=events[g.event].kills){
  const e=events[g.event]
  if(e.type>=9&&g.boss)break
  g.event++
  if(e.type===10){
   g.enterFinal()
   return
  }
  g.spawn(e.type,e.minute)
  const b=g.enemies.at(-1)!
  b.hp=b.max=b.max*huntHealth(e.type,g.kills,g.finalRules!)
  if(e.type===9){
   b.x=g.x+(g.facing||1)*224;b.y=g.y-165
   g.msg('중간 보스 · '+g.foeName(9))
  }
 }
}
export class Hunt{
 budget=rules.firstBatch
 private wave=-1
 private readonly credits:number[]=[]
 peak=0
 displayUntil=0
 guardedAt=-Infinity
 // Only credited swarm kills in the live hunt count. A burst can refresh
 // a small barrier once, never stack it or weaken a pre-existing shield.
 credit(g:Game){
  if(!g.hunting||g.duel||!g.evolutions.size)return
  const chain=rules.chain
  while(this.credits.length&&this.credits[0]<g.t-chain.window)this.credits.shift()
  this.credits.push(g.t)
  const n=this.credits.length
  if(n>=10&&(n>=this.peak||g.t>=this.displayUntil)){
   this.peak=n
   this.displayUntil=g.t+1.05
  }
  const guard=g.max*chain.guard
  if(n>=chain.target&&g.t>=this.guardedAt+chain.rearm&&g.circuit.shield<guard){
   this.guardedAt=g.t
   g.circuit.protect(guard-g.circuit.shield)
  }
 }
 private angle=0
 private line=0
 private grouping=0
 private volley=0
 private front=0
 private frontSize=0
 private heading=0
 private formation=''
 private nextSurge=0
 private until=0
 private kills=0
 private lastKill=0
 private nextFlank=0
 reset(){
  this.credits.length=this.peak=this.displayUntil=0;this.guardedAt=-Infinity
  this.wave=-1;this.budget=rules.firstBatch;this.kills=-1;this.nextFlank=0
  this.front=this.frontSize=this.nextSurge=this.until=this.volley=0
 }
 // Bank part of the ordinary spawn rate for a short wave of reinforcements.
 // This borrows no kills, XP or loot from the player and can never exceed the live cap.
 private surge(g:Game,rate:number,limit:number,shape:string){
  const s=rules.surge
  if(g.kills<s.start)return rate
  // Let the first core land before a full-strength encirclement. Until
  // then, small files are easier to kite with a single melee weapon.
  const ramp=Math.min(1,(g.kills-s.start)/(s.rampEnd-s.start))
  const period=3.2+ramp*(s.period-3.2)
  const fraction=(g.evolutions.size?s.evolvedFraction:s.fraction)*(.43+.57*ramp)
  const size=Math.min(s.max,Math.floor(rate*period*fraction))
  if(g.t>=this.nextSurge){
   this.nextSurge=g.t+period
   this.front=this.frontSize=Math.max(0,Math.min(size,limit-g.enemies.length))
   this.until=g.t+s.window
   this.volley++
   // Bias the first file towards the runner, leaving one side of the formation open.
   this.formation=shape
   this.heading=(g.moving?Math.atan2(g.moveY,g.moveX):g.random()*turns)+(g.random()-.5)*1.05
  }
  return rate-size/period
 }
 private position(g:Game){
  const shape=this.formation
  const i=this.frontSize-this.front--,count=this.frontSize
  const lanes=shape==='ring'?4:shape==='cross'?2:shape==='fan'?3:1
  const file=i%lanes,span=Math.ceil(count/lanes)
  const width=Math.min(15,Math.ceil(Math.sqrt(span*2.8)))
  const row=Math.floor(i/lanes/width),col=Math.floor(i/lanes)%width
  const side=col-(width-1)/2+(row%2)*.5
  const step=shape==='ring'?1.25:shape==='cross'?2.97:1.42
  const a=this.heading+file*step*(this.volley%2?1:-1)
  const offset=side*33
  const d=249+row*26+(shape==='fan'?Math.abs(side)*9:0)
  return {x:g.x+d*Math.cos(a)-offset*Math.sin(a),y:g.y+d*Math.sin(a)+offset*Math.cos(a)}
 }
 // A fast circular path can trap the whole pool outside melee reach.
 // Redirect a small group, never teleport a visible mob or award free kills.
 private flank(g:Game){
  if(this.kills!==g.kills){this.kills=g.kills;this.lastKill=g.t}
  if(!g.moving||g.t-this.lastKill<2.4||g.t<this.nextFlank||g.boss)return
  this.nextFlank=g.t+.46
  let count=0
  const ahead=Math.atan2(g.moveY,g.moveX)
  for(const e of g.enemies){
   if(e.id>=8||e.id===4||e.hp<=0||e.flankUntil>g.t||e.stop>g.t||(e.x-g.x)**2+(e.y-g.y)**2<155**2)continue
   // Recycle a straggler only when both endpoints are outside of the playfield.
   if(!g.inSight(e)&&(e.x-g.x)*g.moveX+(e.y-g.y)*g.moveY<0){
    const a=ahead+(count-1)*.48,r=512
    const pos={x:g.x+Math.cos(a)*r,y:g.y+Math.sin(a)*r}
    if(!g.inSight(pos)){e.x=pos.x;e.y=pos.y;e.readyAt=Infinity}
   }
   e.flankUntil=g.t+2.75
   if(++count===3)return
  }
 }
 step(g:Game,dt:number){
  if(g.duel)return
  summon(g)
  if(!g.duel)this.flank(g)
  // No skipped guardian or unbounded farming by leaving it alive.
  if(g.duel||events[g.event]?.kills<=g.kills)return
  const ix=huntWave(g.kills),w=pack[ix],n=pack[ix+1]
  const mix=(g.kills-w.kills)/((n?.kills??huntGoal)-w.kills)
  const limit=Math.min(rules.cap,Math.floor(w.limit+mix*((n?.limit??w.limit)-w.limit)))
  const rate=w.rate+mix*((n?.rate??w.rate)-w.rate)
  const tier=w.tier+mix*((n?.tier??30)-w.tier)
  if(ix!==this.wave){
   this.wave=ix;this.angle=g.random()*turns;this.line=0
   this.grouping=ix<2?0:Math.min(54,Math.floor(limit*.092))
   this.budget+=this.grouping
  }
  const supply=this.surge(g,rate,limit,w.formation)
  this.budget=Math.min(Math.max(12,this.grouping),this.budget+Math.max(0,dt)*supply)
  const waiting=Math.max(0,Math.floor(this.frontSize*(this.until-g.t)/rules.surge.window))
  let batch=0
  while((this.budget>=1||this.front>waiting)&&g.enemies.length<limit&&batch++<16){
   const packMember=this.front>waiting
   if(!packMember)this.budget--
   const k=this.line++,r=g.random
   const type=ix&&g.stage&&ix!==1&&k%6===0?(ix>6?7:2):w.types[Math.floor(r()*w.types.length)]
   g.spawn(type,tier)
   const e=g.enemies.at(-1)!
   e.hp=e.max=e.max*huntHealth(type,g.kills,g.finalRules!)
   const shape=w.formation
   if(packMember){
    const pos=this.position(g)
    e.x=pos.x;e.y=pos.y
    e.readyAt=g.inSight(e)?g.t+.4:Infinity
    continue
   }
   let a=r()*turns
   if(this.grouping>0){
    const f=k/Math.max(1,k+this.grouping--)
    if(shape==='ring')a=this.angle+f*turns*.88
    if(shape==='cross')a=this.angle+k%2*Math.PI+f*.98
    if(shape==='fan')a=this.angle+f*1.93
    if(shape==='line')a=this.angle+(r()-.5)*.86
   }
   const rad=ix===0&&k<rules.firstBatch?180+84*r():Math.min(465,309+ix*17)+r()*103
   e.x=g.x+Math.cos(a)*rad;e.y=g.y+Math.sin(a)*rad
   e.readyAt=g.inSight(e)?g.t+.32:Infinity
  }
 }
}
