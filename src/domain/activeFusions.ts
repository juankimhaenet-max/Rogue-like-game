import type {Game} from '../game'
import type {Route} from './arsenal'
import {bearing,dist,Score,shift,turn,type Point} from './spells'

// Ordered pairs: a keyboard that launches rockets is not a rocket that rains
// keys. The base weapon supplies the trigger and cadence, the second supplies
// a second action. Both movements share one hit budget and one cooldown.
export function compilePair(g:Game,route:Route,at:Point,power:number,lens:number){
 const {weapon:id,partner,shape}=route
 const s=new Score(g.t,id,lens<0?route.passive:lens,shape,power)
 s.element=lens
 const a=bearing(g,at),side=a+Math.PI/2,d=Math.sqrt(dist(g,at))
 const turret=id===4||partner===4?g.field.satellites(g):[]
 const zones=g.enemies.filter(e=>e.hp>0&&dist(at,e)>25&&dist(e,at)<220**2&&g.canHit(e))
 zones.sort((x,y)=>dist(x,at)-dist(y,at))
 // Snapshot positions: no later upgrades or target death can change a volley.
 const nodes=[at,...zones.slice(0,3)]
 const each=(n:number,f:(b:number,i:number)=>void)=>{
  for(let i=0;i<n;i++)f(a+turn*i/n,i)
 }
 const cross=(p:Point,angle:number,r:number,w:number,delay:number)=>{
  s.ray(shift(p,angle,-r),angle,r*2,w,delay)
 }
 const hop=(from:Point,to:Point,w:number,t:number,seconds=.21)=>
  s.fly(from,bearing(from,to),Math.sqrt(dist(from,to)),w,t,seconds)
 const drops=(p:Point,n:number,r:number,t:number)=>{
  each(n,(b,i)=>s.fly(p,b,r,23,t+i*.012,.17))
 }
 const circuit=(center:Point,pts:Point[],delay:number)=>{
  for(let i=0;i<pts.length;i++)s.link(pts[i],pts[(i+1)%pts.length],20,delay+.045*i)
  s.link(pts[0],center,23,delay+.04)
 }
 switch(id){
  case 0:{
   // Each hit starts at a nearby key, preserving Kion's melee commitment.
   if(partner===3){
    s.use('void');s.pull(at,132,0,.27)
    s.use('key');s.fly(shift(at,-Math.PI/2,146),Math.PI/2,146,38,.16,.13);s.pop(at,103,.29)
   }
   if(partner===4){
    s.pop(at,59)
    each(3,b=>s.wheel(g,b,104,55,turn*.6,0,.37))
   }
   if(partner===5){
    s.pop(at,72);s.use('rocket')
    for(let i=-1;i<=1;i++){
     const b=a+i*.68
     s.fly(at,b,147,23,.05,.19);s.pop(shift(at,b,147),59,.24)
    }
   }
   if(partner===12){
    s.fly(g,a,208,43,0,.18)
    s.use('disc');s.fly(shift(g,a,208),a+Math.PI,208,54,.18,.19)
   }
   if(partner===13){
    s.pop(at,67);s.use('arc')
    for(let i=0;i<nodes.length;i++)s.link(nodes[i],nodes[i+1]??g,23,.045+i*.05)
   }
   break
  }
  case 1:{
   if(partner===3){
    for(let i=-1;i<=1;i++){
     const pt=shift(shift(g,a,d*.54),side,i*73)
     hop(g,pt,20,0,.12);hop(pt,at,27,.12,.1)
    }
    s.use('void');s.pull(at,151,.22,.32)
   }
   if(partner===4){
    // An early satellite slot may only have one drone; create two virtual
    // reflections using its current heading, without changing the slot.
    each(3,(b,i)=>{
     const start=turret[i]??shift(g,b,98)
     hop(start,at,33,i*.046)
    })
    s.pop(at,94,.25)
   }
   if(partner===5){
    s.use('rocket');hop(g,at,36,0)
    s.use('ink');s.pop(at,65,.2);drops(at,4,116,.2)
    each(4,b=>s.pop(shift(at,b,116),64,.382))
   }
   if(partner===12){
    for(const sign of [-1,1]){
     const p=shift(g,side,sign*73),q=shift(at,a,108)
     s.use('disc');hop(p,at,42,0)
     s.use('ink');hop(at,shift(q,side,-sign*65),43,.2)
    }
   }
   if(partner===13){
    hop(g,at,32,0,.14)
    const line=[at,nodes[1]??shift(at,side,99),nodes[2]??shift(at,side,-99)]
    line.forEach((p,i)=>{
     s.use('arc');s.link(p,line[(i+1)%3],20,.14+.051*i)
     s.use('ink');s.pop(p,67,.21+.055*i)
    })
   }
   break
  }
  case 2:{
   if(partner===3){
    s.use('void');s.pull(at,151,0,.25)
    s.use('note');cross(at,a+.75,191,30,.23);cross(at,a-.75,191,30,.31)
   }
   if(partner===4){
    for(const sign of [-1,1])s.wave(shift(at,side,sign*84),123,0,.26)
    s.pop(at,114,.26)
   }
   if(partner===5){
    for(let i=-1;i<=1;i++){
     const pt=shift(at,side,78*i),t=(i+1)*.12
     s.use('rocket');s.fly(shift(pt,-Math.PI/2,155),Math.PI/2,155,32,t,.145)
     s.use('note');s.wave(pt,113,t+.14)
    }
   }
   if(partner===12){
    each(2,b=>{
     s.use('disc');s.wheel(at,b,72,42,Math.PI,0,.31)
     s.use('note');s.wave(shift(at,b,64),112,.14)
    })
   }
   if(partner===13){
    for(let i=-1;i<=1;i++){
     s.use('arc');cross(shift(at,side,i*45),a,171,22,(i+1)*.06)
    }
    s.use('note');drops(at,5,149,.16)
   }
   break
  }
  case 3:{
   s.pull(at,148,0,.37)
   if(partner===0){
    s.use('key')
    each(6,b=>s.fly(shift(at,b,168),b+Math.PI,168,28,.14,.24))
   }
   if(partner===1){
    s.use('ink')
    each(3,(b,i)=>s.wheel(at,b,88,59,Math.PI,.11*i,.32))
   }
   if(partner===2){
    s.use('note');s.wave(at,184,.12,.31)
    each(6,b=>s.fly(shift(at,b,146),b+Math.PI,146,32,.42,.2))
   }
   if(partner===4){
    s.use('drone')
    circuit(at,[0,1,2].map(i=>shift(at,a+i*turn/3,126)),.08)
    s.use('void');s.pop(at,96,.37)
   }
   if(partner===5){
    s.use('rocket');s.fly(shift(at,-1.57,236),1.57,236,44,.19,.22)
    s.pop(at,139,.41)
   }
   if(partner===12){
    s.use('disc')
    each(2,b=>{
     s.wheel(at,b,110,45,Math.PI,0,.27)
     s.fly(shift(at,b+Math.PI,110),b,110,47,.26,.18)
    })
   }
   if(partner===13){
    s.use('arc')
    each(4,b=>s.fly(shift(at,b,167),b+Math.PI,167,31,.09,.21))
    cross(at,a,188,23,.32);cross(at,side,188,23,.37)
   }
   break
  }
  case 4:{
   const [left,right]=[turret[0],turret[2]]
   if(partner===0){
    s.use('key');turret.forEach((p,i)=>hop(p,at,31,i*.09,.16))
   }
   if(partner===1){
    s.use('ink')
    const other=nodes[1]??shift(at,side,123)
    hop(left,at,37,0);hop(right,other,37,0);s.link(at,other,43,.2)
   }
   if(partner===2){
    s.use('note');turret.forEach((p,i)=>s.wave(p,98,i*.09));s.wave(at,104,.16)
   }
   if(partner===3){
    s.use('void')
    for(const p of [left,right])s.pull(p,89,0,.23)
    s.link(left,right,25,.25);s.link(right,at,31,.25)
   }
   if(partner===5){
    s.use('rocket')
    for(const sign of [-1,1]){
     const q=shift(at,side,51*sign)
     hop(sign===1?left:right,q,33,0);s.pop(q,79,.21)
    }
   }
   if(partner===12){
    s.use('disc')
    const b=bearing(g,left)
    hop(left,at,36,0,.18)
    for(const angle of [b,b+Math.PI]){
     s.wheel(g,angle,91,41,Math.PI,0,.22)
     s.wheel(g,angle+Math.PI,156,48,Math.PI,.22,.24)
    }
   }
   if(partner===13){
    s.use('arc');circuit(at,turret,0);s.ray(left,bearing(left,at),Math.sqrt(dist(left,at))+128,23,.12)
   }
   break
  }
  case 5:{
   const land=.22
   hop(g,at,37,0,land)
   if(partner===0){
    s.use('key')
    for(let i=-1;i<=1;i++){
     const p=shift(at,0,78*i),t=land+.055*(i+1)
     s.fly(shift(p,-Math.PI/2,157),Math.PI/2,212,32,t,.16);s.pop(p,65,t+.157)
    }
   }
   if(partner===1){
    s.use('ink')
    for(let i=0;i<5;i++)s.pop(shift(g,a,d*(i+1)/5),81,land+i*.066)
   }
   if(partner===2){
    s.use('note');s.wave(at,185,land,.27)
    each(7,b=>s.fly(shift(at,b,169),b+Math.PI,169,36,land+.27,.21))
   }
   if(partner===3){
    s.fly(at,a,118,30,land,.11)
    s.use('void');s.pull(at,163,land+.07,.29);s.pop(at,118,land+.38)
   }
   if(partner===4){
    s.use('drone')
    each(3,b=>{
     s.wheel(at,b,108,43,2.1,land,.24)
     s.ray(shift(at,b+2.1,108),b+2.1+Math.PI,147,23,land+.23)
    })
   }
   if(partner===12){
    s.use('disc')
    each(4,b=>s.fly(at,b+.78,181,48,land,.24))
   }
   if(partner===13){
    s.use('arc')
    for(let i=0;i<4;i++){
     const p=nodes[i]??shift(at,a+i*turn/3,94)
     s.link(shift(p,-1.43,187),p,29,land+i*.069);s.pop(p,69,land+i*.069)
    }
   }
   break
  }
  case 12:{
   const far=shift(g,a,Math.min(383,d+76))
   hop(g,far,42,0,.235)
   if(partner===0){
    s.use('key');for(const sign of [-1,1])s.fly(at,a+sign*1.48,152,24,.29,.19)
   }
   if(partner===1){s.use('ink');drops(at,6,171,.32)}
   if(partner===2){s.use('note');s.wave(far,117,.22);s.wave(shift(g,a,d*.55),151,.38)}
   if(partner===3){
    s.use('void');for(let i=1;i<4;i++)s.pull(shift(g,a,d*i/3),76,i*.061,.27)
   }
   if(partner===4){
    s.use('drone');s.fly(shift(at,a,122),a+Math.PI,172,37,.04,.22)
    s.wheel(at,a,82,43,turn,.19,.36)
   }
   if(partner===5){
    s.use('rocket')
    for(const sign of [-1,1]){
     const b=a+sign*.5
     s.fly(at,b,125,23,.28,.16);s.pop(shift(at,b,125),68,.44)
    }
   }
   if(partner===13){
    s.use('arc')
    for(const sign of [-1,1])s.link(shift(g,side,44*sign),shift(far,side,44*sign),22,.21)
   }
   s.use('disc');hop(far,g,41,.24,.21)
   break
  }
  case 13:{
   s.link(g,at,19)
   if(partner===3){
    const end=nodes[1]??shift(at,side,126)
    s.use('void');s.pull(at,91,0,.19);s.pull(end,91,0,.19)
    s.use('arc');s.link(end,at,51,.19)
   }else if(partner===4){
    turret.forEach((p,i)=>s.link(p,nodes[i%nodes.length],18,i*.062))
   }else{
    nodes.forEach((p,i)=>{
     const t=i*.063
     s.use('arc')
     if(i)s.link(nodes[i-1],p,18,t)
     if(partner===0){s.use('key');s.fly(shift(p,-1.57,113),1.57,143,31,t,.14)}
     if(partner===1){s.use('ink');s.pop(p,86,t+.068)}
     if(partner===2){s.use('note');s.wave(p,97,t+.026)}
     if(partner===5){s.use('rocket');s.pop(p,97,t+.23)}
    })
    if(partner===1){s.use('arc');s.link(nodes.at(-1)!,g,27,.27)}
    if(partner===12){
     s.use('disc')
     const from=nodes.at(-1)!
     s.wheel(from,a,47,38,turn,.18,.24);hop(from,g,41,.41,.23)
    }
   }
   break
  }
 }
 // A third, optional ingredient changes the whole score in addition to
 // applying its on-hit property. The underlying weapon timers remain intact.
 if(lens===2)for(const p of s.parts){
  p.born=s.start+(p.born-s.start)*.7
  p.life-=p.travel*.3;p.travel*=.7
 }
 if(lens===4){
  for(const p of s.parts){
   if(p.motion==='impact'||p.motion==='wave'||p.motion==='pull')p.r*=1.24
   else p.width*=1.38
  }
 }
 return s
}
