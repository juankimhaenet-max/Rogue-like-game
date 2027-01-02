import {combatCue} from './combatCue'
import {economy} from './economy'
import {evolution as form} from './arsenal'
import type {Bot,Game} from '../game'
import {weaponDamage} from './pilotGrowth'
import {moveMultiplier} from './summons'
import {canEquipWeapon} from './traits'
import {bossPaintBonus,paintGuard,signature} from '../data/fieldBalance.json'
import kits from '../data/signatures.json'
import enemies from '../data/enemies.json'
import {attackInterval,fieldInterval} from './weaponStats'

type Point={x:number,y:number}
export type Shot=Point&{a:number,life:number,left:number,hits:Set<Bot>,damage?:number,splash?:number,ink?:number,volley?:Set<Bot>}
export type Cast=Point&{kind:'smash'|'stroke'|'paint'|'chord'|'echo',angle:number,r:number,born:number,life:number,rank:number,full:boolean,origin?:Point}
export const encoreDelay=.28
export const sprayStep=.235
type Echo=Point&{r:number,at:number,damage:number,rank:number}
const dist2=(a:Point,b:Point)=>(a.x-b.x)**2+(a.y-b.y)**2
const aim=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x)
const reach=(i:number,rank:number,scale:number)=>(kits[i].reach+kits[i].growth*(rank-1))*(i?Math.min(1.14,scale):Math.min(1.5,scale))
export const laneReach=(weapon:number)=>kits[weapon]?.lane??(weapon===4?42:172)

// Gameplay time drives both the side view and the sortie. Visual effects never roll combat RNG.
export class Signature{
 casts:Cast[]=[]
 echoes:Echo[]=[]
 armed=false
 burstAt=-Infinity
 remaining(g:Game){return Math.max(0,this.burstAt+g.circuit.pulseInterval-g.t)}
 last=-1
 angle=0;aiming=-1;nextAngle=0;backhand=false
 private beats=0
 private coatedUntil=0
 // Only landing the short brush arc on a regular enemy paints a guard.
 // Use the hunt's progression, so slower opening builds don't lose it sooner.
 coating(g:Game){
  if(g.t>=this.coatedUntil||!g.hunting||g.duel||g.kills>=paintGuard.end)return 0
  return paintGuard.reduction*Math.min(1,(paintGuard.end-g.kills)/(paintGuard.end-paintGuard.fadeFrom))
 }
 private effect(g:Game,kind:Cast['kind'],p:Point,angle:number,r:number,rank:number,full=false){
  if(this.casts.length>=24)this.casts.shift()
  const life=kind==='paint'?.29:kind==='chord'||kind==='echo'?.48:.26
  const origin=kind==='chord'?{x:g.x,y:g.y}:undefined
  this.casts.push({kind,x:p.x,y:p.y,angle,r,rank,full,born:g.t,life,origin})
 }
 paintGuard(g:Game,e:Bot){
  if(g.hero===1&&g.hunting&&e.id<8&&g.kills<paintGuard.end)this.coatedUntil=g.t+paintGuard.seconds
 }
 private sweep(g:Game,angle:number,r:number,halfAngle:number,damage:number,brush:boolean){
  const dx=Math.cos(angle),dy=Math.sin(angle),cos=Math.cos(halfAngle)
  let hit=0
  for(const e of g.enemies){
   const d=dist2(g,e)
   if(e.hp<=0||d>(r+enemies[e.id].size)**2)continue
   if(d>26**2&&(e.x-g.x)*dx+(e.y-g.y)*dy<Math.sqrt(d)*cos)continue
   if(!g.canHit(e))continue
   if(brush)this.paintGuard(g,e)
   // A short stagger on real hand-to-hand contact buys room for a new
   // melee build. Ranged ink and bosses never get this control effect.
   if(g.hunting&&!g.duel&&e.id<8&&g.kills<850){
    const recovery=(brush?.16:.21)*Math.min(1,(850-g.kills)/220)
    e.stop=Math.max(e.stop,g.t+recovery)
   }
   g.circuit.hit(e,damage*(e.id>=8&&!brush&&!g.campaignMode?(g.manual&&e.id===10?signature.heavySmash:1.22):1),brush?'ranged':'melee')
   if(!g.campaignMode&&++hit>=14)break
  }
 }
 private chord(g:Game,at:Point,r:number,damage:number,rank:number,echo:boolean){
  this.effect(g,echo?'echo':'chord',at,aim(g,at),r,rank,echo)
  const {v,evo}=g.circuit
  const group=g.enemies.filter(e=>e.hp>0&&dist2(e,at)<=(r+enemies[e.id].size*.5)**2&&g.canHit(e))
  if(group.length&&v.bass&&evo.has(form.freeze))g.links.fuse(g,form.freeze,at,19)
  if(v.solo&&group.length<=3){
   if(echo&&evo.has(form.encore))g.links.fuse(g,form.encore,at,18)
   damage*=1+v.solo/100
   if(!echo&&evo.has(form.encore))this.echoes.push({x:at.x,y:at.y,at:g.t+.16,r:r*.65,damage:damage*.36,rank})
  }
  // Prioritize the aimed target when the crowd exceeds the cast budget.
  if(group.length>12)group.sort((a,b)=>dist2(a,at)-dist2(b,at))
  for(const e of group.slice(0,12)){
   g.circuit.hit(e,damage*(g.manual&&e.id===10?signature.duelChord:1),'magic')
   if(v.bass&&e.id<8){
    e.bass=g.t+1.4
    if(evo.has(form.freeze))e.stop=Math.max(e.stop,g.t+.42)
   }
  }
 }
 private cast(g:Game,i:number,first:Bot,rank:number,damage:number,special:boolean){
  const angle=aim(g,first),scale=g.range,full=special||g.evolutions.has(i)
  const transformed=g.manual&&g.evolutions.has(i)
  if(!special&&this.last!==g.t)this.backhand=!this.backhand
  this.last=g.t;this.angle=angle
  const {v,evo}=g.circuit
  if(!special)this.beats++
  if(i===0){
   const r=reach(0,rank,scale)*(full?1.12:1)
   const round=full||g.manual&&rank>=5&&this.beats%signature.sweepEvery===0
   const half=round?Math.PI:(kits[0].angle!+(rank-1)*12+(g.manual?20:0))*Math.PI/360
   const extra=!special&&v.repeat&&this.beats%3===0
   const power=damage*(extra?1+v.repeat/100:1)
   if(transformed)g.links.cast(g,i,first,power)
   else{
    this.effect(g,'smash',g,angle,r,rank,round)
    this.sweep(g,angle,r,half,power*(round?1.4:1),false)
   }
   if(extra&&evo.has(form.macro))g.links.fuse(g,form.macro,first,damage*.29)
   if(extra&&evo.has(form.macro))for(const side of [-.36,0,.36]){
    g.shots.push({x:g.x,y:g.y,a:angle+side,life:.38,left:3,hits:new Set(),damage:damage*.42})
   }
  }else if(i===1){
   // The wide brush stroke and the travelling paint are independently useful.
   const r=(g.campaignMode?kits[1].laneSweep!:kits[1].sweep!)*Math.min(1.45,scale),n=g.manual?(rank>=5?5:rank>=3?3:1):full?5:rank>=3?3:1
   if(!transformed){
    this.effect(g,'stroke',g,angle,r,rank,full)
    if(g.hero!==2)this.sweep(g,angle,r,1.21,damage*.5,true)
   }
   // A large boss can catch every side of the fan. Dampen repeat hits only within this volley.
   const volley=g.campaignMode&&first.id<9?undefined:new Set<Bot>()
   const splash=(kits[1].splash!+rank*3)*Math.min(1.18,scale)
   if(!special&&v.twin&&this.beats%2===0&&evo.has(form.prism))g.links.fuse(g,form.prism,first,damage*.36)
   if(!special&&v.twin&&this.beats%2===0)for(const side of evo.has(form.prism)?[-.42,0,.42]:[0]){
    g.shots.push({x:g.x,y:g.y,a:angle+side,life:.48,left:2,hits:new Set(),ink:0,damage:damage*v.twin/100,splash:splash*.57})
   }
   if(transformed){g.links.cast(g,i,first,damage);return}
   for(let j=0;j<n;j++){
    const side=j-Math.floor(n/2)
    g.shots.push({x:g.x,y:g.y,a:angle+sprayStep*side*(g.manual?(n===3?1.76:1.43):1),life:reach(1,rank,scale)/720,left:1+Math.min(4,Math.floor(g.circuit.v.pierce||0)),hits:new Set(),
     ink:g.manual?(n===1?0:[0,1,2,1,0][j]):(j+1)%3,damage:damage*(side?.45:1),splash,volley})
   }
  }else{
   const radius=(kits[2].radius!+rank*5)*Math.min(1.17,scale)*(full?1.08:1)
   // Aim into a group, with bounded work even in a 500-enemy wave.
   let at=first,best=1,checked=0
   if(!g.campaignMode&&first.id<8&&dist2(g,first)>70**2){
    for(const e of g.enemies){
     if(!g.canHit(e)||e.hp<=0||dist2(e,first)>radius**2||dist2(e,g)>(reach(2,rank,scale)+enemies[e.id].size)**2)continue
     let count=0
     for(const other of g.enemies)if(other.hp>0&&dist2(other,e)<radius**2&&g.canHit(other))count++
     if(count>best){at=e;best=count}
     if(++checked===7)break
    }
   }
   if(transformed){
    const solo=v.solo&&g.enemies.filter(e=>e.hp>0&&g.canHit(e)&&dist2(e,at)<=radius**2).length<=3
    g.links.cast(g,i,at,damage*(solo?1+v.solo/100:1))
    if(v.bass&&evo.has(form.freeze))g.links.fuse(g,form.freeze,at,19)
    if(solo&&evo.has(form.encore))this.echoes.push({x:at.x,y:at.y,at:g.t+.16,r:radius*.65,damage:damage*.36,rank})
    return
   }
   this.chord(g,at,radius,damage,rank,false)
   if(full)this.echoes.push({x:at.x,y:at.y,at:g.t+encoreDelay,r:radius,damage:damage*.7,rank})
  }
 }
 update(g:Game,dt:number,first:Bot,fire:boolean,cool:number,damage:(i:number)=>number){
  const d=dist2(g,first),scale=g.range,bonus=g.circuit.v.pierce||0
  for(let i=0;i<3;i++){
   const tier=g.signatureTempo(g.levels[i]),rank=g.powerRank(g.levels[i])
   if(!rank||!canEquipWeapon(g.hero,i))continue
   g.cd[i]-=dt
   if(i===g.hero&&fire&&d<=(reach(i,rank,scale)+enemies[first.id].size+12)**2){this.aiming=g.t;this.nextAngle=aim(g,first)}
   if(!fire||g.cd[i]>0||d>(reach(i,rank,scale)+enemies[first.id].size)**2)continue
   g.cd[i]=g.manual?fieldInterval(i,tier,cool):attackInterval(i,rank,cool)*(!g.campaignMode&&i===2?.9:1)
   this.cast(g,i,first,rank,damage(i),false)
   if(i===g.hero)g.sound(combatCue.weapon+i)
  }
  if(this.armed&&!this.remaining(g)&&fire&&d<=(reach(g.hero,1,scale)+enemies[first.id].size)**2){
   this.armed=false
   this.burstAt=g.t
   g.sound(combatCue.burst+g.hero)
   const c=g.circuit.c
   const power=(1+.12*(c.star-1)+c.awake*.25)*(1+bonus*.025)*(g.campaignMode?1+weaponDamage(g.circuit.profile.armory.levels[g.hero])/100:1)
   const autoBoost=g.campaignMode?moveMultiplier(g.circuit.profile,g.hero,0):1
   this.cast(g,g.hero,first,g.manual?g.powerRank(g.levels[g.hero]):3,[17,14,18][g.hero]*power*autoBoost,true)
  }
 }
 advance(g:Game,dt:number){
  for(let i=this.casts.length-1;i>=0;i--)if(g.t-this.casts[i].born>=this.casts[i].life)this.casts.splice(i,1)
  for(let i=this.echoes.length-1;i>=0;i--){
   const e=this.echoes[i]
   if(g.t<e.at)continue
   this.chord(g,e,e.r,e.damage,e.rank,true)
   this.echoes.splice(i,1)
  }
  for(let i=g.shots.length-1;i>=0;i--){
   const p=g.shots[i],step=Math.min(dt,p.life)*720
   p.x+=Math.cos(p.a)*step;p.y+=Math.sin(p.a)*step
   p.life-=dt
   let hit=false
   for(const e of g.enemies){
    if(e.hp<=0||p.hits.has(e)||!g.canHit(e)||dist2(e,p)>(enemies[e.id].size+(p.splash?13:8))**2)continue
    const coated=p.ink!==undefined&&g.circuit.v.coat&&e.paintUntil>g.t
    const repeated=p.volley?.has(e)
    const repeatPower=g.campaignMode&&e.id>=9?economy.lobby.brushRepeat:g.campaignMode?.79:.28
    const bossScale=p.ink!==undefined&&e.id>=9&&!g.campaignMode?1+bossPaintBonus[g.circuit.profile.run.difficulty]/100:1
    // Tint's scatter is less effective against a single target. Reward
    // successive direct paint hits without changing wave clear or elites.
    const recoat=e.id===10&&p.ink!==undefined&&e.paintUntil>g.t?g.finalRules?.recoat??0:0
    g.circuit.hit(e,(p.damage??16)*bossScale*(1+recoat/100)*(coated?1+g.circuit.v.coat/100:1)*(repeated?repeatPower:1),'ranged')
    p.volley?.add(e)
    if(coated&&g.circuit.evo.has(form.hotInk)&&!g.links.fuse(g,form.hotInk,e,21))g.circuit.blast(e,68,21,0xff7244,1,'area',0)
    if(p.ink!==undefined)e.paintUntil=g.t+2
    hit=true;p.hits.add(e)
    if(--p.left<=0)break
   }
   if(p.splash&&(hit||p.life<=0&&!p.hits.size)){
    this.effect(g,'paint',p,p.a,p.splash,p.ink??0)
    let count=0
    for(const e of g.enemies)if(e.hp>0&&!p.hits.has(e)&&!p.volley?.has(e)&&dist2(p,e)<=p.splash**2&&g.canHit(e)){
     p.volley?.add(e);g.circuit.hit(e,(p.damage??0)*.60,'ranged');if(++count>=6)break
    }
   }
   if(p.life<=0||p.left<=0)g.shots.splice(i,1)
  }
 }
}
