import type {Game,Bot} from '../game'
import {autoOpen} from './progression'
import {milestones,autoKits,autoPeriod} from './pilotGrowth'
import {weaponPower} from './weaponStats'
import {bonus} from './training'
import {moveMultiplier} from './summons'

export type AutoCast={slot:number,at:number,x:number,origin:number,impact:number,power:number,hits:number}
export const autoHitInterval=.145
export const autoWindup=(hero:number)=>hero===1?.22:.14

// A fight owns its timers and projectiles. Swapping equipment can change later casts
// but never resets a cooldown or makes a projectile in flight fire a second time.
export class AutoSkills{
 readonly recent:AutoCast[]=[]
 readonly last=milestones.map(()=>-Infinity)
 private next=0
 constructor(readonly g:Game){}
 get kit(){return autoKits[this.g.hero]}
 get latest(){return this.recent[this.recent.length-1]}
 remaining(i:number){
  const g=this.g
  const previous=i?this.last[i]:g.signature.burstAt
  return Math.max(0,Number.isFinite(previous)?previous+autoPeriod(g.circuit.profile,g.hero,i)-g.t:this.kit[i].delay-g.t)
 }
 private start(i:number,target:Bot){
  const g=this.g,v=g.circuit,spec=this.kit[i],h=g.hero
  const attack=weaponPower(h,g.levels[h],g.weaponScale,v.v.pierce||0)*
   (v.attack/100+(h===0?1.1:1)+bonus(0,g.upgrades[0]||0)/100)
  const cast={slot:i,origin:g.x,x:target.x,at:g.t,impact:g.t+autoWindup(h),hits:0,power:attack*spec.power/100*moveMultiplier(v.profile,h,i)}
  this.recent.push(cast)
  this.last[i]=g.t
  this.next=g.t+.86
  if(spec.guard)v.protect(g.max*spec.guard/100)
  if(spec.heal)v.heal(g.max*spec.heal/100)
 }
 update(target?:Bot){
  const g=this.g,h=g.hero,kit=this.kit
  if(target&&target.hp>0&&g.t>=this.next&&g.t-g.signature.burstAt>.68){
   // Prefer the newest move if multiple timers expired while travelling.
   for(let i=kit.length-1;i>0;i--){
    if(!autoOpen(g.circuit.profile,h,i,milestones[i])||this.remaining(i)>0)continue
    this.start(i,target)
    break
   }
  }
  for(let i=this.recent.length-1;i>=0;i--){
   const cast=this.recent[i],spec=kit[cast.slot]
   if(g.t-cast.at>1.1){this.recent.splice(i,1);continue}
   if(cast.hits>=spec.hits||g.t<cast.impact+cast.hits*autoHitInterval)continue
   cast.hits++
   const aim=g.enemies.filter(e=>e.hp>0&&e.x-g.x<=[178,360,390][h]).sort((a,b)=>a.x-b.x)[0]
   if(!aim)continue
   cast.x=aim.x
   for(const e of g.enemies){
    if(e.hp<=0||e!==aim&&(!spec.area||Math.abs(e.x-cast.x)>spec.area))continue
    const multiplier=1+(e.id>=9?(spec.boss||0):0)/100+(e.pigmentUntil>g.t?(spec.paint||0):0)/100
    g.circuit.hit(e,cast.power*multiplier,h===0?'melee':h===1?'ranged':'magic')
    if(spec.mark)e.pigmentUntil=g.t+spec.mark
   }
  }
 }
}
