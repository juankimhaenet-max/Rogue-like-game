import type {Bot,Game} from '../game'
import {canEquipWeapon} from './traits'
import kits from '../data/signatures.json'
import enemies from '../data/enemies.json'
import weapons from '../data/weapons.json'

type Point={x:number,y:number}
export type Shot=Point&{a:number,life:number,left:number,hits:Set<Bot>,damage?:number,splash?:number,ink?:number}
export type Cast=Point&{kind:'smash'|'stroke'|'paint'|'chord'|'echo',angle:number,r:number,born:number,life:number,rank:number,full:boolean,origin?:Point}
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
 private effect(g:Game,kind:Cast['kind'],p:Point,angle:number,r:number,rank:number,full=false){
  if(this.casts.length>=24)this.casts.shift()
  const life=kind==='paint'?.29:kind==='chord'||kind==='echo'?.48:.26
  const origin=kind==='chord'?{x:g.x,y:g.y}:undefined
  this.casts.push({kind,x:p.x,y:p.y,angle,r,rank,full,born:g.t,life,origin})
 }
 private sweep(g:Game,angle:number,r:number,halfAngle:number,damage:number,brush:boolean){
  const dx=Math.cos(angle),dy=Math.sin(angle),cos=Math.cos(halfAngle)
  for(const e of g.enemies){
   const d=dist2(g,e)
   if(e.hp<=0||d>(r+enemies[e.id].size)**2)continue
   if(d>26**2&&(e.x-g.x)*dx+(e.y-g.y)*dy<Math.sqrt(d)*cos)continue
   g.circuit.hit(e,damage,brush?'ranged':'melee')
  }
 }
 private chord(g:Game,at:Point,r:number,damage:number,rank:number,echo:boolean){
  this.effect(g,echo?'echo':'chord',at,aim(g,at),r,rank,echo)
  for(const e of g.enemies)if(e.hp>0&&dist2(e,at)<=(r+enemies[e.id].size*.5)**2)g.circuit.hit(e,damage,'magic')
 }
 private cast(g:Game,i:number,first:Bot,rank:number,damage:number,special:boolean){
  const angle=aim(g,first),scale=g.range,full=special||g.evolutions.has(i)
  this.last=g.t
  if(i===0){
   const r=reach(0,rank,scale)*(full?1.12:1)
   const half=full?Math.PI:(kits[0].angle!+(rank-1)*12)*Math.PI/360
   this.effect(g,'smash',g,angle,r,rank,full)
   this.sweep(g,angle,r,half,damage*(full?1.4:1),false)
  }else if(i===1){
   // The wide brush stroke and the travelling paint are independently useful.
   const r=(g.campaignMode?kits[1].laneSweep!:kits[1].sweep!)*Math.min(1.45,scale),n=full?5:rank>=3?3:1
   this.effect(g,'stroke',g,angle,r,rank,full)
   if(g.hero!==2)this.sweep(g,angle,r,1.21,damage*.5,true)
   const splash=(kits[1].splash!+rank*4)*scale
   for(let j=0;j<n;j++){
    const side=j-Math.floor(n/2)
    g.shots.push({x:g.x,y:g.y,a:angle+.235*side,life:reach(1,rank,scale)/720,left:1+Math.min(4,Math.floor(g.circuit.v.pierce||0)),hits:new Set(),
     ink:(j+1)%3,damage:damage*(side?.45:1),splash})
   }
  }else{
   const radius=(kits[2].radius!+rank*8)*scale*(full?1.16:1)
   // Aim into a group, with bounded work even in a 500-enemy wave.
   let at=first,best=1,checked=0
   if(!g.campaignMode){
    for(const e of g.enemies){
     if(e.hp<=0||dist2(e,first)>radius**2||dist2(e,g)>(reach(2,rank,scale)+enemies[e.id].size)**2)continue
     let count=0
     for(const other of g.enemies)if(other.hp>0&&dist2(other,e)<radius**2)count++
     if(count>best){at=e;best=count}
     if(++checked===7)break
    }
   }
   this.chord(g,at,radius,damage,rank,false)
   if(full)this.echoes.push({x:at.x,y:at.y,at:g.t+.28,r:radius,damage:damage*.7,rank})
  }
 }
 update(g:Game,dt:number,first:Bot,fire:boolean,cool:number,damage:(i:number)=>number){
  const d=dist2(g,first),scale=g.range,bonus=g.circuit.v.pierce||0
  for(let i=0;i<3;i++){
   const rank=g.powerRank(g.levels[i])
   if(!rank||!canEquipWeapon(g.hero,i))continue
   g.cd[i]-=dt
   if(!fire||g.cd[i]>0||d>(reach(i,rank,scale)+enemies[first.id].size)**2)continue
   g.cd[i]=weapons[i].delay*cool/(1+(rank-1)*.1)
   this.cast(g,i,first,rank,damage(i),false)
   if(i===g.hero)g.sound([215,430,550][i])
  }
  if(this.armed&&!this.remaining(g)&&fire&&d<=(reach(g.hero,1,scale)+enemies[first.id].size)**2){
   this.armed=false
   this.burstAt=g.t
   const c=g.circuit.c
   const power=(1+.12*(c.star-1)+c.awake*.25)*(1+bonus*.025)
   this.cast(g,g.hero,first,3,[17,14,18][g.hero]*power,true)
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
    if(e.hp<=0||p.hits.has(e)||dist2(e,p)>(enemies[e.id].size+(p.splash?13:8))**2)continue
    g.circuit.hit(e,p.damage??16,'ranged')
    hit=true;p.hits.add(e)
    if(--p.left<=0)break
   }
   if(p.splash&&(hit||p.life<=0&&!p.hits.size)){
    this.effect(g,'paint',p,p.a,p.splash,p.ink??0)
    for(const e of g.enemies)if(e.hp>0&&!p.hits.has(e)&&dist2(p,e)<=p.splash**2)g.circuit.hit(e,(p.damage??0)*.72,'ranged')
   }
   if(p.life<=0||p.left<=0)g.shots.splice(i,1)
  }
 }
}
