import type {Bot,Game} from '../game'
import type {Route} from './arsenal'

export type Point={x:number,y:number}
export const bearing=(p:Point,q:Point)=>Math.atan2(q.y-p.y,q.x-p.x)
export const dist=(p:Point,q:Point)=>(p.x-q.x)**2+(p.y-q.y)**2
export const shift=(p:Point,a:number,r:number)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)})
export const turn=2*Math.PI
export type Motion='impact'|'wave'|'pull'|'ray'|'flight'|'spin'|'sweep'
export type Motif='key'|'ink'|'note'|'void'|'drone'|'rocket'|'disc'|'arc'|'thorn'|'heart'|'flame'|'frost'|'blade'
const symbols:Record<number,Motif>={0:'key',1:'ink',2:'note',3:'void',4:'drone',5:'rocket',12:'disc',13:'arc'}

// Each cast owns its hit ledger. Crossing a spoke, then the same spoke again,
// cannot roll multiple crits. Independent casts can pass through each other.
export type Pulse=Point&{
 weapon:number,passive:number,shape:string,motif:Motif,motion:Motion,
 a:number,r:number,width:number,born:number,travel:number,life:number,spin:number,
 damage:number,seen:Set<Bot>,step:number,cast:Score,anchor?:Bot
}
export class Score{
 readonly hits=new Map<Bot,number>()
 readonly parts:Pulse[]=[]
 restored=0
 skillLevel=0
 branch=-1
 element:number
 private voice:Motif
 use(motif:Motif){this.voice=motif}
 constructor(readonly start:number,readonly weapon:number,readonly passive:number,
  readonly shape:string,readonly damage:number,readonly motif:Motif=symbols[weapon],readonly combo=-1){this.element=passive;this.voice=motif}
 private add(motion:Motion,p:Point,a:number,r:number,width:number,delay:number,travel:number,mult:number,spin=0,anchor?:Bot){
  this.parts.push({weapon:this.weapon,passive:this.passive,shape:this.shape,motif:this.voice,motion,
   x:p.x,y:p.y,a,r,width,born:this.start+delay,travel,life:travel+(motion==='impact'?.35:motion==='ray'?.24:.16),
   damage:this.damage*mult,seen:new Set(),step:-1,cast:this,spin,anchor})
 }
 pop(p:Point,r:number,delay=0,mult=1){this.add('impact',p,0,r,0,delay,0,mult)}
 wave(p:Point,r:number,delay=0,duration=.24,mult=1){this.add('wave',p,0,r,18,delay,duration,mult)}
 pull(p:Point,r:number,delay=0,duration=.45,mult=1,anchor?:Bot){
  this.add('pull',p,0,r,0,delay,duration,mult,0,anchor)
 }
 ray(p:Point,a:number,r:number,width:number,delay=0,mult=1){this.add('ray',p,a,r,width,delay,0,mult)}
 link(p:Point,q:Point,width:number,delay=0,mult=1){this.ray(p,bearing(p,q),Math.sqrt(dist(p,q)),width,delay,mult)}
 fly(p:Point,a:number,r:number,width:number,delay=0,duration=.24,mult=1){
  this.add('flight',p,a,r,width,delay,duration,mult)
 }
 wheel(p:Point,a:number,r:number,width:number,spin:number,delay=0,duration=.42,mult=1){
  this.add('spin',p,a,r,width,delay,duration,mult,spin)
 }
 sweep(p:Point,a:number,r:number,spin:number,delay=0,duration=.22,mult=1){
  this.add('sweep',p,a,r,22,delay,duration,mult,spin)
 }
}

// This same point drives the collision and the rendered head of a moving attack.
export function head(p:Pulse,u:number){
 return shift(p,p.a+p.spin*u,p.motion==='flight'?p.r*u:p.r)
}
export const fraction=(p:Pulse,t:number)=>p.travel?Math.min(1,Math.max(0,(t-p.born)/p.travel)):1

// A prism increases the reach of already split attacks. A dash changes travel,
// never the game clock. The number and order of the strikes come from the route.
export function compileWeapon(g:Game,route:Route,at:Point,power:number,anchor?:Bot){
 const {weapon:id,passive:p,n,shape}=route
 const scale=Math.min(1.22,g.range)
 const r=route.r*scale
 const a=bearing(g,at),length=Math.sqrt(dist(g,at))
 const s=new Score(g.t,id,p,shape,power)
 const normal=a+Math.PI/2
 const each=(count:number,fn:(i:number)=>void)=>{for(let i=0;i<count;i++)fn(i)}
 const spokes=(from:Point,count:number,phase:number,size:number,width:number,delay:number)=>{
  each(count,i=>s.fly(from,phase+turn*i/count,size,width,delay,.2))
 }
 const chain=(from:Point,reach:number,count:number,width:number,delay:number)=>{
  const targets=g.enemies.filter(e=>e.hp>0&&g.canHit(e)&&dist(e,from)<=reach**2)
  targets.sort((x,y)=>dist(x,from)-dist(y,from))
  let previous=from
  for(let i=0;i<Math.min(count,targets.length);i++){
   const e=targets[i]
   s.link(id===13?previous:from,e,width,delay+i*.048)
   previous=e
  }
 }
 switch(id){
  case 0:{ // A key press becomes a reboot, a pair of locks, a macro, a delete, a split or a restore.
   if(p===0){
    s.sweep(g,a,r,turn,0,.23)
    s.wave(g,r*1.18,.085)
   }else if(p===1){
    each(n,i=>s.ray(shift(shift(g,a,r*(.34+i*.54)),normal,-r*.83),normal,r*1.66,44,i*.09))
   }else if(p===2){
    each(n,i=>s.fly(g,a+(i-1)*.52,r*1.38,35,i*.045,.14))
   }else if(p===3){
    s.pull(at,r,0,.31)
    s.sweep(at,a,r*.75,turn,.29,.18)
   }else if(p===4){
    each(n,i=>s.ray(shift(g,a+i*Math.PI/2,-r),a+i*Math.PI/2,2*r,38,i*.07))
   }else{
    s.wave(g,Math.max(r*1.45,length+12),0,.32)
    s.sweep(g,a+Math.PI,r,-turn,.18,.28)
   }
   break
  }
  case 1:{ // Travel to the canvas before the brush splits or flows back.
   const land=Math.min(.28,length/1120)
   if(p===2){
    each(n,i=>s.fly(shift(g,normal,i?24:-24),a,length+r,33,i*.045,.21))
    break
   }
   s.fly(g,a,length,31,0,land)
   if(p===0)each(n,i=>s.pop(shift(at,a,i*r*.98),r,land+i*.095))
   if(p===1){s.wave(at,r,land);s.pop(at,r*.78,land+.23)}
   if(p===3)each(n,i=>s.wheel(at,a+i*turn/n,r*.65,46,Math.PI,land,.35))
   if(p===4)each(n,i=>{
    const d=a+i*turn/n,tip=shift(at,d,r)
    s.fly(at,d,r,25,land,.16);s.pop(tip,r*.53,land+.16)
   })
   if(p===5)s.fly(at,a+Math.PI,length+r*.48,54,land,.29)
   break
  }
  case 2:{ // Strings play a score at the aimed group. Notes arrive on different beats.
   if(p===0)spokes(at,2*n,a,r,32,0)
   if(p===1)each(n,i=>s.wave(at,r*(.8+i*.28),i*.25,.26))
   if(p===2)each(n,i=>s.ray(shift(shift(at,a,(i-1)*66),normal,-r*.82),normal,r*1.64,39,i*.075))
   if(p===3)each(n,i=>s.pull(at,r*(1-.13*i),i*.17,.18))
   if(p===4){
    s.wave(at,r,0,.33)
    each(3,i=>s.sweep(at,a+i*turn/3,r,turn/3,.08,.24))
   }
   if(p===5)each(n,i=>s.pop(shift(at,a+i*turn/n,r*.54),r*.76,i*.115))
   break
  }
  case 3:{ // A lens remains a crowd-control ability even when its exit is a laser or a drain.
   const lock=p===1?.43:.36
   s.pull(at,p===3?r:r*.85,0,lock,1,anchor)
   if(p===0)each(n,i=>s.wave(at,r*(.64+.24*i),lock+i*.16,.21))
   if(p===1)each(n,i=>s.pop(at,r*(1-i*.18),i*.16))
   if(p===2)spokes(at,n*2,a,r,27,lock)
   if(p===3){s.pop(at,r*.67,lock);s.wave(at,r*1.08,lock,.33)}
   if(p===4)each(n,i=>s.pull(shift(at,a+i*turn/n,r*.64),r*.49,lock+i*.07,.22))
   if(p===5){chain(at,r,n,23,lock);s.fly(at,a+Math.PI,length,36,lock+.24,.22)}
   break
  }
  case 4:{ // The nearest guard becomes the turret. Its orbit still intercepts enemy fire.
   const sat=g.field.satellites(g).reduce((x,y)=>dist(y,at)<dist(x,at)?y:x)
   const dir=bearing(sat,at),d=Math.sqrt(dist(sat,at))
   if(p===0)each(n,i=>s.fly(sat,dir+(i-2)*.36,d+r*.7,26,0,.31))
   if(p===1){
    s.ray(sat,dir,d,28)
    s.wave(g,r,0,.24)
   }
   if(p===2){
    s.fly(sat,dir,d,45,0,.12)
    each(n,i=>s.sweep(at,a+i*turn/n,r*.87,turn/n,i*.045,.095))
   }
   if(p===3){s.link(sat,at,24);chain(sat,r*1.35,n,24,.055)}
   if(p===4)each(n,i=>s.wave(sat,r+i*54,i*.17,.27))
   if(p===5){s.wave(g,r,.08);s.pull(at,r*.65,0,.22)}
   break
  }
  case 5:{ // The warhead crosses the field before deploying a payload.
   const land=Math.min(.31,length/1060)
   s.fly(g,a,length,26,0,land)
   if(p===0)each(n,i=>{
    const d=a+i*turn/n
    s.fly(at,d,r*.75,19,land,.12);s.pop(shift(at,d,r*.75),r*.92,land+.12)
   })
   if(p===1)each(n,i=>s.fly(at,a+(i-3)*.42,r,29,land,.22))
   if(p===2)each(n,i=>s.pop(shift(at,a,i*r*.94),r,land+i*.078))
   if(p===3){s.pull(at,r,land,.39);s.pop(at,r*.78,land+.39)}
   if(p===4)each(n,i=>s.ray(shift(at,i*Math.PI/2,-r),i*Math.PI/2,r*2,38,land+i*.06))
   if(p===5)each(n,i=>s.wave(at,r*(.86+.19*i),land+i*.21,.27))
   break
  }
  case 12:{
   const reach=Math.min(392,Math.max(length+34,r*1.45))
   if(p===0){
    each(n,i=>{
     const pos=shift(g,normal,i?23:-23)
     s.fly(pos,a,reach,36,0,.28)
     s.fly(shift(pos,a,reach),a+Math.PI,reach,41,.28,.24)
    })
   }
   if(p===1){s.fly(g,a,length,41,0,.19);spokes(at,2*n,a,r,30,.19)}
   if(p===2)each(n,i=>s.wheel(shift(g,a,length*i/(n-1)),a,27,38,turn,i*.048,.28))
   if(p===3){s.fly(g,a,reach,49,0,.33);chain(at,r,n,28,.13);s.pull(at,r*.62,.19,.28)}
   if(p===4)each(n,i=>s.fly(shift(g,normal,77*(i-1)),a,reach,46,0,.26))
   if(p===5)each(n,i=>s.wheel(at,a+i*turn/n,r*.52,63,-Math.PI,i*.036,.34))
   break
  }
  case 13:{
   if(p===2){
    each(n,i=>s.fly(i%2?at:g,a+i*Math.PI,length,41,i*.098,.098))
    break
   }
   s.link(g,at,21)
   if(p===0)chain(at,r,n,24,.034)
   if(p===1)each(n,i=>{
    const d=a+turn*i/n
    s.ray(at,d,r,25,.06)
    s.link(shift(at,d,r),shift(at,d+turn/n,r),24,.17)
   })
   if(p===3)each(n*2,i=>s.fly(shift(at,a+i*turn/(n*2),r),a+i*turn/(n*2)+Math.PI,r,32,0,.24))
   if(p===4)each(n,i=>s.ray(shift(shift(at,a,i?41:-41),normal,-r),normal,2*r,45,.06+i*.12))
   if(p===5)each(n,i=>s.pull(at,r*(1-i*.13),i*.163,.17))
   break
  }
 }
 return s
}
