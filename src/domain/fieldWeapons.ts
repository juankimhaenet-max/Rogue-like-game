import type {Bot,Game} from '../game'
import {attackInterval} from './weaponStats'

type Point={x:number,y:number}
type Letter=Point&{a:number,age:number,damage:number,left:number,returning:boolean,hits:Set<Bot>,evolved:boolean}
const distance=(a:Point,b:Point)=>(a.x-b.x)**2+(a.y-b.y)**2

// These two tools give every pilot ranged options without borrowing a signature.
export class FieldWeapons{
 letters:Letter[]=[]
 fire(g:Game,dt:number,first:Bot,cool:number,power:(id:number)=>number){
  for(const id of [12,13]){
   const rank=g.levels[id]
   if(!rank||(g.cd[id]-=dt)>0||distance(g,first)>(id===12?340:315)**2)continue
   g.cd[id]=attackInterval(id,g.powerRank(rank),cool)
   const evolved=g.evolutions.has(id),damage=power(id)
   if(id===12){
    const aim=Math.atan2(first.y-g.y,first.x-g.x)
    for(const offset of evolved?[-.16,.16]:[0]){
     this.letters.push({x:g.x,y:g.y,a:aim+offset,age:0,damage:damage*(evolved?.78:1),left:rank+2,returning:false,hits:new Set(),evolved})
    }
   }else{
    const struck=new Set<Bot>()
    let from:Point=g,target:Bot|undefined=first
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
