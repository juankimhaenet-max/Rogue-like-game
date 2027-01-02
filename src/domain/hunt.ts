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
 private angle=0
 private line=0
 private grouping=0
 private kills=0
 private lastKill=0
 private nextFlank=0
 reset(){this.wave=-1;this.budget=rules.firstBatch;this.kills=-1;this.nextFlank=0}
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
  this.budget=Math.min(Math.max(12,this.grouping),this.budget+Math.max(0,dt)*rate)
  let batch=0
  while(this.budget>=1&&g.enemies.length<limit&&batch++<16){
   this.budget--
   const k=this.line++,r=g.random
   const type=ix&&g.stage&&ix!==1&&k%6===0?(ix>6?7:2):w.types[Math.floor(r()*w.types.length)]
   g.spawn(type,tier)
   const e=g.enemies.at(-1)!
   e.hp=e.max=e.max*huntHealth(type,g.kills,g.finalRules!)
   const shape=w.formation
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
