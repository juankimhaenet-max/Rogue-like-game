import {combatCue} from './combatCue'
import type {Bot,Game} from '../game'
import {fieldInterval} from './weaponStats'
import tuning,{aim} from '../data/fieldBalance.json'
import enemies from '../data/enemies.json'

type Point={x:number,y:number}
export type Placement=Point&{anchor?:Bot}
type Disc=Point&{a:number,age:number,damage:number,left:number,returning:boolean,hits:Set<Bot>,evolved:boolean}
const distance=(a:Point,b:Point)=>(a.x-b.x)**2+(a.y-b.y)**2

// Earlier attacks in the same frame may already have killed the original
// target. Never spend a cooldown on it or on a delayed/off-screen spawn.
function liveTarget(g:Game,first:Bot){
 if(first.hp>0&&g.canHit(first))return first
 let target:Bot|undefined,best=Infinity
 for(const e of g.enemies){
  if(e.hp<=0||!g.canHit(e))continue
  const d=distance(g,e)
  if(d<best){best=d;target=e}
 }
 return target
}

export function placementFocus(g:Game,kind:number,first:Bot):Placement|undefined{
 const target=liveTarget(g,first)
 if(!target)return
 // Reuse the collision grid. Favour dense groups close to the player, then
 // aim a little ahead of their approach to account for the fuse.
 let focus=target,score=-Infinity
 for(const cell of g.grid.values()){
  let count=0,closest:Bot|undefined,near=Infinity
  for(const e of cell){
   if(e.hp<=0||!g.canHit(e))continue
   const d=distance(g,e)
   if(d<near){near=d;closest=e}
   count+=e.id>=8?2:1
  }
  const priority=count-near/(kind===3?110**2:165**2)
  if(closest&&priority>score){score=priority;focus=closest}
 }
 const d=Math.sqrt(distance(g,focus))
 const lead=Math.min(.6,enemies[focus.id].speed*aim.lead/Math.max(d,1))
 // Bosses resist the vortex pull. Move the vortex instead, then leave
 // the final fraction of the fuse for a dash to escape the blast.
 const anchor=kind===3&&focus.id>=9?focus:undefined
 return {x:focus.x+(g.x-focus.x)*lead,y:focus.y+(g.y-focus.y)*lead,anchor}
}


type Rocket=Point&{target:Bot,a:number,age:number,damage:number,group:Set<Bot>}
type Trail=Point&{id:number,angle:number,len:number,at:number,life:number}

export class FieldWeapons{
 discs:Disc[]=[]
 rockets:Rocket[]=[]
 traces:Trail[]=[]
 private guardAt=0
 private ray(g:Game,id:number,from:Point,to:Point,life=.2){
  if(this.traces.length>=32)this.traces.shift()
  this.traces.push({id,x:from.x,y:from.y,angle:Math.atan2(to.y-from.y,to.x-from.x),len:Math.sqrt(distance(from,to)),at:g.t,life})
 }
 private impact(g:Game,id:number,p:Point,r:number){
  this.ray(g,id,p,{x:p.x+r,y:p.y},.34)
 }
 collapse(g:Game,p:Point,r:number,damage:number){
  this.impact(g,3,p,r)
  g.links.strike(g,3,p,damage)
 }
 satellites(g:Game){
  const rank=g.levels[4]
  if(!rank||!g.manual)return []
  const n=g.evolutions.has(4)?4:rank,orbit=(76+rank*8)*Math.min(1.18,g.range)
  const result:Point[]=[]
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n+g.t*(2.3+n*.32)
   result.push({x:g.x+orbit*Math.cos(a),y:g.y+orbit*Math.sin(a)})
  }
  return result
 }
 fire(g:Game,dt:number,first:Bot,cool:number,power:(id:number)=>number){
  for(const id of [4,5,12,13]){
   const rank=g.levels[id]
   if(!rank||!g.manual&&id<12)continue
   const spec=tuning.placement[id-3]
   const evolved=g.evolutions.has(id),damage=power(id)*(spec?.power??1)
   const drones=id===4?this.satellites(g):undefined
   if(drones){
    for(const e of g.enemies){
     if(e.hp<=0||!g.canHit(e)||e.orbitAt>g.t)continue
     if(!drones.some(d=>distance(e,d)<(enemies[e.id].size+22)**2))continue
     g.circuit.hit(e,damage*.26,'area')
     g.links.strike(g,4,e,damage)
     e.orbitAt=g.t+.65
    }
   }
   if((g.cd[id]-=dt)>0)continue
   const aimAt=liveTarget(g,first)
   if(!aimAt||distance(g,aimAt)>(id===5?385:id===12?340:315)**2)continue
   g.cd[id]=fieldInterval(id,rank,cool)
   g.sound(combatCue.field+id)
   if(drones){
    const p=drones.reduce((a,b)=>distance(b,aimAt)<distance(a,aimAt)?b:a)
    this.ray(g,id,p,aimAt)
    g.links.strike(g,4,aimAt,damage)
    let hits=0
    for(const e of [aimAt,...g.enemies]){
     if(e===aimAt&&hits||e.hp<=0||!g.canHit(e)||distance(e,aimAt)>(evolved?spec.evolved:spec.radius)**2)continue
     g.circuit.hit(e,damage*(e===aimAt?.84:.55),'area')
     if(++hits>=spec.targets)break
    }
   }else if(id===5){
    const n=evolved?5:rank,group=new Set<Bot>()
    const targets=g.enemies.filter(e=>e!==aimAt&&e.hp>0&&g.canHit(e)&&distance(g,e)<380**2)
    targets.sort((a,b)=>b.id-a.id||distance(a,aimAt)-distance(b,aimAt))
    targets.unshift(aimAt)
    for(let j=0;j<n;j++){
     const target=targets[j%targets.length],angle=Math.atan2(target.y-g.y,target.x-g.x)
     this.rockets.push({x:g.x,y:g.y,target,age:0,group,a:angle+(j-(n-1)/2)*.84,damage:damage*(j?.75:1)})
    }
   }else if(id===12){
    const aim=Math.atan2(aimAt.y-g.y,aimAt.x-g.x)
    for(const offset of evolved?[-.13,.13]:[0]){
     this.discs.push({x:g.x,y:g.y,a:aim+offset,age:0,damage:damage*(evolved?.78:1),left:rank+2,returning:false,hits:new Set(),evolved})
    }
   }else{
    const struck=new Set<Bot>()
    let from:Point=g,target:Bot|undefined=aimAt
    for(let n=0;target&&n<(evolved?8:rank+2);n++){
     const hit:Bot=target
     struck.add(hit)
     this.ray(g,13,from,hit,.18+n*.023)
     if(!n)g.links.strike(g,id,hit,damage)
     g.circuit.hit(hit,damage*Math.max(.5,1-n*.12),'magic')
     from=hit;target=undefined
     let best=(evolved?194:150)**2
     for(const e of g.enemies){
      if(e.hp<=0||struck.has(e)||!g.canHit(e))continue
      const d=distance(hit,e)
      if(d<best){best=d;target=e}
     }
    }
    if(evolved&&from!==g)g.circuit.hit(from as Bot,damage*.55,'magic')
   }
  }
 }
 advance(g:Game,dt:number){
  for(let j=this.traces.length-1;j>=0;j--){
   const p=this.traces[j]
   if(g.t-p.at>=p.life)this.traces.splice(j,1)
  }
  if(g.levels[4]&&g.hostile.length&&g.manual&&g.t>=this.guardAt){
   const drones=this.satellites(g)
   const i=g.hostile.findIndex(p=>drones.some(d=>distance(d,p)<32**2))
   if(i>=0){
    const [p]=g.hostile.splice(i,1)
    this.guardAt=g.t+(g.evolutions.has(4)?1.5:3)
    g.ring(p,3,0x46ffb1,.21)
   }
  }
  for(let j=this.rockets.length-1;j>=0;j--){
   const p=this.rockets[j]
   p.age+=dt
   if(p.target.hp<=0||!g.canHit(p.target))p.target=liveTarget(g,p.target)??p.target
   const aim=Math.atan2(p.target.y-p.y,p.target.x-p.x),turn=Math.min(1,dt*(5+45*p.age))
   p.a+=turn*Math.atan2(Math.sin(aim-p.a),Math.cos(aim-p.a))
   const step=dt*Math.min(810,330+p.age*1600)
   if(distance(p,p.target)>(step+enemies[p.target.id].size+4)**2&&p.age<.84){
    p.x+=Math.cos(p.a)*step;p.y+=Math.sin(p.a)*step
    continue
   }
   const spec=tuning.placement[2],r=(g.evolutions.has(5)?spec.evolved:spec.radius)*Math.min(g.range,tuning.placementRangeCap)
   this.impact(g,5,p,r);g.links.strike(g,5,p,p.damage,p.a)
   let hits=0
   for(const e of g.enemies){
    if(e.hp<=0||!g.canHit(e)||distance(e,p)>(r+enemies[e.id].size)**2)continue
    g.circuit.hit(e,p.damage*(p.group.has(e)?.27:1),'area')
    p.group.add(e)
    if(++hits>=spec.targets)break
   }
   this.rockets.splice(j,1)
  }
  for(let j=this.discs.length-1;j>=0;j--){
   const p=this.discs[j]
   p.age+=dt
   if(!p.returning&&(p.age>=.48||!p.left)){
    p.returning=true;p.hits.clear();p.left=g.levels[12]+2
   }
   if(p.returning)p.a=Math.atan2(g.y-p.y,g.x-p.x)
   const speed=p.returning?940:725
   p.x+=Math.cos(p.a)*speed*dt;p.y+=Math.sin(p.a)*speed*dt
   for(const e of g.enemies){
    if(!p.left)break
    if(e.hp<=0||!g.canHit(e)||p.hits.has(e)||distance(p,e)>(e.id>=9?54:28)**2)continue
    p.hits.add(e);p.left--
    g.links.strike(g,12,e,p.damage,p.a)
    g.circuit.hit(e,p.damage*(p.returning?.78:1),'ranged')
   }
   if(p.age>1.6||p.returning&&(!p.left||distance(g,p)<18**2))this.discs.splice(j,1)
  }
 }
}
