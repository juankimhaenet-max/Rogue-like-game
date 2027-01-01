import type {Bot,Game} from '../game'
import {branches,isWeapon,items,recipeFor, type Route} from './arsenal'
import {chestTier} from './hunt'

type Point={x:number,y:number}
type Pulse=Point&{
 weapon:number,passive:number,shape:string,a:number,r:number,width:number,
 born:number,life:number,damage:number,fired:boolean,serial:number
}
export type Bloom=Point&{weapon:number,passive:number,born:number,kind:'evolve'|'switch'|'combo'|'max'|'level'}
const between=(p:Point,q:Point)=>Math.atan2(q.y-p.y,q.x-p.x)
const dist=(p:Point,q:Point)=>(p.x-q.x)**2+(p.y-q.y)**2
const shift=(p:Point,a:number,r:number)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)})
const tau=2*Math.PI

// A chest unlocks one weapon permanently for this run. Passives are lenses,
// not ingredients. Swapping them never consumes a second chest or resets a CD.
export class Resonance{
 cores=0
 readonly selected=new Map<number,number>()
 readonly pulses:Pulse[]=[]
 readonly procs:(Point&{element:number,tier:number,r:number,at:number})[]=[]
 private procTime=Array(6).fill(-1)
 readonly blooms:Bloom[]=[]
 private ready=items.map(()=>0)
 private serial=0
 revision=0
 reset(){
  this.procs.length=this.pulses.length=this.blooms.length=0
  this.procTime.fill(-1)
  this.ready.fill(0)
 }
 route(g:Game,id:number):Route{
  const first=recipeFor(id,this.selected.get(id))!
  if(g.evolutions.has(id)||this.selected.has(id)||g.levels[first.passive+6])return first
  return branches[id].find(r=>g.levels[r.passive+6])??first
 }
 select(g:Game,id:number,passive:number){
  if(!g.manual||!isWeapon(id)||!g.levels[id]||!g.levels[passive+6]||!recipeFor(id,passive))return false
  if(g.evolutions.has(id)&&this.route(g,id).passive===passive)return false
  this.selected.set(id,passive);this.revision++
  if(g.evolutions.has(id)){
   this.bloom(g,id,passive,'switch')
   g.sound(760);g.msg('진화 전환 · '+this.route(g,id).name)
  }else this.resolve(g,id)
  return true
 }
 open(g:Game,tier:number){
  if(!g.manual||tier<chestTier||this.cores+g.evolutions.size>=3)return false
  this.cores++
  if(!this.resolve(g))g.msg('진화 코어 보관 · 무기 Lv.3과 패시브 필요')
  return true
 }
 resolve(g:Game,priority=g.hero){
  if(!this.cores||!g.manual)return false
  let unlocked=false
  for(const id of new Set([priority,g.hero,...g.activeSkills])){
   if(!this.cores||!isWeapon(id)||g.evolutions.has(id)||g.levels[id]<items[id].max)continue
   const route=this.route(g,id)
   if(!g.levels[route.passive+6])continue
   this.cores--;this.revision++;unlocked=true
   this.selected.set(id,route.passive);g.evolutions.add(id)
   this.bloom(g,id,route.passive,'evolve')
   g.msg('진화 완료 · '+route.name);g.sound(990)
   g.ring(g,6,0xffdf76,.8)
  }
  return unlocked
 }
 bloom(g:Game,id:number,passive:number,kind:Bloom['kind']){
  if(!g.manual)return
  if(this.blooms.length>=5)this.blooms.shift()
  this.blooms.push({x:g.x,y:g.y,weapon:id,passive,born:g.t,kind})
 }
 // Keep card effects separate from gameplay hits. Higher tiers add layers,
 // with an independent limiter per element even in a chain reaction.
 proc(g:Game,p:Point,element:number,tier:number,r=94){
  if(!g.manual||!tier)return
  if(this.procTime[element]>g.t){
   // An evolved hit wins when its own base card fired in the same volley.
   // Upgrade the existing visual instead of stacking another burst.
   for(let i=this.procs.length-1;i>=0;i--){
    const fx=this.procs[i]
    if(fx.element!==element)continue
    if(tier>fx.tier){
     Object.assign(fx,{x:p.x,y:p.y,tier,r,at:g.t})
     this.procTime[element]=g.t+.31
    }
    return
   }
   return
  }
  if(this.procs.length>=9)return
  this.procTime[element]=g.t+.31
  this.procs.push({x:p.x,y:p.y,element,tier,r,at:g.t})
 }
 // All 48 recipes compile into short, bounded volleys. Rules and visual
 // marks read the same geometry, including staged impacts and line widths.
 strike(g:Game,id:number,at:Point,damage:number,angle=between(g,at)){
  if(!g.manual||!g.evolutions.has(id)||this.ready[id]>g.t||this.pulses.length>52)return
  const {shape,n,r,power,passive}=this.route(g,id)
  const rank=Math.max(1,g.levels[6+passive])
  this.ready[id]=g.t+(id===0?.94:id===1?.82:id===2?.98:id===4?1.15:id===12?.84:1.24)
  const serial=++this.serial
  const center=(id===0||id===4)&&shape!=='well'&&shape!=='tether'?g:at
  const strength=damage*power*(1+(rank-1)*.10)
  const add=(p:Point,a:number,range:number,width=0,delay=0)=>{
   this.pulses.push({weapon:id,passive,shape,x:p.x,y:p.y,a,r:range,width,
    born:g.t+delay,life:width?.28:.4,damage:strength,fired:false,serial})
  }
  switch(shape){
   case 'fan':
    for(let i=0;i<n;i++)add(center,angle+(i-(n-1)/2)*(n<5?.45:.32),r,20)
    break
   case 'cross':
    for(let i=0;i<n;i++){
     const a=angle+Math.PI*i/n
     add(shift(center,a,-r),a,2*r,18)
    }
    break
   case 'wall':
    for(let i=0;i<n;i++)add(shift(shift(g,angle,65+i*64),angle-Math.PI/2,r*.72),angle+Math.PI/2,r*1.44,40,i*.11)
    break
   case 'rail':
    for(let i=0;i<n;i++)add(shift(shift(at,angle,-r*.5),angle+Math.PI/2,(i-(n-1)/2)*52),angle,r,29)
    break
   case 'return':{
    const a=between(at,g)
    for(let i=0;i<n;i++)add(shift(at,a,-24),a,Math.max(r,Math.sqrt(dist(at,g))+24),23,i*.14)
    break
   }
   case 'trail':
    for(let i=0;i<n;i++)add(shift(at,angle,i*r*.83),angle,r,0,i*.086)
    break
   case 'spiral':
   case 'satellite':
    for(let i=0;i<n;i++){
     const a=angle+i*tau/n+(shape==='spiral'?g.t*2:0)
     add(shift(center,a,r*(shape==='spiral'?.66:.55)),a,r*.61,0,i*(shape==='spiral'?.09:.045))
    }
    break
   case 'tether':{
    const hits=g.enemies.filter(e=>e.hp>0&&g.canHit(e)&&dist(at,e)<r*r)
    hits.sort((a,b)=>dist(a,at)-dist(b,at))
    for(const e of hits.slice(0,n)){
     const a=dist(at,e)<1?angle:between(at,e)
     add(shift(at,a,-16),a,Math.max(34,Math.sqrt(dist(at,e))+20),13)
    }
    if(!hits.length)add(at,angle,r*.5)
    break
   }
   default:
    for(let i=0;i<n;i++)add(center,angle,r*(1-.13*(n-1-i)),0,i*(shape==='well'?.16:.21))
  }
 }
 advance(g:Game){
  for(let i=this.blooms.length-1;i>=0;i--)if(g.t-this.blooms[i].born>1.2)this.blooms.splice(i,1)
  for(let i=this.procs.length-1;i>=0;i--)if(g.t-this.procs[i].at>.49)this.procs.splice(i,1)
  if(!this.pulses.length)return
  // Rays in one volley can overlap. One target pays once per beat,
  // independently of browser refresh rate or the number of rays.
  for(let i=this.pulses.length-1;i>=0;i--){
   const p=this.pulses[i]
   if(g.t<p.born)continue
   if(!p.fired){this.resolveHit(g,p);p.fired=true}
   if(g.t>=p.born+p.life)this.pulses.splice(i,1)
  }
 }
 private resolveHit(g:Game,p:Pulse){
  let struck=0
  const dx=Math.cos(p.a),dy=Math.sin(p.a)
  for(const e of g.enemies){
   if(e.hp<=0||!g.canHit(e))continue
   const x=e.x-p.x,y=e.y-p.y,d=x*dx+y*dy
   const margin=e.id>=9?26:9
   if(p.width?(d< -margin||d>p.r+margin||Math.abs(x*dy-y*dx)>p.width+margin):x*x+y*y>(p.r+margin)**2)continue
   if(e.resonance===p.serial&&e.pulseAt===p.born)continue
   e.resonance=p.serial;e.pulseAt=p.born
   if(p.passive===0)e.burn=Math.max(e.burn,g.t+1.4)
   if(p.passive===1){
    e.cold=Math.max(e.cold,g.t+1.35)
    if(e.id<8)e.stop=Math.max(e.stop,g.t+.55)
   }
   if(e.id<8&&(p.shape==='guard'||p.passive===3||p.shape==='well')){
    const k=p.shape==='guard'?-.48:.36
    e.x-=x*k;e.y-=y*k
   }
   g.circuit.resonate(e,p.damage)
   if(++struck>=14)break
  }
  if(p.passive===3)for(const gem of g.drops)if(dist(gem,p)<(p.r+60)**2){
   gem.x+=(g.x-gem.x)*.57;gem.y+=(g.y-gem.y)*.57
  }
  if(struck&&p.passive===5){
   g.circuit.heal(.32+Math.min(5,struck)*.12)
   if(p.weapon===4)g.circuit.protect(2,true)
  }
 }
}
