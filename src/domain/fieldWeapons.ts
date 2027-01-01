import {combatCue} from './combatCue'
import type {Bot,Game} from '../game'
import {fieldInterval} from './weaponStats'
import {aim} from '../data/fieldBalance.json'
import enemies from '../data/enemies.json'

type Point={x:number,y:number}
export type Placement=Point&{anchor?:Bot}
type Letter=Point&{a:number,age:number,damage:number,left:number,returning:boolean,hits:Set<Bot>,evolved:boolean}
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
 if(kind===4){
  const d=Math.sqrt(distance(g,target))
  if(d>aim.mineReach)return
  const scale=Math.min(.86,aim.mineOffset/Math.max(1,d))
  return {x:g.x+(target.x-g.x)*scale,y:g.y+(target.y-g.y)*scale}
 }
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

// These two tools give every pilot ranged options without borrowing a signature.
export class FieldWeapons{
 letters:Letter[]=[]
 fire(g:Game,dt:number,first:Bot,cool:number,power:(id:number)=>number){
  for(const id of [12,13]){
   const rank=g.levels[id]
   if(!rank||(g.cd[id]-=dt)>0)continue
   const aimAt=liveTarget(g,first)
   if(!aimAt||distance(g,aimAt)>(id===12?340:315)**2)continue
   g.cd[id]=fieldInterval(id,rank,cool)
   g.sound(combatCue.field+id)
   const evolved=g.evolutions.has(id),damage=power(id)
   if(id===12){
    const aim=Math.atan2(aimAt.y-g.y,aimAt.x-g.x)
    for(const offset of evolved?[-.16,.16]:[0]){
     this.letters.push({x:g.x,y:g.y,a:aim+offset,age:0,damage:damage*(evolved?.78:1),left:rank+2,returning:false,hits:new Set(),evolved})
    }
   }else{
    const struck=new Set<Bot>()
    let from:Point=g,target:Bot|undefined=aimAt
    for(let n=0;target&&n<(evolved?8:rank+2);n++){
     const hit:Bot=target
     struck.add(hit)
     g.circuit.flash(from,hit,0xca93ff)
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
  for(let j=this.letters.length-1;j>=0;j--){
   const p=this.letters[j]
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
    g.circuit.hit(e,p.damage*(p.returning?.78:1),'ranged')
   }
   if(p.age>1.6||p.returning&&(!p.left||distance(g,p)<18**2))this.letters.splice(j,1)
  }
 }
}
